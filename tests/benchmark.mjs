import {start,artifacts} from './browser.mjs'
import {writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const width=Number(process.env.WIDTH||1920),height=Number(process.env.HEIGHT||1080)
const delay=Number(process.env.DURATION||5100)
const auto=process.env.AUTO!=='off',quality=process.env.QUALITY||'high'
const begin=Date.now()
const {page,done,read}=await start(width,height)
const stats=[]
try{
  const origin=await read()
  console.log('startup + browser + interaction',Date.now()-begin,'ms',origin.gpu)
  const initial=await page.evaluate(({quality,auto})=>{
    const g=window.__game
    g.render.setQuality(quality);g.render.autoScale=auto
    const p=performance.getEntriesByType('navigation')[0]
    return {dom:p.domContentLoadedEventEnd,load:p.loadEventEnd,entry:performance.now()}
  },{quality,auto})
  const modes=process.argv.slice(2)
  for(const stage of modes.length?modes:['sect','forest','lake','shrine','flight','boss','sect']){
    const report=await page.evaluate(async({stage,delay})=>{
      const g=window.__game
      g.combat.reset()
      g.effects.clear();g.flightFx.clear();g.camera.reset()
      const site={sect:[0,121],forest:[-126,14],lake:[-35,30],shrine:[87,-148],flight:[0,65,88],boss:[87,-182]}[stage]
      g.body.place(...site)
      g.input.yaw=stage==='forest'?-1.11:0
      g.input.pitch=stage==='flight'?.294:.116
      g.world.day.hour=10.12
      if(stage==='flight'){g.body.flight.mode='glide';g.body.flight.blend=1}
      const vector=g.position.clone(),cam=g.render.camera
      const wait=ms=>new Promise(r=>setTimeout(r,ms))
      await wait(1450)
      const sample=[],calls=[],triangles=[],quality=[],state=[]
      let base=performance.now(),prev=base,reset=0
      const key=(code,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true,cancelable:true}))
      if(stage==='flight'){key('KeyW',true);key('ShiftLeft',true)}
      if(stage==='boss'){key('KeyQ',true);key('KeyQ',false)}
      await new Promise(resolve=>{
        function run(t){
          const now=performance.now(),age=now-base
          if(prev!==base)sample.push(now-prev)
          prev=now
          if(stage==='flight'){g.input.yaw+=.0011;g.input.pitch=.196}
          else if(stage==='boss'){
            if(age>2130 && reset===0){reset=1;key('KeyE',true);key('KeyE',false)}
          } else {g.input.yaw+=.0056}
          const info=g.render.gl.info
          calls.push(info.render.calls);triangles.push(info.render.triangles);quality.push(g.render.scale)
          if(age<delay) requestAnimationFrame(run);else resolve()
        }
        requestAnimationFrame(run)
      })
      if(stage==='flight'){key('KeyW',false);key('ShiftLeft',false)}
      const avg=a=>a.reduce((x,y)=>x+y,0)/a.length
      const round=n=>Number(n.toFixed(2))
      const sorted=sample.slice().sort((a,b)=>a-b)
      const p=q=>round(sorted[Math.floor((sorted.length-1)*q)])
      return {stage,frames:sample.length,fps:round(1000/avg(sample)),median:p(.5),p95:p(.95),p99:p(.99),
        slow50:sample.filter(v=>v>50).length,slow100:sample.filter(v=>v>100).length,
        renderScale:round(avg(quality)),calls:Math.round(avg(calls)),triangles:Math.round(avg(triangles)),...g.render.gl.info.memory,
        programs:g.render.gl.info.programs?.length,heapMiB:Math.round((performance.memory?.usedJSHeapSize??0)/1048576),
        width:g.render.gl.domElement.width,height:g.render.gl.domElement.height}
    },{stage,delay})
    stats.push(report)
    console.log(JSON.stringify(report))
    assert.ok(report.fps>5 && report.triangles>5000)
  }
  const name=process.env.LABEL||'benchmark'
  writeFileSync(resolve(artifacts,name+'-'+width+'-'+quality+'-'+(auto?'auto':'fixed')+'.json'),JSON.stringify({timestamp:new Date().toISOString(),width,height,quality,auto,delay,origin,initial,stats},null,2))
}finally{await done()}
