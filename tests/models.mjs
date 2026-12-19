import {nodeStage} from './node-stage.mjs'
import {studio,panel} from './cpu-raster.mjs'
const {g,frame,click,finish}=await nodeStage()
try{
  click('begin')
  const actors=[g.model,...Object.values(g.interactions.people).map(o=>{o.detail.set(0);return o.model})]
  for(const a of actors){a.root.rotation.y=0;a.root.visible=true}
  const y0=[1.378,1.364,1.258,1.431]
  for(const id of ['elder','apothecary','instructor'])if(process.argv.includes(id)){
    const o=g.interactions.people[id],a=o.model
    o.ani.update(1/50,1)
    panel('fitting-'+id,[Math.PI,Math.PI*.5,Math.PI*1.5,0].map(angle=>studio(a.root,{width:398,height:680,y:.98,angle,distance:3.23,ss:1.31})))
    for(const bone of [a.rig.left.hand,a.rig.right.hand,a.carry].filter(Boolean))console.log(id,bone.name,bone.getWorldPosition(g.position.clone()).sub(a.root.position).toArray())
  }
  panel('costume',actors.map((a,i)=>studio(a.root,{width:420,height:630,y:y0[i],distance:1.81,elevation:.036,angle:Math.PI-.31,ss:1.5})))
  panel('outfit', [Math.PI,Math.PI-.62,Math.PI/2,0].map(angle=>studio(g.model.root,{angle,width:390,height:720,distance:2.86,ss:1.48})))
  if(process.argv.includes('face')){
    panel('face',actors.map((a,i)=>studio(a.root,{width:520,height:540,y:[1.71,1.744,1.59,1.79][i],distance:.55,elevation:.02,angle:Math.PI-.35})),2)
  }
}finally{await finish()}
