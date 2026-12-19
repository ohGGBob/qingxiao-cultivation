import { start } from './browser.mjs'
const {page,done,shot}=await start(1000,1000)
const poses={
  head:[Math.PI,1.711,.417,0],quarter:[Math.PI-.66,1.712,.422,.01],
  profile:[Math.PI*.5,1.684,.51,0],torso:[Math.PI,1.348,1.33,0],
  front:[Math.PI,.955,2.37,.03],rear:[0,.955,2.37,.03],
  side:[Math.PI*.52,.955,2.37,.03],hand:[Math.PI*.54,.836,.543,-.084,.237],
  back:[.35,1.44,1.17,.13],feet:[Math.PI-.39,.291,.86,.24],hilt:[-1.33,1.01,1.08,.03]
}
try{
  const status=await page.evaluate(async role=>{
    const g=window.__game
    g.testView?.()
    g.input.setActive(false)
    g.render.autoScale=false
    g.world.day.rate=0;g.world.day.hour=10.1
    document.querySelector('#ui').style.display='none'
    if(role&&role!=='swordsman'){
      const {CharacterModel}=await import('/src/characters/CharacterModel.ts')
      g.model.root.visible=false
      const m=new CharacterModel(role)
      g.render.scene.add(m.root);m.root.position.copy(g.position)
      window.testActor=m
    } else window.testActor=g.model
    const a=window.testActor
    a.face.blink(0);a.face.blink=()=>{}
    window.view=[Math.PI,1.711,.51,.1,0]
    g.camera.follow=()=>{
      const [angle,y,r,pitch,x=0]=window.view
      const camera=g.render.camera,p=g.position
      camera.fov=48;camera.updateProjectionMatrix()
      camera.position.set(p.x+x+Math.sin(angle)*r,p.y+y+Math.sin(pitch)*r,p.z+Math.cos(angle)*r)
      camera.lookAt(p.x+x,p.y+y,p.z)
      camera.updateMatrixWorld()
    }
    return {bones:a.rig.bones.length,meshes:a.meshes.map(m=>[m.name,m.geometry.attributes.position.count,m.geometry.index.count/3])}
  },process.env.ROLE||'swordsman')
  console.log(status)
  const args=process.argv.slice(2)
  for(const name of args.length?args:Object.keys(poses)){
    await page.evaluate(arr=>{window.view=arr;return new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))},poses[name]||name.split(',').map(Number))
    await shot((process.env.ROLE||'hero')+'-'+name)
  }
}finally{await done()}
