// Run the actual single-file entry in a DOM with no WebGL support. The music
// worker is evaluated as plain JS in memory. No browser, device or network.
import {readFileSync} from 'node:fs'
import {Script} from 'node:vm'
import assert from 'node:assert/strict'
import {parseHTML} from 'linkedom'
import {createCanvas,Path2D} from '@napi-rs/canvas'
import {setPriority,constants} from 'node:os'
try {setPriority(process.pid,constants.priority.PRIORITY_BELOW_NORMAL)}catch{}

const html=readFileSync('play/青霄问道.html','utf8')
const {document:d,window:win}=parseHTML(html)
let source='',workerStopped=false,native=0,requests=0
function forbid(){
  native++
  throw new Error('External/desktop APIs unavailable')
}
const errors=[],frames=[]
const original=d.createElement.bind(d)
d.createElement=(tag,...args)=>tag==='canvas'?createCanvas(300,150):original(tag,...args)
d.getElementById('view').getContext=type=>{
  assert.equal(type,'webgl2')
  requests++
  return null
}
win.Element.prototype.requestPointerLock=forbid
d.exitPointerLock=forbid
class MemoryWorker {
  constructor(uri){
    assert.ok(uri.startsWith('data:text/javascript'))
    source=decodeURIComponent(uri.slice(uri.indexOf(',')+1))
  }
  terminate(){workerStopped=true}
  addEventListener(){}
}
const log={log(){},warn(){},info(){},debug(){},error(...msg){errors.push(msg.join(' '))}}
const context={
  window:win,document:d,Path2D,console:log,AbortController,Math,performance,navigator:{webdriver:true},
  requestAnimationFrame:fn=>frames.push(fn),cancelAnimationFrame(){},Worker:MemoryWorker,AudioContext:forbid,
  self:{URL:{createObjectURL:()=>{throw new Error('Use transparent inline worker fallback')}}},
  Blob,URL,fetch:forbid,XMLHttpRequest:forbid,devicePixelRatio:1,innerWidth:1280,innerHeight:720
}
new Script(d.querySelector('script').textContent,{filename:'offline-entry.js'}).runInNewContext(context,{timeout:12000})
for(let i=0;i<5;i++){
  for(const cb of frames.splice(0))cb(i*50)
  await new Promise(resolve=>setImmediate(resolve))
}
assert.ok(requests>0&&errors.some(s=>s.includes('WebGL')),errors.join('\n').slice(-360))
assert.ok(d.querySelector('#boot[data-recovery] [data-retry]'))
assert.equal(d.querySelector('#boot').hidden,false)
assert.ok(d.querySelector('#boot').textContent.includes('WebGL 2'))
assert.equal(workerStopped,true)
assert.ok(source.length>500)
assert.equal(native,0)
console.log('PASS · unmodified portable script reached the WebGL2 request and offered the expected no-GPU fallback')
let track
new Script(source,{filename:'inline-score.js'}).runInNewContext({Math,Float32Array,postMessage:data=>{track=data}},{timeout:65000})
assert.ok(track.sr===22050&&track.l.length===track.r.length)
assert.equal(track.l.length,Math.round(60/69*64*22050))
let power=0,peak=0,diff=0
for(let i=0;i<track.l.length;i++) {
  const l=track.l[i],r=track.r[i]
  power+=l*l+r*r
  peak=Math.max(peak,Math.abs(l),Math.abs(r))
  diff+=Math.abs(l-r)
}
assert.ok(Number.isFinite(power)&&peak<1.001&&peak>.06&&diff>100)
console.log('PASS · offline stereo score',track.l.length,'samples per channel, peak',peak.toFixed(3),'device/network requests',native)
export const bootCheck={noWebGLFallback:true,requests,sampleRate:track.sr,stereoFrames:track.l.length,peak,desktopAndNetworkCalls:native}
