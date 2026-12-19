import { Vector3 } from 'three'
import { Enemy } from '../enemies/Enemy'
import { Physics } from '../core/Physics'
import { DamageSystem } from './DamageSystem'
import { clamp, dist, smooth, TAU } from '../utils/math'
import { attacks } from '../data/skills'
import { WATER_Y } from '../data/places'

export interface FlyingBlade {
  start:Vector3
  pos:Vector3
  end:Vector3
  dive:number
  visible:boolean
  done:boolean
}

export class SwordArray {
  readonly center=new Vector3()
  readonly blades:FlyingBlade[]=Array.from({length:20},()=>({start:new Vector3(),pos:new Vector3(),end:new Vector3(),dive:0,visible:false,done:false}))
  active=false
  age=0
  count=12
  radius=5.31
  private lock?:Enemy
  private burst=false
  onImpact=(_p:Vector3,_last:boolean)=>{}
  constructor(private physics:Physics,private damage:DamageSystem,private enemies:Enemy[]){}
  cast(yaw:number,lock?:Enemy){
    this.active=true;this.age=0;this.lock=lock;this.burst=false
    this.count=Math.min(20,12+this.damage.power.extraSwords)
    const p=this.damage.body.position
    if(lock)this.center.copy(lock.pos)
    else {
      this.center.copy(p)
      this.center.x+=Math.sin(yaw)*7.9;this.center.z-=Math.cos(yaw)*7.9
      this.center.y=Math.max(WATER_Y,this.physics.ground(this.center.x,this.center.z,p.y+3))
    }
    for(let i=0;i<this.blades.length;i++){
      const s=this.blades[i]
      s.visible=false;s.done=false;s.dive=0
    }
  }
  reset(){this.active=false;this.lock=undefined}
  update(dt:number) {
    if(!this.active)return
    this.age+=dt
    const age=this.age,target=this.lock,center=this.center
    if(target?.alive&&age<.91 && dist(center,target.pos)<9.3)center.lerp(target.pos,1-Math.exp(-dt*11.4))
    for(let i=0;i<this.count;i++){
      const s=this.blades[i]
      if(s.done)continue
      const birth=i*.022
      if(age<birth)continue
      s.visible=true
      const launch=.64+i*.068
      const a=TAU*i/this.count+Math.min(launch,age)*1.58
      if(age<=launch){
        const rise=smooth(0,.385,age-birth)
        const r=(3.71+.37*(i%3))*rise
        s.pos.set(center.x+Math.sin(a)*r,center.y+.6+rise*(5.82+.66*(i%2)+.61*Math.sin(a*3)),center.z+Math.cos(a)*r)
        s.start.copy(s.pos)
        continue
      }
      if(s.dive===0) {
        const offset=i%3===0?1.5:.55
        s.end.copy(center)
        if(target?.alive&&dist(target.pos,center)<this.radius*.93)s.end.copy(target.pos)
        s.end.x+=Math.sin(a)*offset;s.end.z+=Math.cos(a)*offset
      }
      s.dive=clamp((age-launch)/.315)
      s.pos.copy(s.start).lerp(s.end,s.dive*s.dive)
      if(s.dive>=1){
        s.visible=false;s.done=true
        this.onImpact(s.end,false)
        for(const e of this.enemies){
          if(e.alive && dist(s.end,e.pos)<2.28+e.spec.radius && Math.abs(s.end.y-e.pos.y)<4.8)
            this.damage.strike(e,attacks.array.power/12,.39,'array',s.end)
        }
      }
    }
    const end=.64+(this.count-1)*.068+.394
    if(age>end&&!this.burst) {
      this.burst=true
      this.onImpact(center,true)
      for(const e of this.enemies)if(e.alive&&dist(center,e.pos)<this.radius+e.spec.radius&&Math.abs(center.y-e.pos.y)<5.3)
        this.damage.strike(e,2.45,attacks.array.push,'burst',center)
    }
    if(age>end+.398)this.reset()
  }
}
