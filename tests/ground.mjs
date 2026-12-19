import { start } from './browser.mjs'
import assert from 'node:assert/strict'
const {page,done}=await start(880,540)
try{
  const routes=await page.evaluate(async ()=>{
    const g=window.__game
    const {trails}=await import('/src/data/places.ts')
    const physics=g.physics
    const data=[]
    const walk=(name,line)=>{
      const p=g.position.clone(),[x,z]=line[0]
      p.set(x,physics.ground(x,z,g.world.terrain.height(x,z)+1.8),z)
      const baseline=p.y
      const errors=[]
      let max=0,dev=0,ceiling=0
      for(let j=1;j<line.length;j++){
        const [x0,z0]=line[j-1],[x,z]=line[j]
        const n=Math.ceil(Math.hypot(x-x0,z-z0)/.112)
        for(let i=1;i<=n;i++) {
          const tx=x0+(x-x0)*i/n,tz=z0+(z-z0)*i/n
          const yaw=Math.atan2(tx-p.x,tz-p.z),h=p.y
          const d=Math.min(.113,Math.hypot(tx-p.x,tz-p.z))
          physics.move(p,Math.sin(yaw)*d,Math.cos(yaw)*d)
          const floor=physics.ground(p.x,p.z,h+.46)
          if(floor<p.y)p.y=floor
          const drift=Math.hypot(tx-p.x,tz-p.z)
          if(drift>.36 && errors.length<3)errors.push(p.toArray().map(x=>+x.toFixed(2)))
          if(Math.abs(p.y-h)>.46&&errors.length<3)errors.push(['step',...p.toArray().map(x=>+x.toFixed(2)),+h.toFixed(2)])
          max=Math.max(max,Math.abs(p.y-h));dev=Math.max(dev,drift)
          if(physics.solid(p.x,p.y+1.66,p.z,.04))ceiling++
        }
      }
      data.push({name,dev:+dev.toFixed(2),rise:+max.toFixed(3),ceiling,errors,baseline,end:p.toArray()})
    }
    walk('gate',[[0,121],[0,86]])
    walk('temple',[[0,122],[0,155]])
    walk('pharmacy',[[-18,111],[-30,111]])
    walk('bridge',[[-132,13],[-132,-21]])
    walk('deck',[[37,121],[60,121]])
    walk('cave',[[-164,30],[-186,30]])
    walk('vault',[[148,-168],[148,-186]])
    for(let i=0;i<trails.length;i++)walk('route'+i,trails[i])
    return data
  })
  console.table(routes.map(({name,dev,rise,ceiling,errors})=>({name,dev,rise,ceiling,errors:JSON.stringify(errors)})))
  for(const route of routes) {
    assert.ok(route.dev<.32 && route.rise<.5 && route.ceiling===0,JSON.stringify(route))
  }
}finally{await done()}
