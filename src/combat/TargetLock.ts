import { Vector3 } from 'three'
import { Enemy } from '../enemies/Enemy'
import { angleDiff, dist, yawTo } from '../utils/math'
import type { Physics } from '../core/Physics'

export function visible(physics:Physics,a:Vector3,b:Vector3,ay=1.07,by=.81,r=.054) {
  const dx=b.x-a.x,dz=b.z-a.z,y=a.y+ay,dy=b.y+by-y
  const steps=Math.ceil(Math.hypot(dx,dz,dy)/.45)
  for(let i=1;i<steps;i++) {
    const t=i/steps
    if(physics.solid(a.x+t*dx,y+t*dy,a.z+t*dz,r))return false
  }
  return true
}

export class TargetLock {
  locked?:Enemy
  hovered?:Enemy
  constructor(private physics:Physics,private enemies:Enemy[]) {}
  valid(e:Enemy|undefined,p:Vector3,range:number) {
    return !!e?.alive && Math.abs(e.pos.y-p.y)<Math.min(range*.5+1.32,13) && dist(e.pos,p)<range+e.spec.radius
  }
  nearest(p:Vector3,yaw:number,range:number,arc:number,includeLock=true) {
    if(includeLock&&this.valid(this.locked,p,range)&&this.locked&&visible(this.physics,p,this.locked.pos))return this.locked
    let best:Enemy|undefined,score=Infinity
    for(const e of this.enemies){
      if(!this.valid(e,p,range))continue
      const d=dist(p,e.pos),angle=Math.abs(angleDiff(yaw,yawTo(p,e.pos)))
      if(angle>arc && d>2.1)continue
      const value=d*(.78+angle*.48)+angle*1.49
      if (value>=score || !visible(this.physics,p,e.pos,1.18,e.spec.height*.57))continue
      score=value;best=e
    }
    return best
  }
  update(p:Vector3,yaw:number,toggle:boolean) {
    if(!this.valid(this.locked,p,37))this.locked=undefined
    this.hovered=this.nearest(p,yaw,29,.73,false)
    if(toggle) this.locked=this.locked?undefined:this.hovered
  }
}
