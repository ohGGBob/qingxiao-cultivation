import { clamp } from '../utils/math'

/** Edge events are retained until the next fixed physics step. */
export class Input {
  // OS pointer capture is only for interactive players. Tests use key input
  // and canvas-local deltas without engaging the native pointer-lock API.
  private readonly allowCapture = !navigator.webdriver && Reflect.get(window,'__QX_AUTOMATION__')!==true
  private held = new Set<string>()
  private presses = new Set<string>()
  private releases = new Set<string>()
  private scope = new AbortController()
  private ignoreUntil = 0
  private lastX?: number
  private lastY?: number
  private active = false
  private lockWanted = false
  private edgeTurn=0
  captureMouse=false
  yaw = 0
  pitch = .155
  zoom = 5.45
  sensitivity = 1
  invertY = false
  onMenu = (_code: string) => {}
  onBlur = () => {}
  onGesture = () => {}
  constructor(public canvas: HTMLCanvasElement) {
    const opts = {signal: this.scope.signal}
    window.addEventListener('keydown', e => {
      if (e.metaKey || e.altKey || (!this.active && e.ctrlKey)) return
      const code = e.code
      if (code === 'Escape' || code === 'Tab' || code === 'KeyM' || code === 'KeyB' || code === 'KeyJ' || code === 'KeyP') {
        if (this.active) e.preventDefault()
        if (!e.repeat) this.onMenu(code)
        if (code==='Tab' && this.active) e.preventDefault()
        return
      }
      if (!this.active || e.repeat) return
      if (['Space','KeyW','KeyA','KeyS','KeyD','KeyR','KeyF','KeyE','KeyQ','ControlLeft','ControlRight','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(code)) e.preventDefault()
      this.down(code)
    },opts)
    window.addEventListener('keyup', e => this.up(e.code),opts)
    canvas.addEventListener('contextmenu', e=>e.preventDefault(),opts)
    canvas.addEventListener('mousedown', e => {
      if (!this.active) return
      this.onGesture()
      if (e.isTrusted && this.captureMouse && this.allowCapture && !this.locked) this.capture()
      if (e.button <= 2) {
        if(e.button===1)e.preventDefault()
        this.down('Mouse'+e.button)
      }
    },opts)
    window.addEventListener('mouseup', e => this.up('Mouse'+e.button),opts)
    window.addEventListener('mousemove', e => {
      const dx = this.locked ? e.movementX : e.clientX-(this.lastX ?? e.clientX)
      const dy = this.locked ? e.movementY : e.clientY-(this.lastY ?? e.clientY)
      this.lastX = e.clientX
      this.lastY = e.clientY
      if (!this.active || performance.now()<this.ignoreUntil) return
      if (!this.locked && !e.buttons && e.target!==this.canvas) return
      if(!this.locked && e.target===this.canvas) {
        const band=Math.min(32,window.innerWidth*.037)
        this.edgeTurn=clamp((e.clientX-window.innerWidth+band)/band)-clamp((band-e.clientX)/band)
      } else this.edgeTurn=0
      if (Math.abs(dx)>450 || Math.abs(dy)>450) return
      this.yaw += dx * .0026 * this.sensitivity
      this.pitch = clamp(this.pitch+dy*.00235*this.sensitivity*(this.invertY ? -1 : 1), -.94, 1.28)
    },opts)
    canvas.addEventListener('mouseleave',()=>{this.edgeTurn=0;this.lastX=this.lastY=undefined},opts)
    canvas.addEventListener('wheel',e=>{
      if (!this.active) return
      e.preventDefault()
      this.zoom = clamp(this.zoom+Math.sign(e.deltaY)*.48,2.1,10)
    },{...opts,passive:false})
    window.addEventListener('blur',()=>{
      this.clear()
      if(this.locked)document.exitPointerLock()
      if (this.active) this.onBlur()
    },opts)
    document.addEventListener('visibilitychange',()=>{
      if (document.hidden && this.active) this.onBlur()
    },opts)
    document.addEventListener('pointerlockchange',()=>{
      if(!this.allowCapture)return
      if (this.locked) {
        if (!this.active || !this.lockWanted) document.exitPointerLock()
        this.ignoreUntil = performance.now()+80
      } else if (this.active && this.lockWanted) {
        this.lockWanted = false
        this.onBlur()
      }
    },opts)
    document.addEventListener('pointerlockerror',()=>{ this.lockWanted = false },opts)
  }
  private down(code: string) {
    if (!this.held.has(code)) this.presses.add(code)
    this.held.add(code)
  }
  private up(code: string) {
    if (this.held.delete(code)) this.releases.add(code)
  }
  get locked() { return this.allowCapture && document.pointerLockElement === this.canvas }
  get enabled() { return this.active }
  capture() {
    if (!this.allowCapture || !this.captureMouse || this.locked || !this.active ||
      !this.canvas.requestPointerLock || document.hidden || !document.hasFocus() ||
      !navigator.userActivation?.isActive) return
    this.lockWanted = true
    try { this.canvas.requestPointerLock()?.catch(()=>{ this.lockWanted=false }) }
    catch { this.lockWanted=false }
  }
  setActive(enabled: boolean, capture = false) {
    this.active = enabled
    this.clear()
    if (!enabled) {
      this.lockWanted = false
      if (this.locked) document.exitPointerLock()
    } else {
      this.canvas.focus({preventScroll:true})
      if (capture && this.captureMouse && this.allowCapture) this.capture()
    }
  }
  heldKey(k: string) { return this.held.has(k) }
  pressed(k: string) { return this.presses.has(k) }
  released(k: string) { return this.releases.has(k) }
  axis(a: string,b: string) { return +this.heldKey(a)-+this.heldKey(b) }
  get sprint() { return this.heldKey('ShiftLeft') || this.heldKey('ShiftRight') }
  get ctrl() { return this.heldKey('ControlLeft') || this.heldKey('ControlRight') || this.heldKey('KeyC') }
  get dodge() { return this.pressed('ControlLeft') || this.pressed('ControlRight') || this.pressed('KeyC') }
  get lightPressed() { return this.pressed('Mouse0') || this.pressed('KeyK') }
  get lightHeld() { return this.heldKey('Mouse0') || this.heldKey('KeyK') }
  get heavyPressed() { return this.pressed('Mouse2') || this.pressed('KeyL') }
  get heavyHeld() { return this.heldKey('Mouse2') || this.heldKey('KeyL') }
  rotate(dt:number) {
    const arrows=this.axis('ArrowRight','ArrowLeft')
    this.yaw += (arrows || (this.locked?0:this.edgeTurn*this.sensitivity)) * 2.25 * dt
    this.pitch = clamp(this.pitch+this.axis('ArrowDown','ArrowUp')*1.45*dt,-.94,1.28)
  }
  endStep() { this.presses.clear(); this.releases.clear() }
  clear() { this.held.clear(); this.endStep(); this.lastX = this.lastY = undefined;this.edgeTurn=0 }
  dispose() { this.setActive(false); this.scope.abort() }
}
