import {start} from './browser.mjs'
const views={
  spawn:[0,121,0,.155], gate:[0,91,0,.1],back:[0,115,Math.PI,.04],
  overview:[-12,192,0,.52,140], trail:[-39,68,-1.48,.14],bamboo:[-113,22,-.8,.13],stream:[-132,1,-1.57,.05],
  shore:[-30,27,.38,.12],falls:[-176,6,-1.16,-.22],
  east:[185,15,.52,.04], ruins:[87,-147,0,.08],arena:[87,-174,.1,.16],
  sky:[83,-59,0,.08,97],high:[-79,-49,2.76,.33,166],
  moon:[0,107,0,.05,undefined,23],dusk:[30,81,.5,.25,undefined,17.9],
  dawn:[0,111,-.85,.01,undefined,6.1], side:[-18,123,-1.5,.03],
  vault:[148,-168,0,.12],cave:[-166,30,-1.57,.05]
}
const w=Number(process.env.WIDTH||1280),h=Number(process.env.HEIGHT||720)
const {page,read,shot,done}=await start(w,h,process.env.QUERY||'')
try {
  const names=process.argv.slice(2)
  const list=names.length?names:Object.keys(views)
  for(const name of list) {
    const [x,z,yaw,pitch,y,hour=9.4]=views[name]||name.split(',').map(Number)
    const v=await page.evaluate(({x,z,yaw,pitch,y,hour,quality})=>{
      const g=window.__game,p=g.position
      g.testView?.()
      g.input.setActive(false)
      g.render.autoScale=false
      if(g.render.scale!==1 || g.render.quality!==quality)g.render.setQuality(quality)
      const yy=g.physics.ground(x,z,g.world.terrain.height(x,z)+2)
      p.set(x,y??yy,z)
      g.input.yaw=yaw;g.input.pitch=pitch;g.camera.reset()
      g.world.day.hour=hour;g.world.day.rate=0
      g.camera.follow(p,0)
      g.world.update(0,p)
      return {ground:yy,y:p.y,cam:g.render.camera.position.toArray().map(x=>+x.toFixed(2))}
    },{x,z,yaw,pitch,y,hour,quality:process.env.QUALITY||'high'})
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))))
    const data=await read()
    console.log(name,JSON.stringify({...v,calls:data.draw.calls,triangles:data.draw.triangles,fps:data.fps}))
    await shot(name)
  }
} finally {await done()}
