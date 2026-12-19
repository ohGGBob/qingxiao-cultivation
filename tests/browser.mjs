import { chromium } from 'playwright-core'
import { mkdirSync } from 'node:fs'
import { findShell,guardPage } from './isolated-shell.mjs'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
export const base=process.env.GAME_URL||'http://127.0.0.1:5187/'
export const artifacts=resolve('.qa')
export async function start(width=1280,height=720,query='') {
  if(process.env.QX_ISOLATED_VISUAL!=='1')throw new Error('Browser automation is off. Run npm run test:all for the in-memory checks.')
  mkdirSync(artifacts,{recursive:true})
  const executablePath=findShell()
  const args=['--mute-audio','--renderer-process-limit=1','--num-raster-threads=1']
  const browser=await chromium.launch({executablePath,headless:true,args})
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,serviceWorkers:'block'})
  page.setDefaultTimeout(45000)
  const errors=[],warnings=[]
  page.on('pageerror',e=>{errors.push(e.message);console.error(e)})
  page.on('console',msg=>{
    if (msg.type()==='error') {errors.push(msg.text());console.error(msg.text())}
    if (msg.type()==='warning') {if(!warnings.includes(msg.text()))console.warn(msg.text().slice(0,350));warnings.push(msg.text())}
  })
  const shot=async name=>page.screenshot({path:resolve(artifacts,name+'.png'),timeout:45000})
  const read=async()=>page.evaluate(()=>{
    const g=window.__game
    const gl=document.querySelector('canvas').getContext('webgl2')
    const ext=gl.getExtension('WEBGL_debug_renderer_info')
    return {gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unreported',
      pos:g?.position.toArray(),yaw:g?.input.yaw, fps:g?.time.fps,
      size:[gl.drawingBufferWidth,gl.drawingBufferHeight],
      draw:g?.render.gl.info.render,memory:g?.render.gl.info.memory}
  })
  const done=async()=>{
    try {
      assert.deepEqual(await page.evaluate(()=>[window.__QX_GUARDED__,window.__QX_CAPTURE_CALLS__,!!document.pointerLockElement]),[true,0,false])
      assert.deepEqual(errors,[])
      console.log('Headless shell · native pointer calls 0 · console errors 0, warnings',warnings.length)
    } finally {await browser.close()}
  }
  try {
    await guardPage(page)
    await page.goto(base+query)
    await page.waitForSelector('html[data-ready=true]',{state:'attached'})
    if(!process.env.TITLE && await page.locator('[data-do="begin"]').count()){
      await page.locator('[data-do="begin"]').click()
      await page.waitForSelector('#ui[data-mode="play"]',{state:'attached'})
    }
    return {page,browser,shot,read,done,errors,warnings}
  } catch (err) {
    console.error((await page.locator('body').textContent()).slice(0,1000))
    await browser.close()
    throw err
  }
}
