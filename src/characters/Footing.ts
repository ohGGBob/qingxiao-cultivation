import * as T from 'three'
import { CharacterController } from './CharacterController'
import { clamp, damp, lerp, smooth } from '../utils/math'
import { Joint, Limb, Rig } from './Rig'

class Plant {
  readonly ground=new T.Vector3()
  readonly point=new T.Vector3()
  contact=false
  blend=0
  pitch=0
  roll=0
  reset(){this.contact=false;this.blend=this.pitch=this.roll=0}
}

/** Contact anchors are in world space. Joint rotations are corrected after
 *  animation blending so that the torso can turn over a planted foot. */
export class Footing {
  private feet=[new Plant(),new Plant()]
  private hip=new T.Vector3()
  private current=new T.Vector3()
  private aim=new T.Vector3()
  private upperDir=new T.Vector3()
  private lowerDir=new T.Vector3()
  private goal=new T.Vector3()
  private pole=new T.Vector3()
  private inverse=new T.Quaternion()
  private swing=new T.Quaternion()
  private angle=new T.Euler()
  private relative=new T.Quaternion()
  private sink=0
  private prevX=0
  private prevZ=0
  reset(){for(const f of this.feet)f.reset();this.sink=0}
  private align(parent:Joint,bone:Joint,next:Joint,target:T.Vector3,weight:number) {
    parent.getWorldQuaternion(this.inverse).invert()
    this.aim.copy(target).applyQuaternion(this.inverse).normalize()
    this.current.copy(next.position).normalize().applyQuaternion(bone.quaternion)
    this.swing.setFromUnitVectors(this.current,this.aim).multiply(bone.quaternion)
    bone.quaternion.slerp(this.swing,weight)
    bone.updateWorldMatrix(false,false)
  }
  private solve(r:Rig,l:Limb,f:Plant,yaw:number){
    if(f.blend<.005)return
    l.thigh.getWorldPosition(this.hip)
    const a=.44146,b=.42396
    const s=Math.sin(yaw),c=Math.cos(yaw)
    this.goal.subVectors(f.point,this.hip)
    const d=clamp(this.goal.length(),.33,a+b-.0007)
    this.goal.normalize()
    this.pole.set(s+.115*l.side*c,0,-c+.115*l.side*s)
    this.pole.addScaledVector(this.goal,-this.pole.dot(this.goal)).normalize()
    const along=(a*a+d*d-b*b)/(2*d)
    this.upperDir.copy(this.goal).multiplyScalar(along).addScaledVector(this.pole,Math.sqrt(Math.max(0,a*a-along*along)))
    this.lowerDir.copy(this.goal).multiplyScalar(d).sub(this.upperDir)
    this.align(r.pelvis,l.thigh,l.shin,this.upperDir,f.blend)
    this.align(l.thigh,l.shin,l.foot,this.lowerDir,f.blend)
    l.shin.getWorldQuaternion(this.inverse).invert()
    this.angle.set(f.pitch,-yaw-l.side*.067,f.roll,'YXZ')
    this.relative.setFromEuler(this.angle).premultiply(this.inverse)
    l.foot.quaternion.slerp(this.relative,f.blend)
    l.toe.rotation.x*=1-f.blend
  }
  update(r:Rig,b:CharacterController,dt:number,stride:number,enabled:boolean) {
    const p=b.position
    if(!enabled){this.reset();return}
    if(Math.hypot(this.prevX-p.x,this.prevZ-p.z)>1.61)this.reset()
    this.prevX=p.x;this.prevZ=p.z
    const speed=clamp(b.speed,0,11)
    const run=smooth(2.14,4.93,speed),sprint=smooth(5.31,9.74,speed)
    const contact=.568-.227*run-.054*sprint
    const cadence=lerp(1.19+speed*.061,1.67+.587*sprint,run)
    const span=Math.min(1.13,speed*contact/cadence)
    const s=Math.sin(b.yaw),c=Math.cos(b.yaw)
    const velocity=Math.hypot(b.velocity.x,b.velocity.z)
    const forwardX=velocity>.21?b.velocity.x/velocity:s,forwardZ=velocity>.21?b.velocity.z/velocity:-c
    const idle=speed<.38
    let lower=0
    for(let k=0;k<2;k++){
      const f=this.feet[k],l=r.limbs[k],side=l.side
      const phase=(stride+(side<0?.5:0))%1
      const planting=idle||phase<=contact
      const moving=smooth(.38,1.25,speed)
      const strideStrength=phase<=contact?1:Math.max(smooth(contact+.095,contact,phase),smooth(.898,1,phase))
      f.blend=lerp(1,strideStrength,moving)
      const forward=idle?side*.057:span*(.5-clamp(phase/contact))-.017*run
      const lateral=side*lerp(.134,.093,moving)
      const x=p.x+lateral*c+forwardX*forward
      const z=p.z+lateral*s+forwardZ*forward
      if(idle || planting&&!f.contact || Math.hypot(x-f.ground.x,z-f.ground.z)>.22)f.ground.set(x,p.y,z)
      if(!planting&&phase>.87){
        const next=span*.5-speed*(1-phase)/cadence
        f.ground.set(p.x+lateral*c+forwardX*next,p.y,p.z+lateral*s+forwardZ*next)
      }
      f.contact=planting
      if(f.blend<.005)continue
      const gx=f.ground.x,gz=f.ground.z
      const floor=b.floor(gx,gz,p.y+.34)
      const front=b.floor(gx+s*.154,gz-c*.154,p.y+.34)
      const back=b.floor(gx-s*.035,gz+c*.035,p.y+.34)
      const left=b.floor(gx-c*.074,gz-s*.074,p.y+.34),right=b.floor(gx+c*.074,gz+s*.074,p.y+.34)
      const pitch=clamp(Math.atan2(front-back,.189),-.51,.58)
      const roll=clamp(Math.atan2(right-left,.148),-.315,.315)
      f.pitch=damp(f.pitch,pitch,27,dt);f.roll=damp(f.roll,roll,27,dt)
      const footHeight=clamp(Math.max(floor,front-.154*Math.sin(f.pitch),back+.035*Math.sin(f.pitch)),p.y-.295,p.y+.306)
      f.point.set(gx,footHeight+.087,gz)
      l.thigh.getWorldPosition(this.hip)
      const dx=this.hip.x-gx,dz=this.hip.z-gz,dy=this.hip.y-f.point.y
      const remaining=Math.sqrt(Math.max(.149,.861**2-dx*dx-dz*dz))
      lower=Math.max(lower,(dy-remaining)*f.blend)
    }
    this.sink=damp(this.sink,clamp(lower,0,.189),lower>this.sink?54:17,dt)
    r.pelvis.position.y-=this.sink
    r.pelvis.updateWorldMatrix(true,false)
    for(let j=0;j<2;j++)this.solve(r,r.limbs[j],this.feet[j],b.yaw)
  }
}
