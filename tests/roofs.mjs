import {nodeStage} from './node-stage.mjs'
import {Raycaster,Vector3} from 'three'
import assert from 'node:assert/strict'
const {g,click,finish}=await nodeStage()
try{
  click('begin')
  // Compare physical floor queries directly with rendered triangles,
  // excluding non-walkable finials, bells and narrow ridge ornaments.
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0))
  const set=[
    [0,0,96,4.92,2.84],[1,0,153,7.31,5.37],
    [2,-29,111,4.32,3.94],[3,29,110,5.55,4.25],[4,-29,142,5.31,4.19],[5,29,135,5.21,4.44],
    [6,60.16,121,3.78,3.63],[7,83,-71.6,3.61,3.47]
  ]
  let worst=0,maxMean=0,samples=0
  for(const [id,x,z,rx,rz] of set){
    const m=g.world.halls.list[id].near
    m.updateMatrixWorld(true)
    let max=0,mean=0,num=0,place=''
    for(const i of [-.91,-.52,-.077,.32,.67,.94])for(const j of [.16,.34,.71,.93]){
      const p=new Vector3(i*rx,0,j*rz).applyQuaternion(m.quaternion)
      ray.ray.origin.set(p.x+x,260,p.z+z)
      const result=ray.intersectObject(m,true)[0]
      assert.ok(result,m.name)
      const rendered=result.point.y,physical=g.physics.ground(x+p.x,z+p.z)
      const diff=Math.abs(physical-rendered)
      num++;samples++;mean+=diff
      if(diff>max){max=diff;place=[i,j,rendered,physical].map(n=>+n.toFixed(3)).join(',')}
    }
    worst=Math.max(max,worst);maxMean=Math.max(mean/num,maxMean)
    console.log(m.name,'average',+(mean/num).toFixed(3),'max',+max.toFixed(3),place)
  }
  console.log('roof samples',samples)
  assert.ok(maxMean<.025 && worst<.11,'roof profile outside tolerance')
}finally{await finish()}
