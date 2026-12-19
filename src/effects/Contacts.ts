import * as T from 'three'
import { Physics } from '../core/Physics'
import { CharacterController } from '../characters/CharacterController'
import { EnemyManager } from '../enemies/EnemyManager'
import { Interaction } from '../quests/Interaction'
import { WATER_Y } from '../data/places'
import { clamp, smooth } from '../utils/math'

/** Short-range grounding shadows remain readable on covered paths and at night.
 * The transparent discs follow the slope. They shrink as an actor leaves it. */
export class Contacts {
  readonly mesh:T.InstancedMesh
  private dummy=new T.Object3D()
  private normal=new T.Vector3()
  private up=new T.Vector3(0,1,0)
  private yaw=new T.Quaternion()
  private added=0
  private ground(x:number,z:number,ceiling:number) {
    return Math.max(WATER_Y,this.physics.ground(x,z,ceiling))
  }
  constructor(private physics:Physics) {
    const size=64,data=new Uint8Array(size*size*4)
    for(let j=0;j<size;j++)for(let i=0;i<size;i++){
      const r=((i+.5)/size*2-1)**2+((j+.5)/size*2-1)**2,k=(j*size+i)*4
      data[k]=data[k+1]=data[k+2]=255
      data[k+3]=255*Math.exp(-r*4.65)*(1-smooth(.58,1,r))
    }
    const tex=new T.DataTexture(data,size,size,T.RGBAFormat)
    tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true
    const mat=new T.MeshBasicMaterial({map:tex,transparent:true,color:0x0c2736,opacity:.449,depthWrite:false,
      polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2})
    const plane=new T.PlaneGeometry(2,2)
    plane.rotateX(-Math.PI*.5)
    this.mesh=new T.InstancedMesh(plane,mat,48)
    this.mesh.name='足下柔影'
    this.mesh.renderOrder=-1;this.mesh.frustumCulled=false
    this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    this.mesh.count=0
  }
  private contact(p:T.Vector3,width:number,depth:number,yaw:number,lift=0) {
    if(this.added>=this.mesh.instanceMatrix.count)return
    const {physics,dummy:o}=this
    const ceiling=p.y+.39
    const h=Math.max(WATER_Y,physics.ground(p.x,p.z,ceiling))
    const gap=p.y+lift-h
    if(gap>3.9||gap<-.51)return
    const depthScale=1-smooth(.09,3.9,gap)
    const k=.18
    this.normal.set(clamp(this.ground(p.x-k,p.z,ceiling)-this.ground(p.x+k,p.z,ceiling),-.41,.41),2*k,clamp(this.ground(p.x,p.z-k,ceiling)-this.ground(p.x,p.z+k,ceiling),-.41,.41)).normalize()
    this.yaw.setFromAxisAngle(this.up,-yaw)
    o.quaternion.setFromUnitVectors(this.up,this.normal).multiply(this.yaw)
    o.position.set(p.x,h+(h<=WATER_Y?.046:.038),p.z)
    o.scale.set(width*depthScale,1,depth*depthScale)
    o.updateMatrix()
    this.mesh.setMatrixAt(this.added++,o.matrix)
  }
  update(c:CharacterController,people:Interaction,enemies:EnemyManager,hero=true){
    this.added=0
    const p=c.position
    if(hero)this.contact(p,.64,.43,c.yaw)
    if(people.group.visible)for(const item of people.all){
      if(item.position.distanceToSquared(p)>37*37||!item.root.visible)continue
      if(item.kind==='npc')this.contact(item.position,.601,.492,-item.root.rotation.y)
      if(item.kind==='chest')this.contact(item.position,1.19,.79,-item.root.rotation.y)
    }
    if(enemies.group.visible)for(const e of enemies.list){
      if(!e.active||!e.alive||p.distanceToSquared(e.pos)>34*34)continue
      const r=e.spec.radius
      this.contact(e.pos,r*(e.boss?1.91:1.47),r*(e.kind==='wolf'?2.39:1.29),e.yaw,e.airborne)
    }
    this.mesh.count=this.added
    this.mesh.instanceMatrix.needsUpdate=true
    this.mesh.visible=this.added>0
  }
}
