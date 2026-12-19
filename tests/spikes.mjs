import {start} from './browser.mjs'
const {page,done}=await start(1280,720)
try{
  const report=await page.evaluate(async mask=>{
    const g=window.__game,events=[]
    const long=new PerformanceObserver(list=>{for(const e of list.getEntries())if(e.duration>=35)events.push(['long',e.startTime,e.duration])})
    if(PerformanceObserver.supportedEntryTypes.includes('longtask'))long.observe({entryTypes:['longtask']})
    function wrap(obj,key,tag=key){
      const fn=obj[key].bind(obj)
      obj[key]=(...args)=>{
        const s=performance.now()
        const r=fn(...args)
        const d=performance.now()-s
        if(d>4.5)events.push([tag,s,d])
        return r
      }
    }
    for(const [obj,key,name] of [
      [g.render,'draw'],[g.render.gl,'render','gl'],[g.render.gl,'setRenderTarget','fbo'],
      [g.ui,'update','ui'],[g.battleUI,'update','battleUI'],[g.ui.hud,'update','hud'],
      [g.world,'update','world'],[g.world.meadow,'update','meadow'],[g.world.water,'update','water'],
      [g.enemies,'update','enemies'],[g.interactions,'update','people'],[g.combat,'update','combat'],
      [g.animation,'update','hero'],[g.effects,'update','fx'],[g.ui.map,'update','map'],[g.audio,'update','audio']])wrap(obj,key,name)
    let stage='',max=0
    if(mask.includes('audio'))g.audio.cue=()=>{}
    if(mask.includes('battle'))g.battleUI.update=()=>{}
    if(mask.includes('hud'))g.ui.hud.update=()=>{}
    if(mask.includes('people'))g.enemies.group.visible=false
    if(mask.includes('ring'))g.world.ruins.group.visible=false
    if(mask.includes('disableWarn'))g.combat.onWarn=()=>{}
    if(mask.includes('noName'))g.battleUI.bossAct.remove()
    if(mask.includes('simple')){
      const css=document.createElement('style')
      css.textContent='.battle *{font-family:"Microsoft YaHei"!important;text-shadow:none!important;filter:none!important;box-shadow:none!important;transition:none!important}'
      document.head.append(css)
    }
    if(mask.includes('text')){
      const glyphs=document.createElement('div')
      glyphs.className='battle'
      glyphs.innerHTML='<div class="boss-name">裂山妖猿</div><div class="boss-action">踏山妖力迸发碎岩裂地波</div>'
      document.body.append(glyphs)
      await new Promise(r=>setTimeout(r,600))
      glyphs.remove()
    }
    for(const [key,x,z] of [['entry',0,121],['forest',-126,14],['arena',87,-183],['sky',83,-50],['valley',-123,12],['arena2',87,-181]]){
      stage=key;max=0
      g.combat.reset();g.body.place(x,z);g.camera.reset()
      const start=performance.now()
      events.push([key,start,0])
      let prev=start
      for(let j=0;j<91;j++){
        await new Promise(r=>requestAnimationFrame(r))
        const n=performance.now(),dt=n-prev
        if(dt>32)events.push(['FRAME'+j,prev,dt])
        prev=n;max=Math.max(dt,max)
      }
      events.push(['max',performance.now(),max])
    }
    long.disconnect()
    return events.filter(([name,t,d])=>d>12||d===0||name==='max').map(([name,t,d])=>[name,+t.toFixed(1),+d.toFixed(1)])
  },process.argv.slice(2))
  console.table(report.slice(0,95))
}finally{await done()}
