import {nodeStage} from './node-stage.mjs'
import {studio,panel} from './cpu-raster.mjs'
import {Vector3} from 'three'
import assert from 'node:assert/strict'
const {g,click,finish}=await nodeStage()
const pos=(a,off=[0,0,0])=>a.localToWorld(new Vector3(...off)).sub(g.position)
const b=g.body,a=g.model,ani=g.animation,r=a.rig
const profile=(name,phase=.5)=>{
  b.place(0,121);ani.reset()
  const pose={pose:'free',drawn:false,progress:phase}
  if(name==='fly'||name==='glide') {
    b.flight.mode='glide';b.flight.phase=1;b.flight.blend=1
    b.position.y+=10;b.grounded=false
    b.speed=name==='fly'?38:4;b.flight.thrust=b.speed/38
  }
  else if(name==='sprint'||name==='run'||name==='walk'){
    b.speed=name==='sprint'?9.84:name==='run'?5.19:2.04;b.sprint=name==='sprint'
  }
  else if(name==='dodge')b.dodge=(1-phase)*.39
  else if(name==='jump'||name==='fall'){b.grounded=false;b.velocity.y=name==='jump'?6:-6}
  else if(name==='landing')b.land=.28
  else if(name!=='idle') {
    pose.pose=name;pose.drawn=!['hurt','death','meditate','breakthrough'].includes(name)
  }
  for(let j=0;j<30;j++){ani.stride=phase;ani.update(1/60,.93,b,pose)}
  a.root.updateMatrixWorld(true)
  for(const bone of r.bones)assert.ok(bone.matrixWorld.elements.every(Number.isFinite))
  const digits=r.left.digits[2]
  const hand=pos(r.left.hand)
  const tip=pos(digits[2])
  const pommel=pos(a.sheath,[0,-.14,0])
  const grip=pos(a.handSocket)
  const segment=pos(r.right.digits[2][2]).distanceTo(grip)
  const feet=r.limbs.map(l=>pos(l.foot,[0,-.085,-.05]).y)
  return {name,phase,hand:hand.toArray().map(n=>+n.toFixed(3)),tip:tip.toArray().map(n=>+n.toFixed(3)),pommel:pommel.toArray().map(n=>+n.toFixed(3)),dist:+tip.distanceTo(pommel).toFixed(3),grip:+segment.toFixed(3),feet:feet.map(n=>+n.toFixed(3))}
}
try {
  click('begin')
  const poses=process.argv.slice(2)
  const shots=[],report=[]
  const checks=poses.length?poses:['idle','walk@.2','run@.25','sprint@.63','jump','fall','landing','dodge','cut1@.48','cut2@.42','cut3@.56','heavy@.41','wave@.44','array@.55','charge@1','hurt','death@1','fly','meditate','breakthrough']
  for(const spec of checks) {
    const [name,q,angle]=spec.split('@')
    const item=profile(name,Number(q??.5))
    report.push(item)
    if(!['death','meditate','breakthrough'].includes(name))assert.ok(Math.min(...item.feet)>-.125,name+' feet through ground')
    if(g.model.blade.visible)assert.ok(item.grip<.1,name+' lost grip')
    shots.push(studio(a.root,{width:323,height:381,y:.978,distance:name==='array'?6.41:4.02,elevation:.084,angle:angle?Number(angle):name==='idle'?Math.PI-.26:1.87,ss:1.16}))
  }
  console.table(report.map(({name,phase,grip,feet,dist})=>({name,phase,grip,feet,dist})))
  console.log(report[0])
  panel('pose-check',shots,Math.min(4,shots.length))
}finally{await finish()}
