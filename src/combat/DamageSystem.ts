import { Vector3 } from 'three'
import { Enemy } from '../enemies/Enemy'
import { CharacterController } from '../characters/CharacterController'
import { basePower, Power } from '../data/skills'
import { clamp } from '../utils/math'

export type StrikeType='melee'|'heavy'|'wave'|'array'|'burst'
export interface Contact {
  target:Enemy|null
  point:Vector3
  value:number
  critical:boolean
  type:StrikeType|'enemy'|'dodge'|'heal'
}
export class DamageSystem {
  power=basePower()
  hp=this.power.maxHp
  qi=this.power.maxQi
  hitStop=0
  lastDamage=99
  hurt=0
  flash=0
  defeat=0
  grace=0
  get alive(){return this.hp>0}
  onContact=(_event:Contact)=>{}
  onKill=(_enemy:Enemy)=>{}
  onDefeat=()=>{}
  constructor(readonly body:CharacterController) {}
  stats(power:Power,full=false) {
    const old=this.power
    this.power=power
    this.hp=full?power.maxHp:clamp(this.hp+(this.alive?Math.max(0,power.maxHp-old.maxHp):0),0,power.maxHp)
    this.qi=full?power.maxQi:clamp(this.qi+Math.max(0,power.maxQi-old.maxQi),0,power.maxQi)
  }
  restore(hp:number,qi=0) {
    if(!this.alive)return
    const amount=Math.min(hp,this.power.maxHp-this.hp)
    this.hp+=amount;this.qi=Math.min(this.qi+qi,this.power.maxQi)
    if(amount>=1)this.onContact({type:'heal',target:null,point:this.body.position,value:Math.round(amount),critical:false})
  }
  roll(ratio:number,type:StrikeType) {
    const {power}=this
    const scale=type==='array'||type==='burst'?power.arrayScale:type==='wave'?power.waveScale:power.bladeScale
    const critical=Math.random()<power.crit
    const value=Math.max(1,Math.round(ratio*power.attack*scale*(critical?1.59:1)))
    return {value,critical}
  }
  strike(e:Enemy,ratio:number,push:number,type:StrikeType,origin=this.body.position) {
    if(!e.alive || !this.alive)return
    const {power}=this
    const {value,critical}=this.roll(ratio*(e.rage?.954:1),type)
    const kill=e.receive(value,origin,push)
    if(type==='heavy'||type==='melee'){
      this.hitStop=Math.max(this.hitStop,type==='heavy'?.061:critical?.056:.039)
      this.restore(0,type==='heavy'?7:4)
    }
    if(power.lifesteal>0)this.restore(value*power.lifesteal)
    this.onContact({target:e,point:e.pos,value,critical,type})
    if(kill)this.onKill(e)
  }
  incoming(value:number,from:Vector3,push:number,unflinching=false) {
    if(!this.alive || this.grace>0)return false
    const b=this.body
    if(b.invulnerable>0) {
      this.onContact({type:'dodge',target:null,point:b.position,value:0,critical:false})
      return false
    }
    if(b.flight.active)return false
    const n=Math.max(1,Math.round(value*(1-this.power.guard)))
    this.hp=Math.max(0,this.hp-n)
    this.lastDamage=0;this.grace=.48;this.flash=.217
    if(!unflinching) {
      b.knock(b.position.x-from.x,b.position.z-from.z,push)
      this.hurt=.291
    }
    this.hitStop=.046
    this.onContact({target:null,point:b.position,value:n,critical:false,type:'enemy'})
    if(!this.alive){this.defeat=0;this.hurt=0;b.velocity.setScalar(0);this.onDefeat()}
    return true
  }
  tick(dt:number,combat:boolean){
    this.lastDamage+=dt
    this.grace=Math.max(0,this.grace-dt)
    this.hurt=Math.max(0,this.hurt-dt);this.flash=Math.max(0,this.flash-dt)
    if(!this.alive){this.defeat+=dt;return}
    const p=this.power
    this.qi=Math.min(p.maxQi,this.qi+p.regen*dt*(combat?1:1.42))
    if(!combat&&this.lastDamage>6.25)this.hp=Math.min(p.maxHp,this.hp+dt*p.maxHp*.031)
  }
  reset() {
    this.hp=this.power.maxHp;this.qi=this.power.maxQi
    this.hitStop=this.hurt=this.flash=this.defeat=0
    this.grace=1.55;this.lastDamage=99
  }
}
