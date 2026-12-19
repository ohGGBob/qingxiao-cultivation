import { start } from './browser.mjs'
const {page,done}=await start(1280,720)
try{
  console.table(await page.evaluate(()=>{
    const marks=performance.getEntriesByType('mark').filter(m=>m.name.startsWith('qx:'))
    return marks.map((m,i)=>({name:m.name,ms:+m.startTime.toFixed(2),span:+(m.startTime-(marks[i-1]?.startTime??0)).toFixed(2)}))
  }))
  const data=await page.evaluate(()=>{
    const g=window.__game
    const stats={}
    for(const [k,o] of Object.entries({
      terrain:g.world.terrain.group,plants:g.world.cells.group,meadow:g.world.meadow.group,ruins:g.world.ruins.group,buildings:g.world.halls.group,plaza:g.world.courtyard.group,
      actor:g.model.root,npcs:g.interactions.group,life:g.world.wildlife.group,air:g.world.atmosphere.group
    })){
      const cam=g.render.camera
      const f=cam.projectionMatrix.clone().multiply(cam.matrixWorldInverse)
      let calls=0,tris=0,shadows=0,bytes=0
      const seen=new Set()
      o.traverseVisible(obj=>{
        const geo=obj.geometry
        if(!geo||obj.isPoints)return
        const n=Math.min(geo.drawRange.count,geo.index?.count??geo.getAttribute('position').count)/3*(obj.count??1)
        if(!seen.has(geo)){
          bytes+=Object.values(geo.attributes).reduce((n,a)=>n+a.array.byteLength,0)
          seen.add(geo)
        }
        calls++;tris+=n;if(obj.castShadow)shadows+=n
      })
      stats[k]={calls,tris:Math.round(tris),shadows:Math.round(shadows),bufferMiB:+(bytes/1048576).toFixed(2)}
    }
    return stats
  })
  console.table(data)
}finally{await done()}
