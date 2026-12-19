import {createServer} from 'vite'
import {writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const rounds=Number(process.env.ROUNDS||8),seconds=Number(process.env.SECONDS||2.95)
// A no-HMR development server keeps the tested build stable across editing.
const vite=await createServer({configFile:false,server:{host:'127.0.0.1',port:5193,strictPort:true,hmr:false,watch:null},logLevel:'error'})
await vite.listen()
try{
  process.env.GAME_URL=vite.resolvedUrls.local[0]
  const {start,artifacts}=await import('./browser.mjs')
  const {page,done}=await start(1280,720)
  const log=[],baseline=Date.now()
  try{
    for(let j=0;j<rounds;j++){
      const report=await page.evaluate(async({j,seconds})=>{
        const game=window.__game,a=game.adventure,c=game.combat,b=game.body
        const sites=[[0,121],[-119,20],[-39,26],[83,-59,97],[87,-181],[148,-184,5.07],[202,4,64.07],[-132,1,7.1],[0,121]]
        let frames=0,renderTime=0,maxFrame=0,longFrames=0,largest=0,errors=[]
        const start=performance.now()
        for(let i=0;i<sites.length;i++){
          const [x,z,y]=sites[i]
          c.reset()
          b.place(x,z,y)
          game.input.yaw=i*.43
          game.input.pitch=i===5?.05:.116
          game.camera.reset()
          if(i===1)game.render.setQuality('medium')
          if(i===2)game.render.setQuality('low')
          if(i===3)game.render.setQuality('high')
          game.world.day.hour=[9,17.8,5.7,14,12,15,18.2,21,10][i]
          if(i===4){c.array.cast(0,game.enemies.boss);game.audio.cue('array')}
          if(i===7){b.flight.toggle();game.flightFx.clear()}
          const begin=performance.now()
          let prev=begin,cycle=0
          await new Promise(resolve=>{
            const frame=()=>{
              const now=performance.now(),dt=now-prev
              prev=now
              game.input.yaw+=dt*.00052
              if(now-begin>cycle*370){
                cycle++
                if(i===4 || i===6){
                  c.projectiles.pulse(game.enemies.boss,13,3)
                  game.effects.ground.ring(b.position,0xffd78e,3.3)
                  game.audio.cue('thud')
                } else if(i===1 || i===2)c.projectiles.ember(game.enemies.list[5])
                else c.projectiles.sword(game.input.yaw,cycle%2===0,.43)
                game.effects.particles.burst(b.position,0xffad72,38)
              }
              if(dt>50)longFrames++
              maxFrame=Math.max(maxFrame,dt);renderTime+=dt;frames++
              largest=Math.max(largest,game.render.gl.info.render.triangles)
              if(!Number.isFinite(b.position.x+b.position.y+b.position.z) || game.render.gl.getContext().isContextLost())errors.push(i)
              if(now-begin<seconds*1000)requestAnimationFrame(frame)
              else resolve()
            }
            requestAnimationFrame(frame)
          })
        }
        const info=game.render.gl.info
        return {round:j+1,frames,seconds:+((performance.now()-start)/1000).toFixed(1),fps:+(frames*1000/renderTime).toFixed(1),
          longFrames,maxFrame:+maxFrame.toFixed(1),largest,heap:Math.round((performance.memory?.usedJSHeapSize??0)/1048576),
          ...info.memory,shaders:info.programs.length,voices:game.audio.stats().voices,loops:game.audio.stats().loops,
          dom:document.getElementsByTagName('*').length,scene:game.render.scene.children.length,errors:errors.length}
      },{j,seconds})
      console.log(JSON.stringify(report))
      log.push(report)
      writeFileSync(resolve(artifacts,'soak.json'),JSON.stringify({when:new Date().toISOString(),elapsed:Date.now()-baseline,log},null,2))
      assert.equal(report.errors,0);assert.equal(report.voices,39);assert.equal(report.loops,4)
      if(j>=3){
        const warm=log[2]
        assert.equal(report.scene,warm.scene)
        assert.ok(report.textures<=warm.textures+4,'Unbounded texture growth')
        assert.ok(report.geometries<=warm.geometries+20,'Unbounded geometry growth')
        assert.ok(report.shaders<=warm.shaders+6,'Unbounded shader program growth')
      }
    }
  } finally {await done()}
}finally{await vite.close()}
