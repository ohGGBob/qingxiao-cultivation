import {start} from './browser.mjs'
const {page,done}=await start(1200,675)
try {
  const stats=await page.evaluate(async()=>{
    const g=window.__game,report=[]
    const actors=g.enemies.group,ruins=g.world.ruins,world=g.world
    const frame=()=>new Promise(res=>requestAnimationFrame(res))
    const bench=async(label,fn)=>{
      const last=g.render.gl.info.programs.length
      fn()
      let prev=performance.now(),frames=[]
      for(let i=0;i<26;i++){
        await frame();const n=performance.now();frames.push(n-prev);prev=n
      }
      report.push({label,worst:+Math.max(...frames).toFixed(2),at:frames.indexOf(Math.max(...frames)),programs:g.render.gl.info.programs.length-last,calls:g.render.gl.info.render.calls})
    }
    await bench('initial',()=>{})
    const op=g.battleUI.update.bind(g.battleUI),hud=g.ui.hud.update.bind(g.ui.hud),apply=actors.visible
    g.battleUI.update=()=>{};g.ui.hud.update=()=>{}
    const waterUpdate=world.water.update.bind(world.water)
    const e=g.enemies.boss
    e.hp=0;e.change('death');e.timer=4
    actors.visible=false;ruins.group.visible=false
    await bench('entry valley',()=>{g.body.place(-128,14);g.camera.reset()})
    await bench('stage',()=>{g.body.place(87,-180);g.camera.reset()})
    await bench('ruins',()=>ruins.group.visible=true)
    await bench('boss skin',()=>{actors.visible=apply;e.reset()})
    await bench('combat overlay',()=>g.battleUI.update=op)
    await bench('hud',()=>g.ui.hud.update=hud)
    await bench('manual cast',()=>g.combat.array.cast(0,e))
    await bench('second',()=>g.body.place(87,-176))
    return report
  })
  console.table(stats)
}finally{await done()}
