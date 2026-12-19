import * as T from 'three'
import { actorLight, costumes, toon } from './Palette'
import { Rig, Role } from './Rig'
import { Face } from './Face'
import { hair } from './Hair'
import { jacket } from './Jacket'
import { robes } from './Robes'
import { sword } from './Sword'
import { accessories } from './Attire'
import { Insignia } from './Insignia'
import { Geo, paint, tint } from '../utils/Geometry'

export class CharacterModel {
  readonly rig=new Rig()
  readonly root=this.rig.root
  readonly light=actorLight()
  readonly face:Face
  readonly blade=sword()
  readonly sheathed=sword()
  readonly mount=sword(true)
  readonly sheath=new T.Group()
  readonly handSocket=new T.Group()
  readonly tip=new T.Object3D()
  readonly guard=new T.Object3D()
  readonly charm=new T.Group()
  readonly meshes:T.SkinnedMesh[]=[]
  readonly carry?:T.Object3D
  readonly insignia?:Insignia
  constructor(readonly role:Role='swordsman') {
    const {rig,light}=this,p=costumes[role]
    this.root.name=role
    const {skin,cloth,metal}=jacket(rig,role,p)
    robes(rig,role,p,cloth,metal)
    const locks=hair(rig,role,p)
    const metalMaterial=toon(light,'metal')
    this.meshes.push(
      skin.skin(rig,toon(light,'skin'),'肤色与手指'),
      cloth.skin(rig,toon(light,'cloth'),'鹤氅与衣裙'),
      metal.skin(rig,metalMaterial,'金线与护具'),
      locks.hair.skin(rig,toon(light,'hair'),'束发'),
      locks.ornament.skin(rig,metalMaterial,'冠饰与发带')
    )
    this.face=new Face(role,rig,light)
    if(role==='swordsman')this.insignia=new Insignia(rig)
    accessories(role,p,rig)
    this.carry=rig.root.getObjectByName('松鹤杖')??rig.root.getObjectByName('青瓷药瓶')
    this.sheath.position.set(-.207,.039,-.197)
    this.sheath.rotation.set(2.033,-.176,0,'YXZ')
    rig.pelvis.add(this.sheath)
    const scabbard=new Geo()
    scabbard.rings([[.174,.046,.022],[.228,.051,.023],[.278,.046,.022],[.969,.04,.021],[1.24,.032,.017],[1.291,.015,.014]],p.dark,12)
    for(const sign of [-1,1]){
      scabbard.quad([sign*.046,.211,0],[sign*.043,.216,.008],[sign*.026,1.24,.005],[sign*.032,1.23,-.001],p.gold)
      scabbard.triangle([0,.223,sign*.026],[.011,.311,sign*.026],[0,1.02,sign*.022],p.trim)
    }
    for(const y of [.174,.23,.58,1.166,1.235]){
      const r=(1.6-y)*.012+.036
      scabbard.rings([[y,r,.025],[y+.026,r,.025]],p.gold,12)
    }
    const cover=scabbard.mesh(metalMaterial)
    this.sheath.add(cover,this.sheathed)
    this.sheathed.scale.set(.879,.981,.9)
    this.sheath.visible=role==='swordsman'||role==='instructor'
    this.handSocket.position.set(-.034,-.084,-.008)
    this.handSocket.rotation.set(-Math.PI/2,0,0)
    rig.right.hand.add(this.handSocket)
    this.handSocket.add(this.blade)
    this.blade.add(this.guard,this.tip)
    this.guard.position.set(0,.179,0);this.tip.position.set(0,1.267,0)
    this.blade.visible=false
    this.mount.rotation.set(-Math.PI*.5,0,0)
    this.mount.position.set(0,-.066,.878)
    this.mount.scale.set(1.99,1.93,1.81)
    this.mount.visible=false
    this.root.add(this.mount)
    const charm=new Geo()
    charm.orb([0,0,0],.027,.046,.023,tint(p.gem,1.54),10,6)
    for(const s of [-1,1])charm.beam([s*.026,.033,0],[0,-.081,0],.0062,.002,p.gold)
    this.charm.add(charm.mesh(paint({metalness:.32})))
    this.charm.position.set(.181,.044,-.014)
    this.charm.visible=false
    rig.pelvis.add(this.charm)
    this.relax()
  }
  relax() {
    const {rig}=this
    rig.reset()
    for(const l of rig.limbs) {
      l.upper.rotation.z=l.side*.143
      l.forearm.rotation.x=.16
      l.hand.rotation.z=-l.side*.14
      l.thigh.rotation.z=l.side*.03
      l.foot.rotation.y=-l.side*.085
    }
    this.grip(.22)
  }
  grip(amount:number) {
    for(const l of this.rig.limbs){
      const s=l.side,hold=s>0?amount:.19
      for(let j=0;j<l.digits.length;j++) {
        const digit=l.digits[j]
        for(let k=0;k<digit.length;k++) {
          const close=j===0?.19+hold*.33:hold*(k===1?1.35:k===0?1.15:.91)+.039*j
          digit[k].rotation.z=-s*close
          digit[k].rotation.x=j===0?-.52*hold:(2-j)*.014
        }
      }
    }
  }
  equip(mode:'rest'|'draw'|'flight') {
    this.blade.visible=mode==='draw'
    this.mount.visible=mode==='flight'
    this.sheathed.visible=mode==='rest'
    this.sheath.visible=mode!=='flight' && (this.role==='swordsman'||this.role==='instructor')
  }
}
