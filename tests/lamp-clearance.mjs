import {nodeStage} from './node-stage.mjs'
import {Vector3} from 'three'
import assert from 'node:assert/strict'

const {g,load,finish}=await nodeStage()
const {lamps,startPad,courseLength,lampRadius}=await load('data/lantern')
const {lampFrames}=await load('quests/LanternRun')
const p=new Vector3(),a=new Vector3(),b=new Vector3(),up=new Vector3(0,1,0)
let total=0,blocked=0
try {
  for(let i=0;i<lamps.length;i++){
    const end=lamps[i].position,start=lamps[i-1]?.position??startPad
    const dir=lampFrames[i].direction
    a.crossVectors(up,dir).normalize()
    b.crossVectors(dir,a).normalize()
    let min=Infinity,count=0
    const steps=Math.ceil(start.distanceTo(end)*4)
    for(let k=0;k<=steps;k++) {
      p.lerpVectors(start,end,k/steps)
      const h=g.physics.skyline(p.x,p.z)
      min=Math.min(min,p.y-h)
      if((i>0||k>9)&&g.physics.solid(p.x,p.y,p.z,1.2))count++
      total++
    }
    for(let j=0;j<96;j++) {
      const angle=Math.PI*j/48
      p.copy(end).addScaledVector(a,Math.cos(angle)*lampRadius).addScaledVector(b,Math.sin(angle)*lampRadius)
      if(g.physics.solid(p.x,p.y,p.z,.49))count++
      total++
    }
    console.log(i+1,'min',min.toFixed(1),'intersections',count)
    blocked+=count
  }
  console.log('Course',courseLength.toFixed(1),'m ·',total,'samples · blocked',blocked)
  assert.equal(blocked,0)
}finally{await finish()}
