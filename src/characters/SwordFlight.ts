import * as T from 'three'
import { Physics } from '../core/Physics'
import { clamp, damp, smooth, steer, angleDiff } from '../utils/math'
import { Input } from '../core/Input'
import { WATER_Y } from '../data/places'

export interface FlightBody {
  position:T.Vector3
  velocity:T.Vector3
  yaw:number
  grounded:boolean
  land:number
}
type Mode='ground'|'launch'|'glide'|'descend'
const bladeClearance=.19

export class SwordFlight {
  mode:Mode='ground'
  phase=0
  blend=0
  bank=0
  pitch=0
  thrust=0
  maxAltitude=258
  onEvent=(_name:'launch'|'glide'|'landing'|'ceiling'|'limit')=>{}
  get active() {return this.mode!=='ground'}
  constructor(private body:FlightBody,private physics:Physics){}
  reset() {
    this.mode='ground'
    this.blend=this.bank=this.pitch=this.thrust=this.phase=0
  }
  toggle() {
    const {position:p,velocity:v}=this.body
    if (this.mode==='ground') {
      if(this.physics.roof(p.x,p.y,p.z,1.91,.36)<p.y+1.28) {
        this.onEvent('ceiling')
        return
      }
      this.mode='launch';this.phase=0
      this.body.grounded=false
      v.y=clamp(v.y,-.3,4)
      this.onEvent('launch')
    } else if(this.mode==='descend') {
      this.mode='glide';this.phase=0
      this.onEvent('glide')
    } else {
      this.mode='descend';this.phase=0
      this.onEvent('landing')
    }
  }
  update(dt:number,i:Input,moveX:number,moveZ:number,boost:number) {
    const b=this.body,p=b.position,v=b.velocity,physics=this.physics
    this.phase+=dt
    const launch=this.mode==='launch',land=this.mode==='descend',input=Math.hypot(moveX,moveZ)
    const maxSpeed=(i.sprint?38:18)*boost
    const accelerate=(launch?smooth(.13,.67,this.phase):1)*(land?.41:1)
    const target=input>.01?Math.atan2(moveX,-moveZ):b.yaw
    const turn=clamp(angleDiff(b.yaw,target)*1.15,-.86,.86)
    b.yaw=steer(b.yaw,target,launch?6.2:i.sprint?4.8:7.1,dt)
    const speed=accelerate*maxSpeed*input
    const cos=Math.cos(b.yaw),sin=Math.sin(b.yaw)
    const rate=land?6:input>.01?3.36:3.18
    v.x=damp(v.x,sin*speed,rate,dt)
    v.z=damp(v.z,-cos*speed,rate,dt)
    this.thrust=clamp(Math.hypot(v.x,v.z)/38)
    this.bank=damp(this.bank,turn*this.thrust*.94,6.2,dt)
    const ground=Math.max(WATER_Y,physics.ground(p.x,p.z,p.y+.56))
    const foot=ground+.135,dist=Math.max(0,p.y-foot)
    let lift=0
    if(launch) {
      const q=clamp(this.phase/.72)
      this.blend=smooth(.04,.57,q)
      lift=1.2+Math.sin(q*Math.PI)*6.9
      if (q>=1) {
        this.mode='glide';this.phase=0;this.blend=1
        this.onEvent('glide')
      }
    } else if(land) {
      lift=-Math.min(32,6+Math.max(.1,dist)*2.9)
      this.blend=smooth(.03,1.16,dist)
    } else {
      this.blend=damp(this.blend,1,9,dt)
      const vertical=+i.heldKey('Space')-+i.ctrl
      const dy=i.pitch>.26?-(i.pitch-.26):i.pitch<-.05?-(i.pitch+.05):0
      lift=vertical?(i.sprint?25:14)*vertical*(vertical<0?1.25:1):dy*this.thrust*19
      if(!vertical)lift+=Math.sin(this.phase*2.62)*.264
      // The sword lifts over rises but still hits rock faces and constructed roofs.
      const aheadX=p.x+v.x*.19,aheadZ=p.z+v.z*.19
      const terrainAhead=physics.terrain(aheadX,aheadZ)
      const rise=clamp(terrainAhead-ground,0,3.87)
      const clearance=vertical<0?.37:1.19+rise
      if(dist<clearance) lift=Math.max(lift,(clearance-dist)*9.32)
      if(dist<.43 && vertical<0)lift=Math.max(lift,-.2)
    }
    v.y=damp(v.y,lift,launch?12.2:land?8.7:5.8,dt)
    const x=p.x,z=p.z,y=p.y
    physics.move(p,v.x*dt,v.z*dt,.348,1.83,false)
    if(Math.abs(x-p.x)<.0001)v.x=0
    if(Math.abs(z-p.z)<.0001)v.z=0
    const floor=Math.max(WATER_Y,physics.ground(p.x,p.z,Math.max(p.y,y)+.26))
    const roof=Math.min(this.maxAltitude,physics.roof(p.x,p.y,p.z,1.89,.32))
    p.y=Math.min(roof,p.y+v.y*dt)
    if(p.y>=roof-.001 && v.y>0) {
      if(roof===this.maxAltitude && v.y>4)this.onEvent('limit')
      v.y=0
    }
    if(land && p.y<=floor+bladeClearance+.001) {
      p.y=floor
      v.y=0
      this.reset()
      b.land=.43;b.grounded=true
      v.x*=.42;v.z*=.42
      return true
    }
    if(p.y<floor+bladeClearance) {p.y=floor+bladeClearance;v.y=Math.max(v.y,0)}
    const slope=Math.atan2(v.y,Math.hypot(v.x,v.z)+9)
    this.pitch=damp(this.pitch,clamp(slope,-.68,.6),6.2,dt)
    if(launch)this.pitch*=.77
    return false
  }
}
