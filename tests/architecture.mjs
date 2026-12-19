import {nodeStage} from './node-stage.mjs'
import {studio,panel} from './cpu-raster.mjs'
import assert from 'node:assert/strict'
const {g,click,finish}=await nodeStage()
try{
  click('begin')
  const frames=[]
  for(const i of [1,2,3,4]){
    const {near}=g.world.halls.list[i]
    near.visible=true
    const grand=i===1
    const scroll=near.getObjectByName(near.name+' · 题画')
    assert.ok(scroll?.material.map.image)
    const angle=near.rotation.y
    const step=grand?0:1.18
    const y=grand?3.69:2.36
    frames.push(studio(near,{width:768,height:473,angle,elevation:.091,distance:grand?5.39:3.69,y,
      x:-Math.sin(angle)*step,back:-Math.cos(angle)*step,fov:63,ss:1.4}))
  }
  panel('inside',frames,2)
}finally{await finish()}
