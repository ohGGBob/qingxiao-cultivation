import { start } from './browser.mjs'
import assert from 'node:assert/strict'
const {page,shot,done}=await start()
const key=page.keyboard,mouse=page.mouse
const wait=async (fn,arg,timeout=9000)=>page.waitForFunction(fn,arg,{timeout})
const state=()=>page.evaluate(()=>{
  const g=window.__game,a=g.combat,h=a.damage
  return {player:Math.round(h.hp),qi:Math.round(h.qi),cooldown:{...a.cooldown},action:a.action,
   boss:a.enemies.boss.hp,wolf:a.enemies.list[0].hp,locked:a.lock.locked?.id,progress:a.progress,
   active:a.array.active,log:window.hits.slice(-18)}
})
try {
  await page.evaluate(()=>{
    const g=window.__game,c=g.combat
    g.testPlay?.()
    window.hits=[]
    const previous=c.onContact
    c.onContact=hit=>{
      window.hits.push([hit.target?.kind,hit.type,hit.value,hit.target?.hp,c.action,+c.progress.toFixed(2)])
      previous(hit)
    }
    window.near=(id,d)=>{
      const e=c.enemies.list[id]
      g.body.place(e.pos.x,e.pos.z+d)
      g.input.yaw=0;g.input.pitch=.138
      g.camera.reset()
    }
    window.near(0,2.45)
  })
  await mouse.move(652,352)
  await mouse.down()
  await wait(()=>window.__game.combat.swingCount>=2)
  await shot('combo')
  await wait(()=>!window.__game.enemies.list[0].alive)
  await mouse.up()
  const wolf=await state()
  console.log('combo',wolf)
  assert.equal(wolf.wolf,0)
  assert.ok(wolf.log.some(hit=>hit[4]==='cut1') && wolf.log.some(hit=>hit[4]==='cut2'))
  await page.evaluate(()=>{window.__game.combat.reset();window.near(22,12.06)})
  await key.press('t')
  await wait(()=>window.__game.combat.lock.locked?.boss)
  await key.press('e')
  await wait(()=>window.__game.combat.projectiles.pool.some(s=>s.type==='wave'&&s.life>0))
  await shot('wave')
  await wait(()=>window.hits.some(h=>h[1]==='wave'))
  const wave=await state()
  console.log('wave',wave)
  assert.ok(wave.boss<1320 && wave.cooldown.wave>0 && wave.qi<100)
  await wait(()=>window.__game.enemies.boss.move==='leap'&&window.__game.enemies.boss.crossed)
  await wait(()=>!window.__game.combat.action&&window.__game.combat.damage.hurt<=0)
  await mouse.down({button:'right'})
  await wait(()=>window.__game.combat.charge>.57)
  await shot('charge')
  await mouse.up({button:'right'})
  await wait(()=>window.hits.some(h=>h[1]==='heavy'))
  await shot('heavy')
  await wait(()=>!window.__game.combat.action&&window.__game.combat.damage.hurt<=0)
  await key.press('q')
  await wait(()=>window.__game.combat.array.active)
  await wait(()=>window.__game.combat.array.age>.486)
  await shot('array')
  await wait(()=>window.__game.combat.array.age>1.15)
  await shot('array-dive')
  await wait(()=>!window.__game.combat.array.active)
  const array=await state()
  console.log('after sword array',array)
  assert.ok(array.cooldown.array>10 && array.log.some(h=>h[1]==='burst'))
  assert.ok(array.boss<wave.boss-100)
  await wait(()=>window.hits.some(h=>h[1]==='enemy'),undefined,10000)
  console.log('enemy damage confirmed')
} catch (err) { console.error(await state());await shot('fight-failure');throw err }
finally {await done()}
