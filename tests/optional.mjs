import {start} from './browser.mjs'
import assert from 'node:assert/strict'
const {page,shot,done}=await start()
const key=page.keyboard
const click=k=>page.locator('[data-do="'+k+'"]').first().click({timeout:4500})
const wait=(fn,arg,timeout=6100)=>page.waitForFunction(fn,arg,{timeout})
const mode=name=>wait(name=>window.__game.ui.mode===name,name)
async function enter(id){
  await page.evaluate(id=>{
    const g=window.__game
    const {position:p}=g.interactions.people[id]
    g.body.place(p.x+(p.x>0?-1.91:1.91),p.z)
    g.input.yaw=p.x>0?1.572:-1.572;g.camera.reset()
  },id)
  await wait(id=>window.__game.interactions.near?.id===id,id)
  await key.press('f');await mode('talk')
}
const snapshot=()=>page.evaluate(()=>{
  const g=window.__game,a=g.adventure
  return {lessons:a.journal.lessons,medicine:a.journal.medicine,practiced:a.journal.practiced,...a.growth}
})
try{
  if(await page.locator('[data-do="begin"]').count())await click('begin')
  await enter('apothecary')
  await click('side-1');await mode('play')
  await key.press('f');await mode('talk')
  await click('trade');await click('trade-dew-1');await click('trade-dew-1')
  assert.equal((await snapshot()).stones,18);assert.equal((await snapshot()).bag.dew,2)
  await click('sell');await click('trade-dew-1')
  assert.equal((await snapshot()).stones,21)
  await click('close');await mode('play')
  await key.press('Tab');await click('alchemy');await click('recipe-health');await click('brew-health')
  assert.equal((await snapshot()).bag.health,4)
  await click('close');await key.press('f');await mode('talk')
  await click('submit-1')
  assert.equal((await snapshot()).medicine,2)
  assert.equal((await snapshot()).bag.health,3)
  await enter('instructor');await click('speak-instructor-sky');await click('speak-instructor')
  await click('speak-instructor-combat');await click('speak-instructor')
  await click('side-0')
  await page.evaluate(()=>{const g=window.__game;g.body.place(0,128);g.input.yaw=0;g.camera.reset()})
  await page.mouse.down()
  await wait(()=>window.__game.adventure.journal.practiced===1)
  await page.mouse.up()
  await wait(()=>!window.__game.combat.action)
  await key.press('e');await wait(()=>window.__game.adventure.journal.practiced===3)
  await enter('instructor');await click('submit-0')
  assert.equal((await snapshot()).lessons,2)
  await key.press('b');await click('item-amulet');await click('equip-amulet')
  assert.equal((await snapshot()).relic,'amulet')
  await click('growth');await click('attune-1')
  await click('attune-2');await click('cancel')
  assert.equal((await snapshot()).affinity,1)
  await click('attune-2');await click('yes')
  assert.equal((await snapshot()).affinity,2)
  await page.waitForTimeout(420);await shot('side-rewards')
  await click('journal');await page.waitForTimeout(320);await shot('side-quests')
  console.log('PASS · buy, sell, alchemy, 2 sidequests, relic, affinity',await snapshot())
} catch(e) {
  console.error(await snapshot())
  await shot('optional-error');throw e
}finally{await done()}
