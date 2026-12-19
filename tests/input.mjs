// Pure Node. This test never launches a browser, sends input to Windows,
// reads a physical cursor or connects to an existing page.
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {isolatePointer} from './isolated-shell.mjs'
import {readFileSync,readdirSync} from 'node:fs'

const vite=await createServer({configFile:false,optimizeDeps:{noDiscovery:true,include:[]},server:{middlewareMode:true,hmr:false,watch:null},appType:'custom',logLevel:'error'})
let captured=0,released=0
class TestWindow extends EventTarget{}
class TestCanvas extends EventTarget{
  focus(){}
  requestPointerLock(){captured++;throw new Error('capture attempted')}
}
class TestDocument extends EventTarget{
  pointerLockElement=null
  hidden=false
  exitPointerLock(){released++}
}
const trigger=(target,key,extra={})=>target.dispatchEvent(Object.assign(new Event(key,{cancelable:true}),extra))
const mockEnv=(webdriver,injected)=>{
  const win=globalThis.window=new TestWindow()
  const doc=globalThis.document=new TestDocument()
  Object.defineProperty(globalThis,'navigator',{value:{webdriver},configurable:true})
  if(injected)win.__QX_AUTOMATION__=true
  return {win,doc}
}
try{
  const {Input}=await vite.ssrLoadModule('/src/core/Input.ts')
  for(const [webdriver,flag] of [[true,false],[false,true],[true,true]]) {
    const {win,doc}=mockEnv(webdriver,flag)
    const el=new TestCanvas()
    const input=new Input(el)
    assert.equal(input.captureMouse,false)
    input.captureMouse=true
    for(let j=0;j<40;j++){
      input.setActive(true,true)
      input.capture()
      trigger(win,'keydown',{code:'KeyW'})
      assert.equal(input.heldKey('KeyW'),true)
      trigger(win,'keyup',{code:'KeyW'})
      trigger(el,'mousedown',{button:j%3})
      assert.ok(input.pressed('Mouse'+j%3))
      trigger(win,'mousemove',{buttons:1,clientX:72,clientY:109})
      trigger(win,'mousemove',{buttons:1,clientX:88,clientY:119})
      trigger(win,'mouseup',{button:j%3})
      assert.ok(input.released('Mouse'+j%3))
      doc.pointerLockElement=el
      trigger(doc,'pointerlockchange')
      assert.equal(input.locked,false)
      input.setActive(false)
      doc.pointerLockElement=null
      assert.equal(input.enabled,false)
    }
    assert.ok(input.yaw>.4)
    input.dispose()
  }
  assert.deepEqual([captured,released],[0,0])
  const {win}=mockEnv(true,false)
  globalThis.Element=class extends TestCanvas{}
  globalThis.Document=class extends TestDocument{}
  isolatePointer()
  assert.equal(win.__QX_GUARDED__,true)
  assert.equal(win.__QX_CAPTURE_CALLS__,0)
  for(const [target,key] of [[Element.prototype,'requestPointerLock'],[Document.prototype,'exitPointerLock']]){
    const descriptor=Object.getOwnPropertyDescriptor(target,key)
    assert.equal(descriptor.configurable,false)
    assert.equal(descriptor.writable,false)
    assert.equal(descriptor.value.name,'denyPointerLock')
  }
  const harness=readFileSync('tests/browser.mjs','utf8')
  assert.ok(harness.indexOf("process.env.QX_ISOLATED_VISUAL!=='1'")>=0)
  assert.ok(harness.indexOf('process.env.QX_ISOLATED_VISUAL')<harness.indexOf('chromium.launch'))
  assert.ok(harness.includes('await guardPage(page)')&&harness.indexOf('await guardPage(page)')<harness.indexOf('await page.goto(base'))
  assert.ok(harness.includes('--mute-audio'))
  assert.equal(/chrome\.exe|msedge\.exe|channel:|BROWSER_PATH/.test(harness),false)
  for(const file of readdirSync('tests').filter(s=>s.endsWith('.mjs')&&s!=='browser.mjs'&&s!=='input.mjs')){
    assert.ok(!/chromium\.launch|launchPersistentContext|connectOverCDP/.test(readFileSync('tests/'+file,'utf8')),file)
  }
  console.log('PASS · 120 input cycles, native capture/release count 0/0. Separate test guard is non-writable.')
  console.log('PASS · stand-alone visual scripts require explicit opt-in, no desktop fallback.')
}finally{await vite.close()}
