import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {nodeStage} from './node-stage.mjs'
import {studio,panel} from './cpu-raster.mjs'

const {g,finish,load}=await nodeStage()
const w=g.world.wildlife,physics=g.physics
const {WATER_Y}=await load('data/places')
const sample=process.argv.includes('baseline')
const p=new Vector3(0,24,0)
const north=new Vector3(),v=new Vector3()
let knots=0,backwards=0,blocked=0,lowest=Infinity,steepest=0,alignment=1
const last=w.birds.map(()=>new Vector3())
try {
  const steps=820,dt=.075
  for(let k=0;k<=steps;k++){
    w.update(dt,p)
    for(let i=0;i<w.birds.length;i++){
      const bird=w.birds[i].root,pos=bird.position
      if(k){
        v.copy(pos).sub(last[i]).normalize()
        north.set(0,0,-1).applyQuaternion(bird.quaternion)
        const dot=north.dot(v)
        lowest=Math.min(lowest,pos.y-physics.ground(pos.x,pos.z))
        steepest=Math.max(steepest,Math.abs(v.y))
        alignment=Math.min(alignment,dot)
        if(dot<0)backwards++
        if(physics.solid(pos.x,pos.y,pos.z,1.7))blocked++
        knots++
      }
      last[i].copy(pos)
    }
  }
  const horizons=[]
  for(const sector of g.world.mountains.group.children){
    const ps=sector.geometry.attributes.position
    let interior=0,exposed=0
    for(let j=0;j<ps.count;j++){
      const vertex=v.fromBufferAttribute(ps,j)
      if(Math.max(Math.abs(vertex.x),Math.abs(vertex.z))>399)continue
      interior++
      if(vertex.y>physics.terrain(vertex.x,vertex.z))exposed++
    }
    horizons.push({interior,exposed})
  }
  console.log('Cranes',{knots,backwards,blocked,alignment:+alignment.toFixed(4),steepest:+steepest.toFixed(3),lowest:+lowest.toFixed(2)})
  const exposed=horizons.reduce((n,a)=>n+a.exposed,0)
  console.log('Non-traversable horizon vertices inside world',horizons.reduce((n,a)=>n+a.interior,0),'above terrain',exposed)
  let worst=0,wet=0,escaped=0
  for(const deer of w.deer) {
    p.copy(deer.base)
    p.z+=4
    w.update(0,p)
    const origin=deer.root.position.clone()
    for(let i=0;i<75;i++){
      w.update(.05,p)
      const {x,y,z}=deer.root.position
      worst=Math.max(worst,Math.abs(y-physics.terrain(x,z)))
      if(y<WATER_Y)wet++
    }
    if(origin.distanceTo(deer.root.position)>3)escaped++
    for(let k=0;k<240;k++){p.set(deer.base.x+27,deer.base.y,deer.base.z);w.update(.05,p)}
  }
  console.log('Deer',w.deer.length,'moved away',escaped,'wet samples',wet,'max terrain error',worst.toFixed(2))
  const shared=new Set(),resources=[]
  let triangles=0
  w.group.traverse(o=>{
    if(!o.isMesh)return
    shared.add(o.geometry)
    resources.push(o)
    triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3
  })
  console.log('Wildlife mesh nodes',resources.length,'unique geometries',shared.size,'all triangles',triangles)
  assert.ok(shared.size<=26&&triangles<95000)
  if(process.argv.includes('views')){
    const bird=w.birds[0].root,deer=w.deer[0].root
    bird.rotation.set(0,0,0);deer.rotation.set(0,0,0)
    bird.visible=true;deer.visible=true
    const pictures=[studio(bird,{width:520,height:360,y:0,distance:3.2,angle:2.22,elevation:.42}),
      studio(bird,{width:520,height:360,y:0,distance:3.2,angle:1.5,elevation:-.34}),
      studio(deer,{width:520,height:360,y:.816,distance:3.0,angle:2.21,elevation:.1}),
      studio(deer,{width:520,height:360,y:.816,distance:3.0,angle:1.53,elevation:0})]
    const animal=w.deer[0]
    p.copy(animal.root.position);p.z+=4
    for(let k=0;k<25;k++){
      w.update(.043,p)
      if(k!==5&&k!==20)continue
      deer.rotation.set(0,0,0)
      pictures.push(studio(deer,{width:520,height:360,y:1.11,distance:3.83,angle:k===5?2.18:1.64,elevation:.07}))
    }
    panel('wildlife',pictures,2)
  }
  if(!sample){
    assert.equal(backwards,0)
    assert.equal(blocked,0)
    assert.ok(horizons.every(h=>h.interior===0))
    assert.ok(steepest<.55&&alignment>.98&&lowest>4)
    assert.equal(exposed,0)
    assert.equal(wet,0)
    assert.ok(worst<.45&&escaped>=9)
  }
}finally{await finish()}
