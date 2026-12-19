import * as T from 'three'
import { Geo, Point } from '../utils/Geometry'
import { clamp, smooth } from '../utils/math'

export type Role='swordsman'|'elder'|'apothecary'|'instructor'
export const left=-1 as const,right=1 as const
export type Side=typeof left|typeof right
export const sides=[left,right] as const
export type Joint=T.Bone & {idInRig:number,bind:Point,offset:Point,base:T.Quaternion}
export type Limb={side:Side,clavicle:Joint,upper:Joint,forearm:Joint,hand:Joint,digits:Joint[][],
  thigh:Joint,shin:Joint,foot:Joint,toe:Joint,skirt:Joint[],mantle:Joint[],ribbon:Joint[]}

export class Rig {
  readonly root=new T.Group()
  readonly bones:Joint[]=[]
  readonly pelvis=this.joint('丹田',null,[0,.971,0])
  readonly waist=this.joint('腰',this.pelvis,[0,1.089,0])
  readonly chest=this.joint('胸',this.waist,[0,1.278,-.005])
  readonly neck=this.joint('颈',this.chest,[0,1.505,-.009])
  readonly head=this.joint('头',this.neck,[0,1.578,-.023])
  readonly pony=this.chain('束发',this.head,[[0,1.844,.076],[0,1.679,.178],[0,1.462,.233],[0,1.294,.248]])
  readonly sash=this.chain('垂绶',this.pelvis,[[-.146,1.008,-.106],[-.167,.811,-.159],[-.18,.624,-.179]])
  readonly apron=this.chain('蔽膝',this.pelvis,[[0,1.002,-.151],[0,.794,-.194],[0,.618,-.216]])
  readonly left=this.side(-1)
  readonly right=this.side(1)
  readonly limbs=[this.left,this.right] as const
  readonly skeleton:T.Skeleton
  private joint(name:string,parent:Joint|null,pos:Point):Joint {
    const bone=new T.Bone() as Joint
    bone.name=name
    bone.bind=pos
    bone.idInRig=this.bones.length
    this.bones.push(bone)
    if(parent) {
      parent.add(bone)
      bone.offset=[pos[0]-parent.bind[0],pos[1]-parent.bind[1],pos[2]-parent.bind[2]]
    } else {
      bone.offset=[...pos]
      this.root.add(bone)
    }
    bone.position.set(...bone.offset)
    bone.rotation.order='YXZ'
    bone.base=bone.quaternion.clone()
    return bone
  }
  private chain(name:string,parent:Joint,points:Point[]) {
    return points.map((p,i)=>parent=this.joint(name+i,parent,p))
  }
  private side(side:Side):Limb {
    const s=side,label=s>0?'右':'左',j=(name:string,parent:Joint,x:number,y:number,z:number)=>this.joint(label+name,parent,[s*x,y,z])
    const clavicle=j('锁骨',this.chest,.065,1.46,0)
    const upper=j('上臂',clavicle,.223,1.434,0)
    const forearm=j('肘',upper,.246,1.133,.004)
    const hand=j('手腕',forearm,.254,.874,-.018)
    const digits:Joint[][]=[]
    for(let k=0;k<5;k++){
      const z=-.056+k*.0182
      const y=.793+(k===4?.012:k===1?.005:0)
      const size=[.068,.079,.086,.081,.067][k]
      digits.push(k===0?this.chain(label+'拇指',hand,[[s*.244,.847,-.048],[s*.224,.823,-.068],[s*.212,.797,-.071]]):
        this.chain(label+['','食指','中指','无名指','小指'][k],hand,[[s*.251,y,z],[s*.25,y-size*.425,z],[s*.247,y-size*.736,z]]))
    }
    const thigh=j('髋',this.pelvis,.096,.959,.002)
    const shin=j('膝',thigh,.099,.518,-.018)
    const foot=j('踝',shin,.104,.095,.01)
    const toe=j('足尖',foot,.105,.045,-.117)
    const skirt=this.chain(label+'衣摆',this.pelvis,[[s*.112,1,0],[s*.131,.773,0],[s*.153,.54,.023]])
    const mantle=this.chain(label+'披风',this.chest,[[s*.102,1.473,.105],[s*.131,1.19,.164],[s*.157,.921,.194],[s*.188,.647,.239]])
    const ribbon=this.chain(label+'发带',this.head,[[s*.036,1.833,.071],[s*.101,1.643,.152],[s*.127,1.477,.212]])
    return {side,clavicle,upper,forearm,hand,digits,thigh,shin,foot,toe,skirt,mantle,ribbon}
  }
  constructor() {
    this.root.updateMatrixWorld(true)
    this.skeleton=new T.Skeleton(this.bones)
    this.skeleton.calculateInverses()
  }
  reset() {
    for(const b of this.bones) {
      b.position.set(...b.offset)
      b.rotation.set(0,0,0,'YXZ')
    }
  }
  dispose() { this.skeleton.dispose() }
}

/** Skin in bind-space. Every generated vertex is assigned before upload. */
export class Skin extends Geo {
  private joints:number[]=[]
  private weights:number[]=[]
  private start=0
  private vertex(a:Joint,b:Joint=a,w=0,c:Joint=a,w2=0) {
    this.joints.push(a.idInRig,b.idInRig,c.idInRig,0)
    this.weights.push(1-w-w2,w,w2,0)
    this.start++
  }
  fixed(bone:Joint) {
    while(this.start<this.n)this.vertex(bone)
    return this
  }
  blend(a:Joint,b:Joint,from:number,to:number,axis=1) {
    while(this.start<this.n)this.vertex(a,b,smooth(from,to,this.positions[this.start*3+axis]))
    return this
  }
  along(bones:Joint[],width=.09) {
    while(this.start<this.n) {
      const y=this.positions[this.start*3+1]
      let k=1
      while(k<bones.length-1 && y<bones[k].bind[1]-width)k++
      const joint=bones[k]
      this.vertex(bones[k-1],joint,smooth(joint.bind[1]+width,joint.bind[1]-width,y))
    }
    return this
  }
  tailor(fn:(x:number,y:number,z:number)=>[Joint,Joint,number,Joint?,number?]) {
    while(this.start<this.n){
      const i=this.start*3
      const [a,b,w,c,w2]=fn(this.positions[i],this.positions[i+1],this.positions[i+2])
      this.vertex(a,b,clamp(w),c,clamp(w2??0,0,1-clamp(w)))
    }
    return this
  }
  skin(rig:Rig,material:T.Material,name:string) {
    if(this.start!==this.n)throw new Error(name+' 有未绑定的顶点')
    const geo=this.build()
    geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(this.joints,4))
    geo.setAttribute('skinWeight',new T.Float32BufferAttribute(this.weights,4))
    const mesh=new T.SkinnedMesh(geo,material)
    mesh.name=name
    mesh.bind(rig.skeleton,new T.Matrix4())
    mesh.castShadow=true;mesh.receiveShadow=true
    mesh.boundingSphere=new T.Sphere(new T.Vector3(0,1,0),2.37)
    rig.root.add(mesh)
    return mesh
  }
}
