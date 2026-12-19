import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
process.env.TITLE='1'
process.env.GAME_URL=process.env.GAME_URL||pathToFileURL(resolve('play/青霄问道.html')).href
const {start}=await import('./browser.mjs')
const {page,done,shot,read}=await start(1440,810)
const key=page.keyboard
const click=id=>page.locator('[data-do="'+id+'"]').first().click({timeout:5200})
const area=()=>page.locator('#ui').getAttribute('data-mode')
const mode=name=>page.waitForSelector('#ui[data-mode="'+name+'"]',{state:'attached',timeout:6200})
const file=page.url().startsWith('file:')
try {
  if(file)await page.context().setOffline(true)
  const requests=[]
  page.on('request',r=>{if(r.url().startsWith('http'))requests.push(r.url())})
  await page.reload()
  await mode('title')
  await page.waitForTimeout(470)
  await shot('offline-title')
  assert.ok(!await page.evaluate(()=>!!window.__game))
  await click('begin');await mode('play')
  await page.waitForTimeout(400)
  await shot('offline-start')
  await key.down('w')
  await page.locator('[data-bar=interact]').waitFor({state:'visible',timeout:5000})
  await key.up('w')
  await key.press('f');await mode('talk')
  await click('accept');await mode('play')
  await key.press('b');await mode('book');await click('close')
  await key.press('r')
  await page.locator('[data-bar=fly]').waitFor({state:'visible',timeout:5000})
  await key.down('Space');await key.down('Shift')
  await page.waitForTimeout(1900)
  await key.up('Space');await key.down('w')
  await page.waitForTimeout(1550)
  await shot('offline-flight')
  await key.up('w');await key.up('Shift')
  await key.press('r')
  await page.locator('[data-bar=fly]').waitFor({state:'hidden',timeout:9000})
  await key.press('Escape');await mode('pause')
  await click('saves');await click('write-one')
  assert.ok(await page.locator('[data-do="load-one"]').isEnabled())
  await page.reload()
  await mode('title')
  await click('continue');await mode('play')
  await key.press('j');await mode('book')
  const log=await page.locator('.journal-main').innerText()
  assert.ok(log.includes('进行中')&&log.includes('凝露草'))
  if(file)assert.deepEqual(requests,[])
  await shot('offline-restore')
  console.log('PASS · release launch, movement, dialogue, flight, local restore',{file,networkRequests:requests.length,mode:await area(),gpu:(await read()).gpu})
} catch(e) {console.log((await page.locator('body').innerText()).slice(-890));await shot('offline-fail');throw e}
finally{await done()}
