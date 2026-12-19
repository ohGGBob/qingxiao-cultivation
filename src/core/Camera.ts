import { PerspectiveCamera, Vector3 } from 'three'
import { Input } from './Input'
import { Physics } from './Physics'
import { clamp, damp } from '../utils/math'
import { WATER_Y } from '../data/places'

export class CameraRig {
  private pivot = new Vector3()
  private ray = new Vector3()
  private length=0
  private initialized=false
  private force=0
  private t=0
  private arenaBlend=0
  private spectacle=0
  showArray=false
  arena=false
  shakeEnabled=true
  constructor(readonly camera:PerspectiveCamera, private input:Input, private physics:Physics) {}
  reset() { this.initialized=false; this.force=0;this.arenaBlend=this.spectacle=0 }
  shake(amount:number) { if (this.shakeEnabled) this.force=Math.max(this.force,amount) }
  follow(p:Vector3,dt:number,flight=0,speed=0,aim=0) {
    const {camera,input,pivot,ray}=this
    const {yaw,pitch}=input
    this.t+=dt
    this.arenaBlend=damp(this.arenaBlend,this.arena?1:0,3.2,dt)
    this.spectacle=damp(this.spectacle,this.showArray?1:0,this.showArray?6:3,dt)
    const targetY=p.y+1.34+flight*.32+this.arenaBlend*.73+this.spectacle*1.11
    if (!this.initialized || Math.hypot(p.x-pivot.x,p.z-pivot.z)>5) {
      pivot.set(p.x,targetY,p.z)
    } else {
      pivot.x=damp(pivot.x,p.x,24,dt)
      pivot.y=damp(pivot.y,targetY,13+flight*10,dt)
      pivot.z=damp(pivot.z,p.z,24,dt)
    }
    pivot.y=Math.max(pivot.y, this.physics.terrain(pivot.x,pivot.z)+.3)
    const flightSpeed = clamp(speed/37)*flight
    const want=Math.max(1.7,input.zoom+flight*1.1+flightSpeed*1.55-aim*1.05+this.arenaBlend*1.84+this.spectacle*2.73)
    ray.set(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch))
    let limit=want
    for(let d=.16;d<want+.18;d+=.18) {
      if(this.physics.solid(pivot.x+ray.x*d,pivot.y+ray.y*d,pivot.z+ray.z*d,.18,true)) {
        limit=clamp(d-.2,.18,want)
        break
      }
    }
    this.length=this.initialized?Math.min(limit,damp(this.length,limit,8,dt)):limit
    camera.position.copy(pivot).addScaledVector(ray,this.length)
    camera.position.y=Math.max(camera.position.y,WATER_Y+.28,this.physics.terrain(camera.position.x,camera.position.z)+.23)
    this.force*=Math.exp(-dt*15)
    camera.position.x+=this.force*Math.sin(this.t*158)
    camera.position.y+=this.force*Math.cos(this.t*117)
    camera.position.y=Math.max(camera.position.y,WATER_Y+.24,this.physics.terrain(camera.position.x,camera.position.z)+.18)
    camera.lookAt(pivot)
    const fov=56+flightSpeed*15+clamp((speed-5)/5)*2-aim*6+this.arenaBlend*4+this.spectacle*5.5
    camera.fov=this.initialized?damp(camera.fov,fov,6,dt):fov
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    this.initialized=true
  }
}
