import * as T from 'three'
import { Input } from '../core/Input'
import { Physics } from '../core/Physics'
import { clamp, damp, steer, angleDiff } from '../utils/math'
import { SECT_Y, spawn, WATER_Y } from '../data/places'
import { SwordFlight } from './SwordFlight'

export type MotionEvent = 'jump'|'airStep'|'land'|'dodge'|'blocked'|'ripple'|'takeoff'|'airborne'|'descent'|'altitude'
export interface Control {
  realm:number
  scale:number
  boost:number
  turn?:number
  lunge:number
  disabled:boolean
  canDodge:boolean
  canFly:boolean
}
export function freeControl():Control {
  return {realm:0,scale:1,boost:1,lunge:0,disabled:false,canDodge:true,canFly:true}
}
export class CharacterController {
  readonly position=new T.Vector3(spawn.x,SECT_Y,spawn.z)
  readonly velocity=new T.Vector3()
  readonly impulse=new T.Vector3()
  readonly flight:SwordFlight
  readonly direction=new T.Vector3()
  readonly dodgeDir=new T.Vector3()
  yaw=0
  turnSpeed=0
  grounded=true
  speed=0
  walk=false
  sprint=false
  dodge=0
  cooldown=0
  land=0
  airborne=0
  invulnerable=0
  onWater=false
  leftGround=0
  private airSteps=0
  private airDodge=false
  private jumpBuffer=0
  private footTimer=0
  onEvent=(_event:MotionEvent)=>{}
  onStep=(_fast:boolean,_wet:boolean)=>{}
  constructor(readonly physics:Physics) {
    this.flight=new SwordFlight(this,physics)
    this.flight.onEvent=e=>this.onEvent(e==='launch'?'takeoff':e==='glide'?'airborne':e==='landing'?'descent':e==='limit'?'altitude':'blocked')
    this.place(spawn.x,spawn.z)
  }
  place(x:number,z:number,y?:number,yaw=0) {
    const field=this.physics.terrain(x,z)
    const floor=this.floor(x,z,(y??field)+2.14)
    this.position.set(x,Math.max(floor,y??floor),z)
    this.yaw=yaw
    this.flight.reset()
    this.grounded=this.position.y<=floor+.02
    this.velocity.set(0,0,0);this.impulse.set(0,0,0)
    this.jumpBuffer=this.speed=this.cooldown=this.land=this.dodge=this.airborne=this.leftGround=this.turnSpeed=0
    this.invulnerable=0
    this.sprint=false
    this.airSteps=0;this.airDodge=false
    this.onWater=floor<=WATER_Y+.002
  }
  floor(x:number,z:number,maxY:number){
    return Math.max(WATER_Y+.002,this.physics.ground(x,z,maxY))
  }
  knock(dx:number,dz:number,strength:number) {
    const s=strength/Math.max(.001,Math.hypot(dx,dz))
    this.impulse.x=dx*s;this.impulse.z=dz*s
  }
  update(dt:number,i:Input,control:Control) {
    const {position:p,velocity:v,physics}=this
    this.cooldown=Math.max(0,this.cooldown-dt)
    this.invulnerable=Math.max(0,this.invulnerable-dt)
    this.dodge=Math.max(0,this.dodge-dt)
    this.land=Math.max(0,this.land-dt)
    if (i.pressed('KeyZ')) this.walk=!this.walk
    const x=i.axis('KeyD','KeyA'),z=i.axis('KeyW','KeyS')
    const moving=!!(x||z) && !control.disabled
    const f=moving ? 1/Math.max(1,Math.hypot(x,z)):0
    const s=Math.sin(i.yaw),c=Math.cos(i.yaw)
    this.direction.set((s*z+c*x)*f,0,(s*x-c*z)*f)
    const prev=this.yaw
    if (i.pressed('KeyR') && (this.flight.active||control.canFly) && !control.disabled && !this.dodge) this.flight.toggle()
    if(this.flight.active){
      if(this.flight.update(dt,i,this.direction.x,this.direction.z,control.boost))this.onEvent('land')
      this.speed=Math.hypot(v.x,v.z)
      this.turnSpeed=angleDiff(prev,this.yaw)/dt
      this.onWater=false
      return
    }
    this.jumpBuffer=i.pressed('Space')?.122:Math.max(0,this.jumpBuffer-dt)
    this.leftGround=this.grounded?0:this.leftGround+dt
    if(this.grounded){this.airSteps=0;this.airDodge=false}
    if(i.dodge && !this.cooldown && (this.grounded||control.realm>=2&&!this.airDodge) && control.canDodge && !control.disabled) {
      this.dodge=.39
      this.cooldown=control.realm>=3?.58:.7667
      if(!this.grounded){this.airDodge=true;v.y=Math.max(2.47,v.y*.66)}
      this.invulnerable=.292
      this.dodgeDir.copy(this.direction)
      if(!moving)this.dodgeDir.set(s,0,-c)
      this.yaw=Math.atan2(this.dodgeDir.x,-this.dodgeDir.z)
      this.onEvent('dodge')
    }
    this.sprint=i.sprint && moving
    if(this.dodge>0) {
      const t=1-this.dodge/.39
      const velocity=5.8+11.64*Math.sin(Math.PI*t)**.69
      v.x=this.dodgeDir.x*velocity
      v.z=this.dodgeDir.z*velocity
    } else {
      if(!control.disabled && (moving||control.turn!==undefined)) {
        const target=control.turn??Math.atan2(this.direction.x,-this.direction.z)
        this.yaw=steer(this.yaw,target,control.turn!==undefined?26:17.3,dt)
      }
      const speed=(this.sprint?9.84:this.walk?2.03:5.19)*control.boost*control.scale
      const responsiveness=this.grounded?(moving?12.85:17.5):4.86
      v.x=damp(v.x,this.direction.x*speed,responsiveness,dt)
      v.z=damp(v.z,this.direction.z*speed,responsiveness,dt)
    }
    this.turnSpeed=clamp(angleDiff(prev,this.yaw)/dt,-10,10)
    const leap=this.leftGround>=.093
    const maxExtra=control.realm===4?2:control.realm>0?1:0
    if(this.jumpBuffer>0 && (!leap||this.airSteps<maxExtra&&this.airborne>.104) && !this.dodge && control.canDodge&&!control.disabled) {
      v.y=(leap?7.81:8.46)*Math.sqrt(control.boost)
      if(leap)this.airSteps++
      this.jumpBuffer=0
      this.grounded=false;this.leftGround=1;this.airborne=0
      this.onEvent(leap?'airStep':'jump')
    }
    const lunge=this.dodge?0:control.lunge
    const dx=(v.x+this.impulse.x+Math.sin(this.yaw)*lunge)*dt
    const dz=(v.z+this.impulse.z-Math.cos(this.yaw)*lunge)*dt
    this.impulse.multiplyScalar(Math.exp(-dt*8.3))
    const lastX=p.x,lastZ=p.z
    physics.move(p,dx,dz,.31,1.79,this.grounded)
    const actual=Math.hypot(p.x-lastX,p.z-lastZ)/dt
    this.speed=damp(this.speed,Math.min(actual,Math.hypot(v.x,v.z)),22,dt)
    const ground=this.floor(p.x,p.z,p.y+(this.grounded?.466:.066))
    if(v.y>0) {
      const room=physics.roof(p.x,p.y,p.z,1.86,.29)
      if(p.y+v.y*dt>=room) { p.y=room;v.y=0 }
    }
    v.y=Math.max(-41,v.y-dt*23.56)
    p.y+=v.y*dt
    if(p.y<=ground+.008 && v.y<=0) {
      if(!this.grounded && this.airborne>.165) {
        this.land=clamp(.177-v.y*.011,.216,.49)
        this.onEvent('land')
      }
      this.grounded=true;this.airborne=0
      p.y=ground;v.y=0
    } else {
      this.grounded=false
      this.airborne+=dt
    }
    const wet=this.grounded && Math.abs(ground-WATER_Y)<.012
    if(wet&&!this.onWater)this.onEvent('ripple')
    this.onWater=wet
    if(this.grounded && !this.dodge && this.speed>1) {
      this.footTimer+=dt*(this.speed>6.5?4.46:this.speed>3?3.35:2.4)
      if(this.footTimer>=1){
        this.footTimer-=1;this.onStep(this.sprint,wet)
      }
    } else this.footTimer=.32
  }
}
