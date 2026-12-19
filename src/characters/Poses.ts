import * as T from 'three'
import { CharacterModel } from './CharacterModel'
import { clamp, lerp, smooth } from '../utils/math'
import { Joint, Rig } from './Rig'

export type Pose='free'|'cut1'|'cut2'|'cut3'|'heavy'|'charge'|'wave'|'array'|'hurt'|'death'|'meditate'|'breakthrough'
export interface PoseState { pose:Pose,progress:number,drawn:boolean }

// Time, sword hand position in character space, edge heading/elevation, rib cage twist, knee flexion.
type Guard=[number,number,number,number,number,number,number,number]
const guard:Guard=[0,.41,1.014,-.255,1.035,-.35,-.17,.048]
const cuts:Partial<Record<Pose,Guard[]>>={
  cut1:[guard,[.17,.56,1.38,-.163,1.92,.56,-.69,.104],
    [.348,.501,1.36,-.5,.87,.29,-.27,.137],[.473,.149,1.256,-.68,-.054,-.056,.157,.159],
    [.675,-.283,1.047,-.399,-1.443,-.186,.72,.166],[.845,-.268,1.053,-.337,-1.669,-.223,.614,.124],
    [1,.12,1.07,-.416,-.66,-.108,.202,.078]],
  cut2:[[0,.12,1.07,-.416,-.66,-.108,.202,.078],[.215,-.266,1.116,-.286,-1.93,-.566,.752,.18],
    [.336,-.174,1.09,-.582,-.879,-.243,.362,.169],[.452,.16,1.227,-.678,.126,.227,-.138,.143],
    [.644,.56,1.528,-.269,1.5,.416,-.64,.08],[.85,.527,1.606,-.143,1.96,.6,-.742,.054],
    [1,.442,1.43,-.173,1.46,.48,-.427,.073]],
  cut3:[[0,.442,1.43,-.173,1.46,.48,-.427,.073],[.163,.281,1.811,.027,1.09,1.98,-.628,.088],
    [.307,.127,1.872,-.173,.26,1.568,-.325,.028],[.459,.061,1.444,-.596,-.03,.286,.119,.137],
    [.536,.008,1.045,-.642,-.049,-.397,.28,.209],[.67,-.076,.811,-.486,-.284,-.622,.39,.265],
    [.856,.152,.908,-.295,.91,-.455,.052,.154],[1,.406,1.013,-.277,1.026,-.34,-.17,.048]],
  charge:[guard,[.38,.47,1.15,.164,1.87,.063,-.839,.173],
    [1,.392,1.27,.254,2.36,.15,-.95,.214]],
  heavy:[[0,.412,1.27,.229,2.21,.153,-.91,.19],[.192,.62,1.321,-.121,1.652,.291,-.69,.226],
    [.343,.316,1.226,-.587,.57,.09,-.169,.187],[.425,.019,1.135,-.701,-.127,-.019,.34,.186],
    [.593,-.372,1.11,-.353,-1.66,-.242,.89,.199],[.76,-.271,1.13,.092,-2.26,-.193,1.02,.141],
    [1,.413,1.031,-.285,.984,-.32,-.17,.056]],
  wave:[guard,[.225,.368,1.72,-.003,.34,1.59,-.77,.096],
    [.347,.239,1.57,-.461,.17,.85,-.36,.112],[.458,.04,1.257,-.712,.009,.021,.247,.182],
    [.632,-.134,.971,-.599,-.576,-.317,.513,.214],[1,.414,1.029,-.27,.993,-.32,-.166,.067]],
  array:[guard,[.19,.354,1.523,-.43,.64,1.04,-.313,.153],
    [.414,.142,1.927,-.144,.07,1.466,-.247,.005],[.676,.216,1.937,-.168,.071,1.54,-.176,.005],
    [.792,.138,1.524,-.467,.155,.393,-.152,.156],[.905,.084,1.194,-.667,.041,-.12,.317,.162],
    [1,.307,1.063,-.321,.649,-.21,.03,.062]]
}

const shoulder=new T.Vector3(),hand=new T.Vector3(),toHand=new T.Vector3(),pole=new T.Vector3(),elbow=new T.Vector3()
const dir=new T.Vector3(),local=new T.Vector3(),fore=new T.Vector3(),right=new T.Vector3(),up=new T.Vector3(),back=new T.Vector3()
const basis=new T.Matrix4(),q=new T.Quaternion(),inverse=new T.Quaternion(),rootRotation=new T.Quaternion()

