import { Vector3 } from 'three'
import type { Input } from '../core/Input'
import { CharacterController, freeControl } from '../characters/CharacterController'
import { Physics } from '../core/Physics'
import { attacks, Attack, skills } from '../data/skills'
import { TargetLock,visible } from './TargetLock'
import { Enemy } from '../enemies/Enemy'
import { moves } from '../enemies/Boss'
import { EnemyManager } from '../enemies/EnemyManager'
import { Contact, DamageSystem } from './DamageSystem'
import { Projectiles, ShotKind } from './Projectiles'
import { SwordArray } from './SwordArray'
import type { PoseState } from '../characters/Poses'
import { angleDiff, clamp, dist, smooth, steer, yawTo } from '../utils/math'

export type Cue=Attack|'charge'|'hit'|'critical'|'enemy'|'dodge'|'kill'|'alert'|'roar'|'rumble'|'thud'|'bolt'|'swordDrop'|'burst'|'block'|'defeat'
type Action=Attack|'charge'
type Pending='light'|'heavy'|'wave'|'array'
export class CombatSystem {
  readonly control=freeControl()
  readonly damage:DamageSystem
  readonly enemies:EnemyManager
  readonly lock:TargetLock
  readonly projectiles:Projectiles
  readonly array:SwordArray
  readonly pose:PoseState={pose:'free',progress:0,drawn:false}
  readonly cooldown={wave:0,array:0}
  readonly durations={wave:skills.wave.cooldown,array:skills.array.cooldown}
  action?:Action
  charge=0
  progress=0
  facing=0
  swingCount=0
  lastStrike=0
  time=0
  chain=0
  private chainLeft=0
  private elapsed=0
  private struck=false
  private drawTime=0
  private queued?:Pending
  private queueLife=0
  private target?:Enemy
  private tipTimer=0


