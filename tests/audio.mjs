import assert from 'node:assert/strict'
import { start } from './browser.mjs'
const {page,done}=await start(920,580)
const stats=()=>page.evaluate(()=>window.__game.audio.stats())
try{
  await page.waitForFunction(()=>window.__game.audio.stats().state==='running'&&window.__game.audio.stats().loops===4)
  const first=await stats()
  console.log('started',first)
  await page.keyboard.down('w')
  await page.waitForTimeout(591)
  await page.keyboard.up('w')
  await page.keyboard.press('e')
  await page.waitForTimeout(320)
  const action=await stats()
  assert.ok(action.events>first.events&&action.peak>.00001)
  await page.evaluate(()=>{const g=window.__game;g.body.place(-132,-5,7.31);g.camera.reset()})
  await page.waitForTimeout(1100)
  const valley=await stats()
  console.log('valley',valley)
  assert.ok(valley.bamboo>first.bamboo+.01 && valley.stream>first.stream+.01)
  const peak=await page.evaluate(async()=>{
    const a=window.__game.audio
    let max=0
    for(let j=0;j<42;j++){
      for(const name of ['array','swordDrop','heavy','burst','roar','hit','enemy','critical'])a.cue(name)
      await new Promise(resolve=>setTimeout(resolve,37))
      max=Math.max(max,a.stats().peak)
    }
    return max
  })
  const after=await stats()
  assert.ok(peak>.01&&peak<=1.01)
  assert.equal(after.loops,first.loops)
  assert.equal(after.voices,first.voices)
  console.log('stress peak',peak,after)
  await page.keyboard.press('Escape')
  await page.locator('[data-do="settings"]').click()
  await page.locator('[data-key="mute"]').check()
  await page.waitForTimeout(810)
  const muted=await stats()
  console.log('muted',muted)
  assert.ok(muted.master<.0001 && muted.peak<.001)
  await page.locator('[data-key="mute"]').uncheck()
  await page.waitForTimeout(430)
  assert.ok((await stats()).peak>.00001)
  console.log('PASS · unmuted')
}finally{await done()}
