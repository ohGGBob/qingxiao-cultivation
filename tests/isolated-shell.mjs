import {readdirSync,existsSync,realpathSync} from 'node:fs'
import {resolve,basename} from 'node:path'
import {homedir} from 'node:os'
import assert from 'node:assert/strict'

/** Never start a desktop browser. Absence of the standalone shell is a hard
 *  stop for visual tests. The Node-only suite does not call this helper. */
export function findShell() {
  const cacheRoots=[resolve('.qa','browsers'),process.env.PLAYWRIGHT_BROWSERS_PATH,
    resolve(homedir(),'AppData','Local','ms-playwright'),
    resolve(homedir(),'.cache','ms-playwright'),resolve(homedir(),'Library','Caches','ms-playwright')]
  const bins=['chrome-headless-shell','chrome-headless-shell.exe','headless_shell','headless_shell.exe']
  for(const root of cacheRoots) {
    if(!root||!existsSync(root))continue
    const dirs=readdirSync(root).filter(s=>/^chromium_headless_shell-\d+$/.test(s)).sort((a,b)=>b.localeCompare(a,undefined,{numeric:true}))
    for(const d of dirs) {
      const path=resolve(root,d)
      const subdirs=readdirSync(path,{withFileTypes:true}).filter(d=>d.isDirectory()&&d.name.includes('headless')).map(d=>resolve(path,d.name))
      for(const sub of [path,...subdirs])for(const n of bins){
        const candidate=resolve(sub,n)
        if(existsSync(candidate)){
          const file=realpathSync(candidate)
          if(bins.includes(basename(file)))return file
        }
      }
    }
  }
  throw new Error('No standalone Playwright Chromium Headless Shell. Visual test skipped without opening a desktop browser. Run npm run test:install-shell to install it locally.')
}

// Inject on every navigation and in subframes, before application code runs.
// A regression attempting to call either API will fail the test, with no
// reference to the native implementation and no system pointer capture.
export function isolatePointer() {
  Object.defineProperty(window,'__QX_AUTOMATION__',{value:true})
  let calls=0
  Object.defineProperty(window,'__QX_CAPTURE_CALLS__',{get:()=>calls})
  function denyPointerLock(){
    calls++
    console.error('A test tried to lock or unlock the physical pointer')
    throw new Error('Native pointer capture disabled in tests')
  }
  for(const [proto,key] of [[Element.prototype,'requestPointerLock'],[Document.prototype,'exitPointerLock']]){
    Object.defineProperty(proto,key,{value:denyPointerLock,configurable:false,writable:false})
  }
  Object.defineProperty(window,'__QX_GUARDED__',{value:true})
}

export async function guardPage(page) {
  await page.addInitScript(isolatePointer)
  await page.goto('about:blank')
  const check=await page.evaluate(()=>[
    window.__QX_GUARDED__===true,window.__QX_AUTOMATION__===true,
    Object.getOwnPropertyDescriptor(Element.prototype,'requestPointerLock')?.writable===false,
    Object.getOwnPropertyDescriptor(Document.prototype,'exitPointerLock')?.writable===false
  ])
  assert.deepEqual(check,[true,true,true,true],'Native pointer lock must be disabled before navigation')
}
