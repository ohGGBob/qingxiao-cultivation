import assert from 'node:assert/strict'
import { start } from './browser.mjs'
const {page,shot,read,done}=await start()
try {
  const first=await read()
  console.log('boot',first)
  assert.ok(first.draw.triangles>500)
  await page.keyboard.down('w')
  await page.waitForFunction(z=>window.__game.position.z<z-1.4,first.pos[2])
  await page.keyboard.up('w')
  await page.keyboard.press('Space')
  await page.waitForFunction(y=>window.__game.position.y>y+.15,first.pos[1])
  await page.waitForFunction(y=>window.__game.position.y<=y+.05,first.pos[1])
  await page.keyboard.down('ArrowRight')
  await page.waitForFunction(()=>window.__game.input.yaw>.3)
  await page.keyboard.up('ArrowRight')
  await shot('smoke')
  console.log('after input',await read())
} finally {await done()}