function direct(bone:Joint,child:Joint,target:T.Vector3) {
  bone.parent!.getWorldQuaternion(inverse).invert()
  dir.copy(target).applyQuaternion(inverse).normalize()
  local.copy(child.position).normalize()
  bone.quaternion.setFromUnitVectors(local,dir)
  bone.updateWorldMatrix(false,false)
}
const hold=new T.Quaternion()
const centerGrip=new T.Vector3()
const restingTilt=new T.Euler(-.402,-.121,.19,'YXZ')
/** With the sword stowed, rest the open left hand on the wrapped grip.
 * The sheath follows pelvis sway, so solve after its local pose is set. */
export function restOnHilt(a:CharacterModel) {
  const l=a.rig.left
  a.sheath.updateWorldMatrix(true,false)
  a.root.getWorldQuaternion(rootRotation)
  hold.setFromEuler(restingTilt).premultiply(rootRotation)
  centerGrip.set(0,-.072,0).applyMatrix4(a.sheath.matrixWorld)
  hand.set(.034,-.092,-.007).applyQuaternion(hold).negate().add(centerGrip)
  l.upper.getWorldPosition(shoulder)
  toHand.subVectors(hand,shoulder)
  const d=clamp(toHand.length(),.15,.552)
  toHand.normalize()
  pole.set(-.59,-.79,.85).applyQuaternion(rootRotation)
  pole.addScaledVector(toHand,-toHand.dot(pole)).normalize()
  const A=.302,B=.26,t=(A*A+d*d-B*B)/(2*d)
  elbow.copy(shoulder).addScaledVector(toHand,t).addScaledVector(pole,Math.sqrt(Math.max(.001,A*A-t*t)))
  direct(l.upper,l.forearm,fore.subVectors(elbow,shoulder))
  direct(l.forearm,l.hand,fore.subVectors(hand,elbow))
  l.forearm.getWorldQuaternion(inverse).invert()
  l.hand.quaternion.copy(inverse).multiply(hold)
  for(let i=0;i<l.digits.length;i++){
    const finger=l.digits[i]
    finger[0].rotation.z=i===0?.461:.824
    finger[1].rotation.z=i===0?.35:1.012
    finger[2].rotation.z=.63
  }
}
/** Solve elbow from blade grip with an outward pole. Only the wrist orients the sword. */
function swordArm(a:CharacterModel,x:number,y:number,z:number,yaw:number,pitch:number) {
  const r=a.rig,l=r.right
  l.upper.updateWorldMatrix(true,false)
  l.upper.getWorldPosition(shoulder)
  a.root.getWorldQuaternion(rootRotation)
  hand.set(x,y,z).applyMatrix4(a.root.matrixWorld)
  toHand.subVectors(hand,shoulder)
  const reach=clamp(toHand.length(),.119,.557)
  toHand.normalize()
  hand.copy(shoulder).addScaledVector(toHand,reach)
  pole.set(.92,-.83,.561).applyQuaternion(rootRotation)
  pole.addScaledVector(toHand,-toHand.dot(pole)).normalize()
  const u=.302,v=.26
  const along=(u*u+reach*reach-v*v)/(2*reach)
  const out=Math.sqrt(Math.max(0,u*u-along*along))
  elbow.copy(shoulder).addScaledVector(toHand,along).addScaledVector(pole,out)
  direct(l.upper,l.forearm,fore.subVectors(elbow,shoulder))
  direct(l.forearm,l.hand,fore.subVectors(hand,elbow))
  back.set(-Math.sin(yaw)*Math.cos(pitch),-Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).applyQuaternion(rootRotation)
  up.copy(fore).normalize().multiplyScalar(-.44)
  up.add(dir.set(.12,.81,.13).applyQuaternion(rootRotation))
  right.crossVectors(up,back)
  if(right.lengthSq()<.001)right.set(1,0,0).applyQuaternion(rootRotation)
  right.normalize();up.crossVectors(back,right).normalize()
  q.setFromRotationMatrix(basis.makeBasis(right,up,back))
  l.forearm.getWorldQuaternion(inverse).invert()
  l.hand.quaternion.copy(inverse).multiply(q)
}
function brace(r:Rig,bend:number,wide:number,lead:number) {
  r.pelvis.position.y=.971-bend
  for(const l of r.limbs) {
    const s=l.side,forward=lead*s,down=.864-bend
    const knee=2*Math.acos(clamp(Math.hypot(forward,down)/.866))
    l.thigh.rotation.x=Math.atan2(forward,down)+knee*.51-.041
    l.shin.rotation.x=-knee+.11
    l.foot.rotation.x=-l.thigh.rotation.x-l.shin.rotation.x
    l.thigh.rotation.z=s*wide
    l.foot.rotation.z=-s*wide
    l.foot.rotation.y=-s*.247
  }
}
export function poseAction(actor:CharacterModel,state:PoseState) {
  const r=actor.rig,{pose,progress}=state,t=clamp(progress)
  if(pose==='death') {
    const kneel=smooth(0,.5,t),fall=smooth(.35,.97,t)
    const drop=.449*kneel
    r.pelvis.position.y=.971-drop
    r.pelvis.rotation.y=.2*fall
    r.waist.rotation.x=-.36*fall
    r.chest.rotation.x=-.16*kneel-.38*fall
    r.neck.rotation.x=-.264*fall
    r.head.rotation.x=-.317*kneel
    for(const l of r.limbs){
      const lead=l.side>0
      l.thigh.rotation.x=lerp(.045,lead?1.46:.183,kneel)
      l.thigh.rotation.z=l.side*.203*kneel
      l.shin.rotation.x=-kneel*(lead?1.61:1.81)
      l.foot.rotation.x=kneel*(lead?.15:-1.11)
      l.upper.rotation.x=.47*fall+.22*kneel
      l.upper.rotation.z=l.side*(.206+.156*fall)
      l.forearm.rotation.x=lead?.757:.183
    }
    return
  }
  if(pose==='hurt') {
    const f=Math.sin(t*Math.PI)**.6
    brace(r,.169*f,.119,.186)
    r.waist.rotation.x=.21*f
    r.chest.rotation.set(.34*f,.45*f,-.17*f)
    r.neck.rotation.x=-.31*f
    r.left.upper.rotation.z=-.57*f
    r.right.upper.rotation.z=.74*f
    return
  }
  if(pose==='meditate'||pose==='breakthrough') {
    const high=pose==='breakthrough'?Math.sin(t*Math.PI):0
    r.pelvis.position.y=.369+.48*high
    for(const l of r.limbs) {
      const s=l.side
      l.thigh.rotation.set(1.16,-s*.849,s*.064,'YXZ')
      l.shin.rotation.set(-1.879,s*1.392,s*.49,'YXZ')
      l.foot.rotation.set(-.22,0,s*.741)
      l.upper.rotation.set(.02,-s*.204,s*(.32+high*.64))
      l.forearm.rotation.set(1.23-high*.63,s*.09,-s*.55)
      l.hand.rotation.set(.64,.12,-s*.481)
    }
    // The thighs open apart and the shins fold back across centre, in character space.
    for(const l of r.limbs) {
      const s=l.side
      l.thigh.quaternion.setFromUnitVectors(local.copy(l.shin.position).normalize(),dir.set(s*.31,-.199,-.247).normalize())
      q.copy(l.thigh.quaternion).invert()
      l.shin.quaternion.setFromUnitVectors(local.copy(l.foot.position).normalize(),dir.set(-s*.396,s*.052-.027,-.124).normalize().applyQuaternion(q))
      l.foot.quaternion.copy(l.thigh.quaternion).multiply(l.shin.quaternion).invert()
      q.setFromAxisAngle(up.set(0,1,0),s*1.54)
      l.foot.quaternion.multiply(q)
    }
    r.head.rotation.x=-.13+high*.28
    return
  }
  if(!state.drawn)return
  const keys=cuts[pose]
  if(!keys) {
    r.right.upper.rotation.x=-.152;r.right.upper.rotation.z=.413
    r.right.forearm.rotation.x=.39
    r.right.hand.rotation.y=-1.03
    r.right.hand.rotation.x=-.724
    r.left.upper.rotation.z=-.262
    return
  }
  let i=0
  while(i<keys.length-2&&t>keys[i+1][0])i++
  const start=keys[i],end=keys[i+1]
  const f=clamp((t-start[0])/(end[0]-start[0]))
  const w=lerp(f,smooth(0,1,f),.41)
  const at=(j:number)=>lerp(start[j],end[j],w)
  const yaw=at(6),bend=at(7)
  brace(r,bend,.157,.213)
  r.pelvis.rotation.y=yaw*.29
  r.waist.rotation.y=yaw*.37
  r.chest.rotation.y=yaw*.46
  r.chest.rotation.x=-.093-bend*.57
  r.head.rotation.y=-.82*yaw
  r.neck.rotation.x=.075
  r.left.upper.rotation.set(-.57+.544*(1-yaw),-.27,-.41-.45*Math.abs(yaw))
  r.left.forearm.rotation.x=1.1-.61*yaw
  r.left.hand.rotation.z=.236
  if(pose==='array') {
    r.left.upper.rotation.set(1.153,-.72,-.52)
    r.left.forearm.rotation.x=1.037
  }
  if(pose==='charge') {
    r.left.upper.rotation.set(1.092,.09,-.35)
    r.left.forearm.rotation.x=.26
  }
  swordArm(actor,at(1),at(2),at(3),at(4),at(5))
}
