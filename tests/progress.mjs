import { start } from './browser.mjs'
import assert from 'node:assert/strict'
const {page,shot,done}=await start()
const key=page.keyboard
const mouse=page.mouse
const click=id=>page.locator('[data-do="'+id+'"]').first().click({timeout:4000})
const until=(fn,v,timeout=6000)=>page.waitForFunction(fn,v,{timeout})
const mode=m=>until(m=>window.__game.ui.mode===m,m)
const data=()=>page.evaluate(()=>{
  const g=window.__game,{growth:d,journal:j,elapsed}=g.adventure
  return {m:g.ui.mode,realm:d.realm,xp:d.xp,money:d.stones,bag:{...d.bag},chapter:j.stage,herbs:j.harvested,
    boss:j.tally.boss,wolf:j.tally.wolf,learned:d.learned,manual:d.manual,skill:d.ranks.wave,opened:j.opened,p:g.position.toArray(),
    combat:g.enemies.fighting,near:g.interactions.near?.id,active:g.input.enabled,seconds:elapsed}
})
const close=async()=>{await click('close');await mode('play')}
const enter=async id=>{
  await page.evaluate(id=>{
    const g=window.__game
    const o=g.interactions.all.find(o=>o.id===id)
    const p=o.position
    g.body.place(p.x,p.z+1.18,p.y)
    g.camera.reset();g.input.yaw=0;g.input.pitch=.18
  },id)
  await until(id=>window.__game.interactions.near?.id===id,id)
  await key.press('f')
}
const pause=async()=>{
  await key.press('Escape')
  await mode('pause')
  await click('saves')
}
try{
  await page.evaluate(()=>window.__game.testPlay?.())
  await enter('elder');await mode('talk')
  await click('speak-elder-old');await click('speak-elder')
  await click('accept');await mode('play')
  assert.equal((await data()).chapter,1)
  for(const id of [0,1,2]){
    await enter('herb'+id)
    await until(n=>window.__game.adventure.journal.harvested===n,id+1)
    if(!id)await shot('collect')
  }
  const post=await data()
  assert.equal(post.bag.dew,3);assert.equal(post.chapter,2)
  await page.evaluate(()=>{
    const g=window.__game,e=g.enemies.list[0]
    g.body.place(e.pos.x,e.pos.z+2.42);g.camera.reset()
  })
  await mouse.down()
  await until(()=>window.__game.adventure.journal.tally.wolf>0)
  await mouse.up()
  await until(()=>!window.__game.enemies.fighting && !window.__game.combat.action)
  const battle=await data();console.log('post wolf',battle)
  assert.equal(battle.chapter,3);assert.ok(battle.xp>=120 && battle.money>=42)
  await key.press('Tab');await mode('book')
  await click('alchemy');await click('recipe-foundation')
  await shot('brew')
  await click('brew-foundation')
  assert.equal((await data()).bag.foundation,1)
  await page.locator('.book-nav [data-do="growth"]').click()
  await click('ascend');await mode('confirm');await click('yes')
  await mode('ascend')
  await page.waitForTimeout(1100);await shot('breakthrough')
  await mode('play')
  const next=await data()
  assert.equal(next.realm,1);assert.equal(next.xp,battle.xp-120);assert.equal(next.money,battle.money-42)
  assert.equal(next.bag.foundation||0,0)
  console.log('breakthrough',next)
  await pause();await click('write-one')
  await shot('record')
  await click('close');await click('resume')
  await enter('walk');await mode('story');await shot('treasure')
  await close()
  assert.ok((await data()).opened.includes('walk'))
  await key.press('Tab');await click('skills');await click('upgrade-wave')
  assert.equal((await data()).skill,2)
  await close()
  await pause();await click('load-one');await click('yes');await mode('play')
  const reloaded=await data()
  console.log('manual restored',reloaded)
  assert.equal(reloaded.realm,1);assert.equal(reloaded.skill,1);assert.equal(reloaded.opened.length,0)
  await enter('stone');await mode('story');await click('read')
  assert.equal((await data()).chapter,4)
  await page.reload()
  await page.waitForSelector('html[data-ready=true]',{state:'attached'})
  if(await page.locator('[data-do="continue"]').count())await click('continue')
  await mode('play')
  const refreshed=await data()
  console.log('auto reloaded',refreshed)
  assert.equal(refreshed.chapter,4);assert.equal(refreshed.realm,1)
  await shot('reload')
} catch(err){
  console.log(await data(), await page.locator('#ui').innerText().then(t=>t.slice(-850)))
  await shot('progress-failure')
  throw err
}finally{await done()}
