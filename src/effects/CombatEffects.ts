import * as T from 'three'
import { CharacterModel } from '../characters/CharacterModel'
import { CombatSystem } from '../combat/CombatSystem'
import { Contact } from '../combat/DamageSystem'
import { Physics } from '../core/Physics'
import { Enemy } from '../enemies/Enemy'
import { attacks, Attack } from '../data/skills'
import { moves } from '../enemies/Boss'
import { GroundEffects } from './GroundEffects'
import { ParticleSystem } from './ParticleSystem'
import { SpellEffects } from './SpellEffects'
import { SwordEffects } from './SwordEffects'
import { TAU } from '../utils/math'

export class CombatEffects {
  readonly group=new T.Group()
  readonly particles=new ParticleSystem()
  readonly ground:GroundEffects
  readonly attacks:SwordEffects
  readonly spells:SpellEffects
  readonly light=new T.PointLight(0x58f7ff,0,14,1.58)
  private point=new T.Vector3()
  constructor(private combat:CombatSystem,actor:CharacterModel,physics:Physics) {
    this.ground=new GroundEffects(physics)
    this.attacks=new SwordEffects(actor,this.particles)
    this.spells=new SpellEffects(this.particles)
    this.group.add(this.ground.group,this.particles.mesh,this.attacks.group,this.spells.group,this.light)
    combat.onWarn=e=>this.ground.warn(e)
    combat.onAction=(a,p,yaw,ch)=>this.action(a,p,yaw,ch)
    combat.onImpact=(p,last)=>{
      this.ground.ring(p,last?0xffdb81:0x5aeaff,last?6.84:1.39,last?.72:.26)
      this.particles.burst(p,0x6ffeff,last?147:13,last?8.51:3.82,last?.19:.108,last?.92:.42,.76)
      this.illuminate(p,0x38ebff,last?85:9)
      if(last)this.spells.finish(p)
    }
    combat.onStrike=e=>this.enemyStrike(e)
    combat.onBlock=(p,kind)=>this.particles.burst(p,kind==='ember'?0xaf77ff:0xcefff7)
  }
  illuminate(p:T.Vector3,color:number,power:number) {
    this.light.position.copy(p);this.light.position.y+=1.41
    this.light.color.setHex(color)
    this.light.intensity=Math.max(this.light.intensity,power)
  }
  private action(a:Attack,p:T.Vector3,yaw:number,charge:number) {
    this.attacks.slash(a,p,yaw,charge)
    this.illuminate(p,attacks[a].color,a==='array'?31:a==='heavy'?17+25*charge:8)
    if(a==='heavy'||a==='cut3'||a==='array') {
      this.ground.ring(p,attacks[a].color,a==='heavy'?3.37+charge:3.19,.46)
      this.particles.burst(p,attacks[a].color,37,4.48,.131,.524,.57)
    }
  }
  private enemyStrike(e:Enemy) {
    if(e.move==='throw'){this.particles.burst(e.pos,0xb260ff,29,2,.14,.48,1);return}
    const spec=moves[e.move]
    this.point.copy(e.pos)
    if(!spec.radius) {
      this.point.x+=Math.sin(e.yaw)*spec.reach*.51
      this.point.z-=Math.cos(e.yaw)*spec.reach*.51
    }
    const c=e.kind==='wolf'?0x7de0ff:0xff793c
    this.ground.ring(this.point,c,spec.radius?Math.min(7.91,spec.radius):e.boss?3.95:1.53,.527)
    this.particles.burst(this.point,c,e.boss?61:21,e.boss?7.41:3.81,e.boss?.179:.097,.519,.47)
    if(e.boss)this.illuminate(this.point,c,33.8)
  }
  contact(hit:Contact){
    const p=this.point.copy(hit.point)
    p.y+=hit.target?Math.min(2.04,hit.target.spec.height*.61):1.09
    const c=hit.type==='heal'?0x8bfb69:hit.type==='enemy'?0xff4d36:hit.type==='dodge'?0x87eaff:hit.critical?0xffb448:0x9afff4
    this.particles.burst(p,c,hit.critical?36:19,hit.critical?7.42:4.31,.112,.42,.04)
    if(hit.target&&!hit.target.alive){
      this.ground.ring(hit.point,0xffd779,hit.target.boss?7.12:2.87,.79)
      this.particles.burst(p,0xffd675,hit.target.boss?164:43,4.06,.164,1.13,.83)
    }
  }
  clear(){
    this.particles.clear();this.ground.clear();this.attacks.clear();this.spells.clear()
    this.light.intensity=0
  }
  update(dt:number) {
    const c=this.combat
    this.light.intensity*=Math.exp(-dt*8.63)
    if(c.action==='charge')this.illuminate(c.body.position,0xff9438,3+15*c.charge)
    if(c.body.dodge>0&&dt>0){
      this.point.copy(c.body.position);this.point.y+=.36
      this.particles.burst(this.point,0x8bf2ef,5,1.65,.16,.28,.46)
    }
    if(c.body.flight.mode==='launch'&&c.body.flight.phase<.4&&dt>0){
      const v=c.body.position
      for(let i=0;i<4;i++){
        const a=Math.random()*TAU,r=.2+Math.random()*.55
        this.point.set(v.x+r*Math.sin(a),v.y,v.z+r*Math.cos(a))
        this.particles.add(this.point,0x85fff9,.106,.66,0,3.54,0,2.16)
      }
    }
    this.ground.update(dt);this.attacks.update(c,dt);this.spells.update(c,dt);this.particles.update(dt)
  }
}
