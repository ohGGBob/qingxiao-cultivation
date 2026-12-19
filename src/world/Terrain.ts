import * as T from 'three'
import { clamp, smooth } from '../utils/math'
import { noise } from './Noise'
import { HeightField, TILE, HALF, COUNT } from './HeightField'
import { Air, groundMaterial } from './Surface'
import { Quality } from '../core/Renderer'

const stride=TILE+1
const edges=Array.from({length:stride},(_,i)=>[i,TILE+i*stride,TILE*stride+TILE-i,(TILE-i)*stride])
function tileIndices() {
  const indices:number[]=[],lod:{start:number,count:number}[]=[]
  for(const step of [1,2,4,8]) {
    const start=indices.length
    for(let j=0;j<TILE;j+=step)for(let i=0;i<TILE;i+=step) {
      const a=i+j*stride,b=a+step,d=a+step*stride,c=d+step
      indices.push(a,d,c,a,c,b)
    }
    for(let j=0;j<4;j++) for(let i=0;i<TILE;i+=step) {
      const a=edges[i][j],b=edges[i+step][j],c=stride*stride+stride*j+i,d=c+step
      indices.push(a,b,c,c,b,d)
    }
    lod.push({start,count:indices.length-start})
  }
  return {index:new T.Uint16BufferAttribute(indices,1),lod}
}

const meadow=new T.Color(0x7baf56),moss=new T.Color(0x39805c),dry=new T.Color(0xd1b265),ridge=new T.Color(0x537c76)
export class Terrain {
  readonly group=new T.Group()
  readonly field=new HeightField()
  readonly height=this.field.height
  readonly surface: T.MeshStandardMaterial
  private readonly chunks:{x:number,z:number,mesh:T.Mesh,level:number}[]=[]
  private readonly indices=tileIndices()
  constructor(air:Air) {
    if(import.meta.env.DEV)performance.mark('qx:height')
    this.group.name='云岫山脉'
    this.surface=groundMaterial(air)
    for(let z=-HALF;z<HALF;z+=TILE) for(let x=-HALF;x<HALF;x+=TILE) {
      const mesh=new T.Mesh(this.tile(x,z),this.surface)
      mesh.receiveShadow=true
      mesh.matrixAutoUpdate=false
      this.group.add(mesh)
      this.chunks.push({x:x+32,z:z+32,mesh,level:-1})
    }
  }
  private tile(x0:number,z0:number) {
    const count=stride*(stride+4),p=new Float32Array(count*3),c=new Float32Array(count*3),n=new Float32Array(count*3),uv=new Float32Array(count*2)
    const field=this.field,f=field.data,tint=new T.Color()
    for(let j=0;j<stride;j++)for(let i=0;i<stride;i++) {
      const x=i+x0,z=j+z0,index=(x+HALF)+(z+HALF)*COUNT,k=i+j*stride,y=f[index]
      p[k*3]=x;p[k*3+1]=y;p[k*3+2]=z
      const dx=((f[index-1]??y)-(f[index+1]??y))*.5
      const dz=((f[index-COUNT]??y)-(f[index+COUNT]??y))*.5
      const sy=1/Math.sqrt(1+dx*dx+dz*dz)
      n[k*3]=dx*sy;n[k*3+1]=sy;n[k*3+2]=dz*sy
      uv[k*2]=field.road[index]/255
      uv[k*2+1]=smooth(.93,.50,sy)
      const patch=noise(x*.042-48,z*.042+8)
      tint.copy(meadow).lerp(moss,clamp(noise(x*.022,z*.022)*1.26+patch*.5-.29))
      tint.lerp(dry,smooth(.47,.95,noise(x*.024+82,z*.024+102))*.66)
      tint.lerp(ridge,smooth(50,108,y))
      tint.multiplyScalar(.84+patch*.27).toArray(c,k*3)
    }
    for(let j=0;j<4;j++) for(let i=0;i<=TILE;i++) {
      const k=stride*stride+stride*j+i,a=edges[i][j]
      for(let s=0;s<3;s++){
        p[k*3+s]=p[3*a+s]-(s===1?14:0)
        c[k*3+s]=c[3*a+s];n[k*3+s]=n[3*a+s]
      }
      uv[k*2]=uv[a*2];uv[k*2+1]=uv[a*2+1]
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.BufferAttribute(p,3))
    g.setAttribute('normal',new T.BufferAttribute(n,3))
    g.setAttribute('color',new T.BufferAttribute(c,3))
    g.setAttribute('uv',new T.BufferAttribute(uv,2))
    g.setIndex(this.indices.index)
    g.computeBoundingSphere()
    return g
  }
  update(p:T.Vector3,quality:Quality) {
    const scale=quality==='high'?1:quality==='medium'?.86:.73
    for (const tile of this.chunks) {
      const d=Math.hypot(tile.x-p.x,tile.z-p.z)
      tile.mesh.visible=d<630*scale
      const level=d<108*scale?0:d<188*scale?1:d<324*scale?2:3
      if (level===tile.level) continue
      const {start,count}=this.indices.lod[level]
      tile.mesh.geometry.setDrawRange(start,count)
      tile.level=level
    }
  }
}
