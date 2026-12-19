import * as T from 'three'
import { Quality } from '../core/Renderer'

export interface Model {
  name:string
  near:T.BufferGeometry
  far:T.BufferGeometry
  material:T.Material
  detail:number
  range:number
  size?:number
  shadows?:boolean
}
interface Bucket {
  kind:Model
  matrices:T.Matrix4[]
  colors:T.Color[]
  bounds:T.Box3
  mesh?:T.InstancedMesh
  enabled:boolean
}

/** Static forest cells keep GPU buffers for reuse. Only nearby cells cast shadows. */
export class WorldStreaming {
  readonly group=new T.Group()
  private cells = new Map<string,Bucket>()
  private models = new Set<Model>()
  private dummy = new T.Object3D()
  private last = new T.Vector3(9000,0,0)
  private lastQuality?:Quality
  add(kind:Model,x:number,y:number,z:number,scale:number,yaw:number,brightness=1,
    leanX=0,leanZ=0,height=1,depth=1,color?:T.Color) {
    const size=kind.size??88
    const id=kind.name+'_'+Math.floor(x/size)+'_'+Math.floor(z/size)
    let b=this.cells.get(id)
    if (!b) {
      b={kind,matrices:[],colors:[],bounds:new T.Box3(),enabled:false}
      this.cells.set(id,b)
      this.models.add(kind)
    }
    const o=this.dummy
    o.position.set(x,y,z)
    o.scale.set(scale,scale*height,scale*depth)
    o.rotation.set(leanX,yaw,leanZ,'YXZ')
    o.updateMatrix()
    b.bounds.expandByPoint(o.position)
    b.matrices.push(o.matrix.clone())
    b.colors.push((color??new T.Color(1,1,1)).clone().multiplyScalar(brightness))
  }
  finish() {
    for(const b of this.cells.values()) {
      const mesh=new T.InstancedMesh(b.kind.far,b.kind.material,b.matrices.length)
      for(let i=0;i<b.matrices.length;i++){
        mesh.setMatrixAt(i,b.matrices[i])
        mesh.setColorAt(i,b.colors[i])
      }
      mesh.name=b.kind.name+' × '+mesh.count
      mesh.computeBoundingSphere()
      if (mesh.boundingSphere) mesh.boundingSphere.radius+=3
      mesh.matrixAutoUpdate=false
      mesh.receiveShadow=true
      mesh.visible=false
      this.group.add(mesh)
      b.mesh=mesh
      b.matrices.length=0
      b.colors.length=0
    }
    this.group.name='山林分区'
  }
  update(p:T.Vector3,quality:Quality) {
    if(this.last.distanceToSquared(p)<9 && quality===this.lastQuality) return
    this.last.copy(p);this.lastQuality=quality
    const scale=quality==='high'?1:quality==='medium'?.81:.65
    for(const b of this.cells.values()) {
      const mesh=b.mesh!,k=b.kind,d=b.bounds.distanceToPoint(p)
      mesh.visible=d<k.range*scale
      if (!mesh.visible) continue
      mesh.geometry=d<k.detail*scale?k.near:k.far
      mesh.castShadow=k.shadows!==false && d<48
    }
  }
  dispose() {
    for(const m of this.models) {
      m.near.dispose()
      if(m.near!==m.far) m.far.dispose()
    }
  }
}
