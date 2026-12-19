// Local CPU-only harness. No browser, listeners on system input, GPU context,
// OS windows, audio device or network server. Vite only transforms TS in memory.
import {createServer} from 'vite'
import {parseHTML} from 'linkedom'
import {createCanvas,Path2D} from '@napi-rs/canvas'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {setPriority,constants} from 'node:os'

export async function nodeStage() {
  try{setPriority(process.pid,constants.priority.PRIORITY_BELOW_NORMAL)}catch{}
  const {window:win,document:doc}=parseHTML(readFileSync('index.html','utf8'))
  const frameQueue=new Map()
  let nextFrame=0,now=1000
  const bindings={window:win,document:doc,Path2D,HTMLInputElement:win.HTMLInputElement,HTMLButtonElement:win.HTMLButtonElement,
    HTMLElement:win.HTMLElement,Element:win.Element,devicePixelRatio:1,innerWidth:1280,innerHeight:720,
    requestAnimationFrame:fn=>{frameQueue.set(++nextFrame,fn);return nextFrame},cancelAnimationFrame:id=>frameQueue.delete(id)}
  for(const [k,v] of Object.entries(bindings))Object.defineProperty(globalThis,k,{configurable:true,value:v,writable:true})
  Object.defineProperty(globalThis,'navigator',{value:{webdriver:true},configurable:true})
  win.__QX_AUTOMATION__=true
  let attempted=0
  const forbid=()=>{attempted++;throw new Error('A desktop API was requested in the Node-only simulation')}
  win.Element.prototype.requestPointerLock=forbid
  doc.exitPointerLock=forbid
  globalThis.AudioContext=class {constructor(){forbid()}}
  const memory=new Map([['qingxiao:settings:1',JSON.stringify({mute:true,quality:'low'})]])
  globalThis.localStorage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,String(v))}
  win.localStorage=globalThis.localStorage
  const create=doc.createElement.bind(doc)
  doc.createElement=(name,...args)=>name==='canvas'?createCanvas(300,150):create(name,...args)
  const surfaces=new WeakMap()
  win.HTMLCanvasElement.prototype.getContext=function(type){
    assert.equal(type,'2d')
    if(!surfaces.has(this))surfaces.set(this,createCanvas(Number(this.getAttribute('width')||300),Number(this.getAttribute('height')||150)))
    return surfaces.get(this).getContext('2d')
  }
  win.HTMLElement.prototype.focus=()=>{}
  const instrument={
    name:'cpu-render-boundary',enforce:'pre',
    resolveId(id,from){
      if (id==='./Renderer'&&from?.endsWith('/core/Game.ts'))return '\0offline-renderer'
    },
    load(id){
      if(id!=='\0offline-renderer')return
      return `
        import * as T from 'three'
        export class Renderer {
          scene=new T.Scene()
          camera=new T.PerspectiveCamera(56,16/9,.065,1950)
          ambient=new T.HemisphereLight()
          sun=new T.DirectionalLight()
          fog=new T.FogExp2(0xb1e2da,.003)
          sunDir=new T.Vector3()
          gl={toneMappingExposure:1,domElement:{width:1280,height:720}}
          quality='low'
          autoScale=true
          scale=1
          setQuality(q){this.quality=q}
          warmup(){}
          resize(){}
          preflight(){}
          draw(){}
          dispose(){}
        }
      `
    }
  }
  const vite=await createServer({configFile:false,plugins:[instrument],optimizeDeps:{noDiscovery:true,include:[]},
    server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'error'})
  try {
    const load=name=>vite.ssrLoadModule('/src/'+name+'.ts')
    const {Game}=await load('core/Game')
    const surface=doc.querySelector('#view')
    const g=new Game(surface,{dispose(){},play:forbid})
    const frame=(n=1)=>{
      for(let i=0;i<n;i++){
        now+=50
        const callbacks=[...frameQueue.values()]
        frameQueue.clear()
        for(const fn of callbacks)fn(now)
      }
    }
    const ready=g.launch()
    await new Promise(resolve=>setImmediate(resolve))
    frame()
    await ready
    now=performance.now()+10
    frame(2)
    const dispatch=(where,type,data)=>where.dispatchEvent(Object.assign(new win.Event(type,{bubbles:true,cancelable:true}),data))
    const down=code=>code.startsWith('Mouse')?dispatch(surface,'mousedown',{button:+code.at(-1)}):dispatch(win,'keydown',{code})
    const up=code=>code.startsWith('Mouse')?dispatch(win,'mouseup',{button:+code.at(-1)}):dispatch(win,'keyup',{code})
    const press=code=>{down(code);up(code);frame(2)}
    const click=(cmd,selector='')=>{
      const el=doc.querySelector(selector+'[data-do="'+cmd+'"]')
      if(!el||el.hasAttribute('disabled'))throw new Error('Action unavailable in '+g.ui.mode+': '+cmd+'  '+g.ui.overlay.textContent.slice(-260))
      el.click();frame(2)
    }
    const until=(predicate,limit=175)=>{
      for(let n=0;n<limit;n++){if(predicate())return;frame()}
      if(!predicate())throw new Error('Timed out in '+g.ui.mode+' near '+g.interactions.near?.id+' at '+g.position.toArray().map(x=>x.toFixed(2))+' '+predicate.toString())
    }
    const finish=async()=>{
      g.dispose()
      await vite.close()
      assert.equal(attempted,0)
      console.log('Node-only simulation · native capture, release and audio-device attempts',attempted)
    }
    return {g,doc,win,load,frame,down,up,press,click,until,finish,memory}
  } catch(error){await vite.close();throw error}
}
