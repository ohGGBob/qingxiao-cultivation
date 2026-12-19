import {start} from './browser.mjs'
const {page,shot,done}=await start(1280,720)
try{
  await page.evaluate(()=>{
    const g=window.__game
    g.input.setActive(false);g.render.autoScale=false;g.render.scale=1;g.render.resize()
    g.interactions.group.visible=false;g.enemies.group.visible=false
    document.querySelector('#ui').style.display='none'
    g.world.day.rate=0
    g.camera.follow=()=>{
      if(!window.shot)return
      const [x,z,y,yaw,theta,dist,h,pitch,fov,offset,time]=window.shot
      const cam=g.render.camera,p=g.position
      cam.fov=fov;cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()
      const c=Math.cos(theta),s=Math.sin(theta)
      cam.position.set(p.x-dist*s-c*offset,p.y+h+Math.sin(pitch)*dist,p.z+dist*c-s*offset)
      cam.lookAt(p.x-c*offset,p.y+h,p.z-s*offset)
      cam.updateMatrixWorld()
    }
  })
  const views=[
    [0,115,29.105,3.89,0,3.05,1.24,-.055,40,.82,9.4],
    [0,119,29.11,3.67,-.13,3.63,1.23,.014,41,1.02,17.5],
    [0,126,29.11,.28,3.23,3.76,1.21,-.045,40,1.05,9.5],
    [3.22,89,29,.49,.18,3.62,1.19,-.018,44,1.09,8],
    [83,-57,97,.52,.38,4.7,1.31,.19,44,1.39,8],
    [-30,27,null,3.63,.26,3.41,1.26,-.047,40,.94,10.32],
    [0,103,29.105,4.08,.091,2.69,1.29,-.067,42,.79,9.45],
    [-3.67,121,29.11,3.88,.18,2.56,1.28,-.059,44,.76,8.66],
    [1.29,120,29.11,4.11,.072,2.36,1.29,-.045,44,.82,10.24],
    [0,121,29.11,3.84,.08,2.02,1.39,-.046,44,.637,9.14]
  ]
  for(let i=0;i<views.length;i++) {
    await page.evaluate(v=>{
      window.shot=v
      const [x,z,y,yaw,theta,d,h,pitch,fov,off,time]=v
      const g=window.__game
      g.body.place(x,z,y??undefined,yaw);g.world.day.hour=time;g.animation.reset()
      g.model.root.visible=true
    },views[i])
    await page.waitForTimeout(170)
    await shot('frame'+i)
  }
}finally{await done()}
