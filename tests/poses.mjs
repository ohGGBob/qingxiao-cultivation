import {start} from './browser.mjs'
const {page,shot,done}=await start(880,800)
try {
  await page.evaluate(()=>{
    const g=window.__game
    g.testView?.()
    document.getElementById('ui').style.display='none'
    g.input.setActive(false)
    g.body.place(0,121)
    g.world.day.hour=9.48;g.world.day.rate=0
    g.render.autoScale=false;g.render.scale=1;g.render.resize()
    const ani=g.animation
    window.poseTick=ani.update.bind(ani)
    ani.update=()=>{}
    g.camera.follow=()=>{
      const p=g.position,c=g.render.camera
      const a=window.rot??1.32,d=window.zoom??3.08
      c.fov=49;c.updateProjectionMatrix()
      c.position.set(p.x+Math.sin(a)*d,p.y+1.31,p.z+Math.cos(a)*d)
      c.lookAt(p.x,p.y+.96,p.z)
      c.updateMatrixWorld()
    }
  })
  const names=process.argv.slice(2)
  const reports=[]
  for(const name of names) {
    const [pose,q,angle,d]=name.split('@')
    const data=await page.evaluate(({pose,q,a,d})=>{
      window.rot=a;window.zoom=d
      const g=window.__game,c=g.body,ani=g.animation
      ani.reset()
      c.place(0,121)
      let action
      switch(pose) {
        case 'idle':break
        case 'walk':c.speed=2.03;break
        case 'run':c.speed=5.19;break
        case 'sprint':c.speed=9.84;c.sprint=true;break
        case 'land':c.land=.28;break
        case 'dodge':c.dodge=.39*(1-q);break
        case 'jump':case 'fall':c.grounded=false;c.velocity.y=pose==='jump'?5:-5;break
        case 'fly':case 'glide':case 'dive':
          c.flight.mode='glide';c.flight.phase=1;c.flight.blend=1
          c.speed=pose==='glide'?12:38;c.flight.thrust=c.speed/38;c.flight.pitch=pose==='dive'?-.45:0
          c.position.y+=6;break
        default:action={pose,progress:q,drawn:pose!=='death'&&pose!=='hurt'&&pose!=='meditate'}
      }
      for(let i=0;i<34;i++){ani.stride=q;window.poseTick(1/60,1,c,action)}
      g.model.root.updateMatrixWorld(true)
      g.model.rig.skeleton.update()
      const v=c.position.clone()
      const foot=g.model.rig.limbs.map(l=>+l.foot.getWorldPosition(v).sub(c.position).y.toFixed(3))
      const tip=g.model.tip.getWorldPosition(v).sub(c.position).toArray().map(x=>+x.toFixed(2))
      return {foot,tip}
    },{pose,q:Number(q||.5),a:Number(angle||1.32),d:Number(d||3.08)})
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
    await shot(name)
    reports.push({name,...data})
  }
  console.table(reports)
}finally{await done()}
