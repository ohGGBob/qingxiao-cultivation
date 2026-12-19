import {start} from './browser.mjs'
const {page,shot,done}=await start(980,750)
try {
  await page.evaluate(()=>{
    const g=window.__game
    g.testView?.()
    g.input.setActive(false);g.render.autoScale=false;g.render.scale=1;g.render.resize()
    g.model.root.visible=false;g.world.day.hour=11;g.world.day.rate=0
    document.getElementById('ui').style.display='none'
    g.camera.follow=()=>{
      const {x,y,z,r,angle}=window.view||{x:0,y:30,z:121,r:5,angle:0}
      const c=g.render.camera
      c.fov=43;c.position.set(x+Math.sin(angle)*r,y+.21*r,z+Math.cos(angle)*r)
      c.lookAt(x,y,z);c.updateProjectionMatrix();c.updateMatrixWorld()
    }
  })
  for(const name of ['wolf','brute','spirit','boss','rage','slam','death']){
    const data=await page.evaluate(name=>{
      const g=window.__game
      const kind=['rage','slam','death'].includes(name)?'boss':name
      const e=g.enemies.list.find(a=>a.kind===kind)
      for(const other of g.enemies.list)other.active=false
      g.body.place(87,-178)
      e.pos.set(87,14.09,-187);e.active=true;e.yaw=0
      if(name==='rage')e.rage=true
      if(name==='slam'){e.startAttack('smash',g.position);e.progress=.72}
      if(name==='death'){e.change('death');e.hp=0;e.timer=.77}
      window.view={x:e.pos.x,y:e.pos.y+e.spec.height*(kind==='wolf'?.66:.49),z:e.pos.z,r:e.spec.height*(kind==='wolf'?3.19:1.98),angle:Math.PI+.54}
      return {home:e.home.toArray(),embedded:g.physics.solid(e.home.x,e.home.y+.6,e.home.z,.36)}
    },name)
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
    console.log(name,data)
    await shot(name)
  }
  console.log(await page.evaluate(()=>window.__game.enemies.list.filter(e=>window.__game.physics.solid(e.home.x,e.home.y+.94,e.home.z,e.spec.radius*.55)).map(e=>[e.id,e.kind,e.home.toArray()])))
}finally{await done()}
