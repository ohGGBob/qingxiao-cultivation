import * as T from 'three'
import { actorLight, toon } from '../characters/Palette'
import { Species } from '../data/enemies'
import { clamp, smooth } from '../utils/math'
import { Enemy } from './Enemy'
import { animateWolf, wolfModel } from './Wolf'
import { animateApe, apeModel } from './Ape'
import { animateSpirit, spiritModel } from './Spirit'

export class EnemyVisual {
  readonly root:T.Group
  readonly parts:Record<string,T.Object3D>={}
  readonly light=actorLight()
  private readonly material=toon(this.light)
  private readonly size:number
  constructor(kind:Species,prefabs:Map<Species,T.Group>) {
    let original=prefabs.get(kind)
    if(!original) {
      original=new T.Group()
      if(kind==='wolf')wolfModel(original,this.material)
      else if(kind==='spirit')spiritModel(original,this.material)
      else apeModel(original,this.material,kind==='boss')
      prefabs.set(kind,original)
    }
    this.root=original.clone()
    this.size=this.root.scale.x
    this.root.traverse(obj=>{
      if(obj instanceof T.Mesh) {
        obj.material=this.material
        this.parts[obj.name]=obj
      }
    })
    this.light.glow.value.setHex(kind==='spirit'?0xa576ff:kind==='wolf'?0x43e8fa:0xff7427)
    this.light.rim.value=kind==='spirit'?.466:.155
    this.root.visible=false
  }
  update(e:Enemy,t:number,daylight:number) {
    const hidden=!e.active || !e.alive&&e.timer>1.67
    const {root,parts:m}=this
    root.visible=!hidden
    if(hidden)return
    const k=e.progress
    const wind=e.state==='attack'?smooth(0,.57,k)*(1-smooth(.82,1.034,k)):0
    const strike=e.state==='attack'?smooth(.837,1.031,k)*(1-smooth(1.079,1.59,k)):0
    const dead=e.alive?0:smooth(0,.84,e.timer)
    const fade=e.alive?1:1-smooth(1.12,1.67,e.timer)
    this.light.daylight.value=daylight
    this.light.flash.value=clamp(e.flash/.119)
    if(e.boss){
      this.light.rim.value=(e.rage?.63:.158)+wind*.26
      this.material.emissive.setHex(e.rage?0x7d2008:0x000000)
      this.material.emissiveIntensity=e.rage?.66+.21*Math.sin(t*7):0
    }
    root.scale.setScalar(this.size*fade)
    root.position.copy(e.pos)
    root.position.y+=e.airborne
    root.rotation.set(0,-e.yaw,0,'YXZ')
    const time=t+e.id*6.413
    if(e.kind==='wolf')animateWolf(e,m,time,wind,strike)
    else if(e.kind==='spirit')animateSpirit(e,m,time,wind,strike)
    else animateApe(e,m,time,wind,strike)
    if(e.state==='hurt'){
      const q=Math.sin(clamp(e.timer/.28)*Math.PI)
      m.body.rotation.x+=q*.347
      m.head.rotation.x+=q*.271
    }
    if(e.flash>0)m.head.rotation.z=e.flash*1.44
    else m.head.rotation.z=0
    if(dead>0){
      m.body.rotation.z=dead*(e.kind==='wolf'?1.48:.77)
      m.body.rotation.x-=dead*.69
      m.body.position.y*=1-dead*.56
      if(e.boss){
        m.arm0.rotation.x=m.arm1.rotation.x=.82*dead
        m.jaw.rotation.x=-dead*.56
      }
    } else m.body.rotation.z=0
  }
}
