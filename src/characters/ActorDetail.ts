import * as T from 'three'
import type { CharacterModel } from './CharacterModel'

/** Merge small triangles in bind pose. Original attribute buffers and weights
 *  remain shared. Silhouettes near a joint cannot merge across bones. */
function lowerDetail(source:T.BufferGeometry,scale:number) {
  const pos=source.getAttribute('position')
  const joints=source.getAttribute('skinIndex'),colors=source.getAttribute('color')
  const index=source.index!
  const remap=new Uint32Array(pos.count)
  const centers=new Map<number,number>()
  for(let i=0;i<pos.count;i++){
    const x=Math.round(pos.getX(i)*scale)+128,y=Math.round(pos.getY(i)*scale)+16,z=Math.round(pos.getZ(i)*scale)+128
    const joint=joints?joints.getX(i):0
    const tint=colors?(colors.getX(i)>.43?2:0)+(colors.getY(i)>.24?1:0):0
    const key=(((joint*4+tint)*256+x)*384+y)*256+z
    let entry=centers.get(key)
    if(entry===undefined){entry=i;centers.set(key,i)}
    remap[i]=entry
  }
  const faces:number[]=[]
  for(let i=0;i<index.count;i+=3) {
    const a=remap[index.getX(i)],b=remap[index.getX(i+1)],c=remap[index.getX(i+2)]
    if(a!==b&&a!==c&&b!==c)faces.push(a,b,c)
  }
  const g=new T.BufferGeometry()
  for(const key of Object.keys(source.attributes))g.setAttribute(key,source.getAttribute(key))
  g.setIndex(faces)
  g.boundingSphere=source.boundingSphere
  return g
}
export class ActorDetail {
  private lod=-1
  private shapes:{mesh:T.Mesh,original:T.BufferGeometry,reduced:T.BufferGeometry}[]=[]
  constructor(private model:CharacterModel) {
    for(const m of model.meshes) {
      const scale=m.name==='束发'?68:m.name==='肤色与手指'?72:48
      this.shapes.push({mesh:m,original:m.geometry,reduced:lowerDetail(m.geometry,scale)})
    }
    const face=model.rig.head.getObjectByName('眉目与面部')
    if(face instanceof T.Mesh)this.shapes.push({mesh:face,original:face.geometry,reduced:lowerDetail(face.geometry,99)})
  }
  set(distance:number) {
    const lod=distance<(this.lod===0?10.2:8.6)?0:distance<26?1:2
    if(this.lod===lod)return
    this.lod=lod
    for(const {mesh,original,reduced} of this.shapes) {
      mesh.geometry=lod===0?original:reduced
      mesh.castShadow=lod!==2&&mesh.name!=='金线与护具'&&mesh.name!=='冠饰与发带'
    }
    this.model.face.eyes.visible=lod<2
  }
  dispose(){
    for(const item of this.shapes){
      if(item.mesh.geometry===item.original)item.reduced.dispose()
      else item.original.dispose()
    }
  }
}
