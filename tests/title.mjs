import assert from 'node:assert/strict'
import {start} from './browser.mjs'
process.env.TITLE='1'
const w=Number(process.env.WIDTH||1440),h=Number(process.env.HEIGHT||810)
const {page,done,shot,read}=await start(w,h)
const click=id=>page.locator('[data-do="'+id+'"]').first().click({timeout:6000})
const snap=async name=>{await page.waitForTimeout(460);await shot(name+'-'+w)}
try{
  await snap('title')
  await click('guide');await snap('guide');await click('close')
  await click('settings');await snap('settings')
  await page.locator('[data-key=quality]').selectOption('low')
  await page.locator('[data-key=shake]').uncheck()
  await page.locator('[data-key=fps]').check()
  const options=await page.evaluate(()=>({...window.__game.ui.settings,render:window.__game.render.quality,shakeEnabled:window.__game.camera.shakeEnabled}))
  console.log('settings',options)
  assert.equal(options.render,'low');assert.equal(options.shakeEnabled,false)
  await click('defaults')
  await click('close');await click('begin');await snap('entry')
  await page.keyboard.press('Escape')
  await snap('pause')
  await click('rest');await click('hour-22.6');await snap('night')
  await page.keyboard.press('Escape')
  await click('title')
  await snap('resume-menu')
  await click('continue')
  await snap('night-resume')
  const hour=await page.evaluate(()=>window.__game.world.day.hour)
  assert.ok(hour>=22.59&&hour<22.78)
  console.log('restored hour',hour,await read())
} catch(e){console.log((await page.locator('#ui').innerText()).slice(0,900));await shot('opening-failed');throw e}
finally{await done()}
