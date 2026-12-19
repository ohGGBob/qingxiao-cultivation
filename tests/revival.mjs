import {start} from './browser.mjs'
import assert from 'node:assert/strict'
const {page,shot,done}=await start(1280,720)
try{
  const key=page.keyboard
  await key.down('w')
  await page.waitForFunction(()=>window.__game.interactions.near?.id==='elder')
  await key.up('w');await key.press('f')
  await page.locator('[data-do=accept]').click()
  await page.evaluate(()=>{const g=window.__game;g.body.place(87,-179);g.camera.reset()})
  await page.waitForFunction(()=>window.__game.combat.damage.hp<=0,undefined,{timeout:60000})
  await page.waitForTimeout(1100);await shot('revival-death')
  await page.locator('[data-do=revive]').click()
  await page.waitForTimeout(250)
  const result=await page.evaluate(()=>{
    const g=window.__game
    return {hp:g.combat.damage.hp,max:g.combat.damage.power.maxHp,p:g.position.toArray(),stage:g.adventure.journal.stage,xp:g.adventure.growth.xp,mode:g.ui.mode,active:g.input.enabled}
  })
  console.log('revived',result)
  assert.equal(result.hp,result.max)
  assert.equal(result.stage,1);assert.equal(result.xp,18)
  assert.ok(result.active&&result.mode==='play'&&Math.abs(result.p[2]-121)<.18)
  await key.press('Space')
  await page.waitForFunction(()=>window.__game.position.y>29.72)
  await shot('revived')
}finally{await done()}
