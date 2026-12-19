import {start} from './browser.mjs'
const {page,done}=await start(1280,720)
try{
  await page.evaluate(()=>{
    const g=window.__game
    g.body.place(87,-141.1);g.input.yaw=0
    g.camera.reset()
  })
  await page.waitForTimeout(1100)
  await page.keyboard.down('w')
  await page.keyboard.down('Shift')
  const r=await page.evaluate(async()=>{
    const g=window.__game,b=g.enemies.boss
    const start=performance.now(),log=[],all=[]
    let prev=start
    while(performance.now()-start<6900){
      await new Promise(res=>requestAnimationFrame(res))
      const t=performance.now(),dt=t-prev;prev=t
      if(dt>39 || !log.length||log.at(-1).state!==b.state){
        log.push({t:Math.round(t-start),dt:+dt.toFixed(2),z:+g.position.z.toFixed(1),state:b.state,move:b.move,
          timer:+b.timer.toFixed(3),objects:g.render.gl.info.render.calls,programs:g.render.gl.info.programs.length})
      }
      all.push(dt)
    }
    return {log,fps:all.length*1000/(prev-start),p99:all.sort((a,b)=>a-b)[Math.floor(.99*all.length)]}
  })
  await page.keyboard.up('Shift');await page.keyboard.up('w')
  console.table(r.log.slice(0,20));console.log('fps',r.fps.toFixed(2),'p99 frame time',r.p99.toFixed(2))
}finally{await done()}
