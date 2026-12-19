import './ui/style.css'
import { Game } from './core/Game'
import { ScoreSource } from './audio/ScoreSource'
import { showRecovery } from './ui/Recovery'

declare global { interface Window { __game?: Game } }
const boot = document.querySelector<HTMLElement>('#boot')!
const canvas = document.querySelector<HTMLCanvasElement>('#view')!
let current:Game|undefined
const scope=new AbortController()
canvas.addEventListener('webglcontextlost', e=>{
  e.preventDefault()
  showRecovery(boot,current,'显卡中断了三维渲染，游戏已暂停。')
},{signal:scope.signal})
const score=new ScoreSource()
const nextFrame=()=>new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()))
const status=boot.querySelector('small')!
async function enter(){
  try {
    status.textContent='铺展云岫山图'
    await nextFrame();await nextFrame()
    if(import.meta.env.DEV)performance.mark('qx:begin')
    if(boot.dataset.recovery)return
    const game=current=new Game(canvas,score)
    game.onFailure=err=>{
      showRecovery(boot,game,'运行中断，已停止接收游戏操作。')
      console.error(err)
    }
    status.textContent='点亮山门灯火'
    await nextFrame();await nextFrame()
    const fonts=document.fonts
    await Promise.all([game.launch(),Promise.allSettled([
      fonts?.load?.('bold 24px "STKaiti"','裂山妖猿第一相守陵第二相焚脉重击'),
      fonts?.load?.('bold 16px "Noto Serif SC"','顾长老青岚山异动青霄问道生命修行行囊游历')
    ])])
    if(boot.dataset.recovery)return
    if(import.meta.env.DEV) window.__game=game
    boot.hidden=true
    document.documentElement.dataset.ready='true'
    if (import.meta.hot) import.meta.hot.dispose(()=>{scope.abort();game.dispose()})
  } catch (err) {
    score.dispose()
    console.error(err)
    showRecovery(boot,current,'未能进入山门，请确认浏览器支持并已启用 WebGL 2 和硬件加速。')
  }
}
void enter()
