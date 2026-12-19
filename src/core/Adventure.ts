import { CharacterModel } from '../characters/CharacterModel'
import { CombatSystem } from '../combat/CombatSystem'
import { freshGrowth, CultivationSystem } from '../cultivation/CultivationSystem'
import { freshJournal, QuestSystem } from '../quests/QuestSystem'
import { clamp, dist } from '../utils/math'
import { DayNight } from '../world/DayNight'
import { Input } from './Input'
import { SaveSlot, SaveStore, Snapshot } from './SaveStore'
import { fail } from '../cultivation/Inventory'
import { spawn } from '../data/places'
import { GuardianTrial } from '../quests/GuardianTrial'
import { LanternRun } from '../quests/LanternRun'

export class Adventure {
  readonly saves=new SaveStore()
  readonly growth=freshGrowth()
  readonly journal=freshJournal()
  readonly cultivation:CultivationSystem
  readonly quests:QuestSystem
  readonly trial:GuardianTrial
  readonly lantern:LanternRun
  elapsed=0
  private autoTime=0
  private requested=false
  running=false
  onSaved=(_ok:boolean,_text:string)=>{}
  constructor(private combat:CombatSystem,actor:CharacterModel,private day:DayNight,private input:Input){
    this.cultivation=new CultivationSystem(this.growth,combat.damage,actor)
    this.quests=new QuestSystem(this.journal,this.cultivation,()=>this.elapsed)
    this.cultivation.onChange=()=>this.request()
    this.quests.onProgress=()=>this.request()
    this.trial=new GuardianTrial(combat,this.quests,this.cultivation)
    this.lantern=new LanternRun(combat,this.quests,this.cultivation,input)
    combat.onKill=e=>{
      if(e.boss&&this.trial.active)this.trial.complete()
      else this.quests.slain(e.kind)
    }
    const hit=combat.onAction
    combat.onAction=(a,p,yaw,charge)=>{
      hit(a,p,yaw,charge)
      this.quests.train(a,p)
    }
  }
  tick(dt:number){
    this.elapsed+=dt;this.autoTime+=dt
    this.cultivation.update(dt)
    this.trial.tick(dt)
    this.lantern.tick(dt)
    if(this.autoTime>24 || this.requested && this.autoTime>.52){
      if(this.combat.damage.alive && (!this.combat.enemies.fighting||this.requested)){
        const res=this.save('auto')
        this.onSaved(res.ok,res.text)
      }
    }
  }
  request(){this.requested=true}
  capture():Snapshot {
    const c=this.combat,b=c.body,h=c.damage,p=b.position
    const enemies=c.enemies.list.filter(e=>e.hp!==e.maxHp||!e.alive).map(e=>({id:e.id,hp:e.hp,x:e.pos.x,y:e.pos.y,z:e.pos.z,deadTime:e.alive?0:e.timer}))
    return {version:1,when:Date.now(),playtime:this.elapsed,hour:this.day.hour,
      player:{x:p.x,y:p.y,z:p.z,yaw:this.input.yaw,pitch:this.input.pitch,facing:b.yaw,flight:b.flight.active,hp:h.hp,qi:h.qi},
      growth:structuredClone(this.growth),journal:structuredClone(this.journal),enemies,
      trial:this.trial.state?{...this.trial.state}:undefined,
      flightRun:this.lantern.state?{...this.lantern.state}:undefined,
      cooldown:{wave:c.cooldown.wave,array:c.cooldown.array,potion:this.cultivation.drinkCooldown}}
  }
  save(slot:SaveSlot) {
    if(!this.running)return fail('尚未开始游历')
    if(!this.combat.damage.alive)return fail('请先复苏再保存')
    const res=this.saves.write(slot,this.capture())
    this.requested=false;this.autoTime=0
    return res
  }
  load(s?:Snapshot) {
    const c=this.combat,h=c.damage,b=c.body
    c.reset()
    Object.assign(this.growth,s?structuredClone(s.growth):freshGrowth())
    Object.assign(this.journal,s?structuredClone(s.journal):freshJournal())
    this.cultivation.refresh(true)
    this.cultivation.drinkCooldown=s?.cooldown.potion??0
    this.elapsed=s?.playtime??0
    this.day.hour=s?.hour??9.38
    this.day.tick(0)
    this.trial.restore(s?.trial)
    if(s) {
      const p=s.player
      b.place(p.x,p.z,p.y,p.facing)
      if(p.flight) {b.flight.mode='glide';b.flight.blend=1;b.grounded=false}
      this.input.yaw=p.yaw;this.input.pitch=p.pitch
      h.hp=clamp(p.hp,1,h.power.maxHp)
      h.qi=clamp(p.qi,0,h.power.maxQi)
      c.cooldown.wave=s.cooldown.wave;c.cooldown.array=s.cooldown.array
      for(const save of s.enemies) {
        const enemy=c.enemies.list[save.id]
        if(!enemy || enemy.boss&&!save.hp)continue
        if(dist(enemy.home,save)<enemy.spec.leash+9)enemy.pos.set(save.x,save.y,save.z)
        enemy.hp=clamp(save.hp,0,enemy.maxHp)
        if(!enemy.hp){enemy.change('death');enemy.timer=Math.max(1.69,save.deadTime)}
        if(enemy.boss&&enemy.hp<=enemy.maxHp*.5)enemy.rage=true
      }
    } else {
      b.place(spawn.x,spawn.z)
      this.input.yaw=0;this.input.pitch=.143
    }
    this.lantern.restore(s?.flightRun)
    this.running=true;this.autoTime=0;this.requested=false
  }
  revive() {
    const c=this.combat
    c.reset();this.trial.restore();this.lantern.restore()
    c.body.place(spawn.x,spawn.z)
    this.input.yaw=0;this.input.pitch=.143
    this.request()
  }
}
