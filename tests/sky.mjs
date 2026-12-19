import {start} from './browser.mjs'
import assert from 'node:assert/strict'
const {page,shot,done}=await start()
try {
  const key=page.keyboard
  const pos=()=>page.evaluate(()=>window.__game.position.toArray())
  await page.evaluate(()=>{const g=window.__game
    g.input.yaw=Math.atan2(87,179.2);g.input.pitch=.17
  })
  const initial=await pos()
  await key.press('r')
  await page.waitForFunction(()=>window.__game.body.flight.mode==='glide')
  await key.down('Space');await key.down('Shift')
  await page.waitForFunction(()=>window.__game.position.y>101.5)
  await key.up('Space')
  await key.down('w')
  await page.waitForFunction(()=>window.__game.position.z<47)
  await shot('voyage')
  await page.waitForFunction(()=>window.__game.position.z<-46.7)
  await key.up('w')
  await key.up('Shift')
  await page.waitForFunction(()=>window.__game.body.speed<.64)
  const above=await pos()
  await shot('approach')
  await key.press('r')
  await page.waitForFunction(()=>window.__game.body.grounded&&window.__game.body.flight.mode==='ground')
  const landed=await pos()
  await shot('sky-landing')
  console.log(JSON.stringify({initial,above,landed}))
  assert.ok(Math.abs(landed[1]-97)<.19,'Did not land on island')
  assert.ok(Math.hypot(landed[0]-83,landed[2]+58)<4.1)
}finally{await done()}
