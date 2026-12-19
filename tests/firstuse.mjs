import {start} from './browser.mjs'
import {writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
const {page,done}=await start(1280,720)
try{
  const stats=await page.evaluate(async()=>{
    const g=window.__game,gl=g.render.gl,history=[]
    const frame=()=>new Promise(resolve=>requestAnimationFrame(()=>resolve()))
    const trial=async(label,fn)=>{
      const start=performance.now()
      const previous=gl.info.programs.length
      fn()
      const setup=performance.now()-start
      const times=[]
      let prev=performance.now()
      for(let i=0;i<21;i++){
        await frame()
        const now=performance.now()
        times.push(now-prev)
        prev=now
      }
      history.push({label,setup:+setup.toFixed(1),worst:+Math.max(...times).toFixed(2),framesOver50:times.filter(x=>x>50).length,programs:gl.info.programs.length-previous,call:gl.info.render.calls,tri:gl.info.render.triangles})
    }
    for(let i=0;i<15;i++)await frame()
    await trial('idle',()=>{})
    await trial('medium',()=>g.render.setQuality('medium'))
    await trial('low',()=>g.render.setQuality('low'))
    await trial('high',()=>g.render.setQuality('high'))
    await trial('slash',()=>g.effects.attacks.slash('cut1',g.position,0,0))
    await trial('drift',()=>g.body.flight.toggle())
    await trial('cast',()=>{g.combat.array.cast(0);g.combat.projectiles.sword(0,false,1)})
    await trial('enter valley',()=>{g.body.place(-130,10);g.camera.reset()})
    await trial('boss',()=>{g.body.place(87,-177);g.camera.reset()})
    await trial('switch low again',()=>g.render.setQuality('low'))
    await trial('switch high again',()=>g.render.setQuality('high'))
    return history
  })
  console.table(stats)
  writeFileSync(resolve('.qa',(process.env.LABEL||'first-use')+'.json'),JSON.stringify(stats,null,2))
}finally{await done()}