  onCue=(_cue:Cue,_d=0)=>{}
  onTip=(_text:string)=>{}
  onContact=(_contact:Contact)=>{}
  onKill=(_e:Enemy)=>{}
  onWarn=(_e:Enemy)=>{}
  onStrike=(_e:Enemy)=>{}
  onAction=(_a:Attack,_p:Vector3,_yaw:number,_charge:number)=>{}
  onImpact=(_p:Vector3,_last:boolean)=>{}
  onBlock=(_p:Vector3,_kind:ShotKind)=>{}
  onDefeat=()=>{}
  onShake=(_amount:number)=>{}
  constructor(readonly body:CharacterController,private physics:Physics) {
    this.damage=new DamageSystem(body)
    this.enemies=new EnemyManager(physics,{
      warn:e=>{this.onWarn(e);if(e.boss)this.onCue(e.move==='enrage'?'roar':'rumble')},
      strike:e=>this.strike(e),
      alert:e=>this.onCue(e.boss?'roar':'alert',dist(e.pos,this.body.position))
    })
    this.lock=new TargetLock(physics,this.enemies.list)
    this.projectiles=new Projectiles(physics,this.damage,this.enemies.list)
    this.array=new SwordArray(physics,this.damage,this.enemies.list)
    this.damage.onKill=e=>{this.onCue('kill');this.onKill(e)}
    this.damage.onDefeat=()=>{this.cancel();this.onCue('defeat');this.onDefeat()}
    this.damage.onContact=c=>{
      if(c.type==='dodge')this.onCue('dodge')
      else if(c.type==='enemy') {
        this.onShake(.101);this.onCue('enemy')
        if(this.damage.hurt>0)this.cancel()
      } else if(c.target) {
        this.onShake(c.type==='heavy'||c.type==='burst'?.129:c.type==='array'?.023:.063)
        if(c.type!=='array')this.onCue(c.critical?'critical':'hit')
        this.drawTime=4.72
      }
      this.onContact(c)
    }
    this.array.onImpact=(p,last)=>{
      if(last){this.onCue('burst');this.onShake(.242);this.damage.hitStop=.068}
      else this.onCue('swordDrop')
      this.onImpact(p,last)
    }
    this.projectiles.onThreat=(amount,p,push)=>this.damage.incoming(amount,p,push,this.action==='array')
    this.projectiles.onCollide=(p,k)=>{this.onBlock(p,k);this.onCue('block')}
  }
  private strike(e:Enemy) {
    const spec=moves[e.move],p=this.body.position
    const d=dist(e.pos,p),power=e.attack*spec.power*(e.rage?1.21:1)
    this.onStrike(e)
    if(e.move==='throw') {
      this.projectiles.ember(e);this.onCue('bolt');return
    }
    if(e.move==='quake'||e.move==='enrage') {
      this.projectiles.pulse(e,spec.radius,power);this.onShake(.161);this.onCue('thud');return
    }
    if(e.boss||e.kind==='brute'){this.onShake(.12*(1-smooth(2,18,d)));this.onCue('thud',d)}
    const range=e.move==='leap'?spec.radius:spec.reach
    if(d>range+.29||Math.abs(e.pos.y-p.y)>(e.boss?2.49:e.kind==='wolf'?1.14:1.92))return
    if(Math.abs(angleDiff(e.yaw,yawTo(e.pos,p)))>spec.arc)return
    if(!visible(this.physics,e.pos,p,Math.min(e.spec.height*.69,1.84),1.01))return
    const committed=this.action==='array'||this.action==='cut3'&&!e.boss&&this.progress<.7
    this.damage.incoming(power,e.pos,e.boss?9.4:4.6,committed)
  }
  private tip(text:string) {
    if(this.tipTimer<=0){this.onTip(text);this.tipTimer=1.11}
  }
  private cancel(){
    this.action=undefined;this.queued=undefined;this.chain=this.charge=this.elapsed=this.progress=this.queueLife=0
    this.struck=false
  }
  interrupt() {
    if(this.action==='charge')this.cancel()
    this.queued=undefined;this.queueLife=0
  }
  endEncounter() {
    this.cancel()
    this.drawTime=this.chainLeft=0
    this.target=this.lock.locked=this.lock.hovered=undefined
    this.projectiles.clear()
    this.array.reset()
    this.pose.pose='free';this.pose.progress=0;this.pose.drawn=false
  }
  private request(i:Input) {
    let key:Pending|undefined
    if(i.pressed('KeyQ'))key='array'
    else if(i.pressed('KeyE'))key='wave'
    else if(i.heavyPressed)key='heavy'
    else if(i.lightPressed || i.lightHeld&&(!this.action||this.progress>.55))key='light'
    if(!key)return
    if(key==='wave'||key==='array'){
      if(this.cooldown[key]>.167){this.tip('神通尚在调息');return}
      if(this.damage.qi<skills[key].cost){this.tip('灵力不足');return}
    }
    if(key==='light'&&this.queued&&this.queued!=='light')return
    this.queued=key;this.queueLife=.313
  }
  private start(action:Action,i:Input) {
    const {damage,body}=this
    if(action==='wave'||action==='array'){
      const skill=skills[action]
      if(this.cooldown[action]>0||damage.qi<skill.cost)return
      damage.qi-=skill.cost
      this.cooldown[action]=this.durations[action]=skill.cooldown*damage.power.cooldown
    }
    const release=action==='heavy'&&this.action==='charge'
    if(!release)this.charge=0
    this.elapsed=this.progress=0
    this.struck=false;this.action=action
    this.drawTime=4.48
    this.queued=undefined;this.queueLife=0
    const isSpell=action==='array'||action==='wave'
    this.target=this.lock.nearest(body.position,i.yaw,isSpell?attacks[action].range:action==='heavy'?13:5.35,isSpell?1.07:1.84)
    this.facing=this.target?yawTo(body.position,this.target.pos):i.yaw
    if(action!=='charge') {
      this.swingCount++
      if(action.startsWith('cut')) {
        this.chain=Number(action[3])
        this.chainLeft=attacks[action].duration+.694
      } else {this.chain=0;this.chainLeft=0}
    }
    this.onCue(action)
  }
  private hit(action:Attack) {
    this.struck=true
    this.lastStrike=this.time
    const info=attacks[action],p=this.body.position
    const target=this.target?.alive?this.target:undefined
    const yaw=this.facing
    this.onAction(action,p,yaw,this.charge)
    if(action==='wave') {
      this.projectiles.sword(yaw,false,info.power)
      this.onShake(.079)
    } else if(action==='array') {
      this.array.cast(yaw,target)
      this.onShake(.092)
    } else {
      const heavy=action==='heavy'
      if(heavy)this.projectiles.sword(yaw,true,.81+this.charge*1.43,this.charge)
      for(const e of this.enemies.list) {
        if(!e.alive)continue
        const d=dist(p,e.pos),elevation=e.pos.y+e.airborne-p.y
        if(d>info.range+e.spec.radius || elevation>2.064 || elevation< -e.spec.height-.66)continue
        if(Math.abs(angleDiff(yaw,yawTo(p,e.pos)))>info.arc+Math.atan2(e.spec.radius,Math.max(.1,d)))continue
        if(!visible(this.physics,p,e.pos,.92,e.spec.height*.641))continue
        const ratio=info.power*(heavy?1+this.charge*.944:1)
        this.damage.strike(e,ratio,info.push*(heavy?1+this.charge:1),heavy?'heavy':'melee')
      }
      if(action==='cut3'||heavy)this.onShake(.073)
    }
  }
  private advance(i:Input,dt:number) {
    this.elapsed+=dt
    const a=this.action
    if(!a)return
    if(a==='charge') {
      this.charge=this.progress=clamp(this.elapsed/1.22)
      this.facing=this.target?.alive?yawTo(this.body.position,this.target.pos):i.yaw
      if(!i.heavyHeld)this.start('heavy',i)
      return
    }
    this.progress=clamp(this.elapsed/attacks[a].duration)
    if(!this.struck && this.target?.alive && this.progress<.33)this.facing=yawTo(this.body.position,this.target.pos)
    if(!this.struck && this.progress>=attacks[a].hit)this.hit(a)
    if(this.progress>=1){
      this.action=undefined;this.progress=0;this.charge=0
    }
  }
  update(dt:number,i:Input) {
    const {body:b,damage:h,control,pose}=this,p=b.position
    this.time+=dt
    this.drawTime=Math.max(0,this.drawTime-dt)
    this.chainLeft=Math.max(0,this.chainLeft-dt)
    this.tipTimer=Math.max(0,this.tipTimer-dt)
    this.cooldown.array=Math.max(0,this.cooldown.array-dt)
    this.cooldown.wave=Math.max(0,this.cooldown.wave-dt)
    if((this.queueLife-=dt)<=0)this.queued=undefined
    if(!this.chainLeft)this.chain=0
    h.tick(dt,this.enemies.fighting)
    this.lock.update(p,i.yaw,i.pressed('KeyT')||i.pressed('Mouse1'))
    if(b.flight.active||!h.alive)this.lock.locked=undefined
    if(this.lock.locked) {
      i.yaw=steer(i.yaw,yawTo(p,this.lock.locked.pos),9.1,dt)
    }
    if(h.alive&&!b.flight.active&&(b.dodge>0||h.hurt>0)) {
      if(i.pressed('KeyE') || i.pressed('KeyQ') || i.lightPressed || i.heavyPressed){
        this.request(i)
        if(this.queued)this.queueLife=Math.max(this.queueLife,h.hurt+.12,b.dodge+.12)
      }
    }
    if(h.alive&&!b.flight.active&&!b.dodge&&h.hurt<=0) {
      this.request(i)
      if(i.dodge && !b.cooldown && this.action!=='array' && b.grounded)this.cancel()
      if(!this.action&&this.queued){
        const command=this.queued
        if(command==='light')this.start(this.chain===1?'cut2':this.chain===2?'cut3':'cut1',i)
        else if(command==='heavy')this.start('charge',i)
        else this.start(command,i)
      }
      this.advance(i,dt)
    } else if(b.flight.active&&(i.lightPressed||i.pressed('KeyE')||i.pressed('KeyQ')||i.heavyPressed))this.tip('按 R 落地后出剑')
    const act=this.action
    control.disabled=h.hurt>0||!h.alive
    control.canFly=!act&&!control.disabled
    control.canDodge=act!=='array'&&!control.disabled
    control.turn=act?this.facing:this.lock.locked?i.yaw:undefined
    control.boost=h.power.speed
    control.realm=h.power.realm
    control.scale=act==='charge'?.34:act==='array'?.04:act?.228:1
    control.lunge=0
    if(act&&act!=='charge'){
      const spec=attacks[act]
      const close=this.target?.alive && dist(p,this.target.pos)<this.target.spec.radius+1.29
      control.lunge=(close?0:spec.lunge)*Math.sin(Math.PI*clamp(this.progress/spec.lock))
    }
    b.update(dt,i,control)
    this.enemies.update(dt,p,h.alive)
    this.projectiles.update(dt)
    this.array.update(dt)
    for(const e of this.enemies.list){
      if(!e.alive||!e.active||e.airborne>.3||b.flight.active||b.dodge||Math.abs(e.pos.y-p.y)>2.34)continue
      const min=e.spec.radius+(e.boss?.88:.41),d=dist(p,e.pos)
      if(d<min) {
        const dx=d<.001?Math.sin(e.yaw):(p.x-e.pos.x)/d
        const dz=d<.001?-Math.cos(e.yaw):(p.z-e.pos.z)/d
        this.physics.move(p,dx*(min-d),dz*(min-d),.31,1.84,b.grounded)
      }
    }
    pose.drawn=h.alive&&this.drawTime>0
    pose.pose=!h.alive?'death':h.hurt>0?'hurt':this.action??'free'
    pose.progress=!h.alive?clamp(h.defeat/1.18):h.hurt>0?1-h.hurt/.291:this.progress
  }
  reset(){
    this.endEncounter()
    this.cooldown.array=this.cooldown.wave=this.tipTimer=0
    this.damage.reset()
    this.enemies.reset()
  }
}
