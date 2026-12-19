import { Input } from './Input'
import { Renderer } from './Renderer'
import { Time } from './Time'
import { CameraRig } from './Camera'
import { Physics } from './Physics'
import { World } from '../world/World'

import { CharacterModel } from '../characters/CharacterModel'
import { CharacterAnimation } from '../characters/CharacterAnimation'
import { CharacterController } from '../characters/CharacterController'
import { CombatSystem } from '../combat/CombatSystem'
import { Training } from '../combat/Training'
import { FlightEffects } from '../effects/FlightEffects'
import { CombatEffects } from '../effects/CombatEffects'
import { Contacts } from '../effects/Contacts'
import { CombatOverlay } from '../ui/CombatOverlay'
import { EnemyManager } from '../enemies/EnemyManager'
import { Adventure } from './Adventure'
import { Interaction } from '../quests/Interaction'
import { GameUI } from '../ui/GameUI'
import { AudioManager } from '../audio/AudioManager'
import { ScoreSource } from '../audio/ScoreSource'
import { LampGates } from '../effects/LampGates'

export class Game {
  readonly render:Renderer
  readonly input:Input
  readonly time = new Time()
  readonly world:World
  readonly physics:Physics
  readonly camera:CameraRig
  readonly body:CharacterController
  get position(){return this.body.position}
  readonly model=new CharacterModel()
  readonly animation=new CharacterAnimation(this.model)
  readonly combat:CombatSystem
  readonly training:Training
  readonly flightFx=new FlightEffects(this.model)
  readonly effects:CombatEffects
  readonly contacts:Contacts
  readonly battleUI:CombatOverlay
  readonly enemies:EnemyManager
  readonly adventure:Adventure
  readonly gates:LampGates
  readonly interactions:Interaction
  readonly ui:GameUI
  readonly audio:AudioManager
  private frame=0
  private readonly testFrameBudget=Reflect.get(window,'__QX_AUTOMATION__')===true?1000/22:0
  private lastFrame=0
  private lastMode=''
  private wasHidden=false
  private stopped=false
  onFailure:(err:unknown)=>void=err=>{throw err}
  constructor(canvas:HTMLCanvasElement,score:ScoreSource) {
    if(import.meta.env.DEV)performance.mark('qx:hero')
    this.render=new Renderer(canvas)
    if(import.meta.env.DEV)performance.mark('qx:webgl')
    this.world=new World(this.render)
    if(import.meta.env.DEV)performance.mark('qx:world')
    this.physics=this.world.physics
    this.contacts=new Contacts(this.physics)
    this.render.scene.add(this.contacts.mesh)
    this.body=new CharacterController(this.physics)
    this.combat=new CombatSystem(this.body,this.physics)
    this.effects=new CombatEffects(this.combat,this.model,this.physics)
    this.training=new Training(this.combat,this.physics,this.world.timber)
    this.training.onHit=(point,value,type,critical)=>this.combat.onContact({point,value,type,critical,target:null})
    this.combat.onContact=hit=>{this.effects.contact(hit);this.battleUI.contact(hit)}
    this.body.onEvent=event=>{
      if(event==='land'||event==='ripple'||event==='takeoff')this.effects.ground.ring(this.position,0x71feec,event==='takeoff'?2.08:1.27)
      if(event==='airStep'){
        const color=this.adventure.cultivation.realm.color
        this.effects.ground.ring(this.position,color,1.22,.367)
        this.effects.particles.burst(this.position,color,26,2.41,.098,.48,.09)
      }
    }
    this.enemies=this.combat.enemies
    this.input=new Input(canvas)
    this.camera=new CameraRig(this.render.camera,this.input,this.physics)
    this.combat.onShake=n=>this.camera.shake(n)
    this.render.scene.add(this.model.root,this.flightFx.group,this.enemies.group,this.effects.group,this.training.group)
    const parent=document.querySelector<HTMLElement>('#ui')!
    this.battleUI=new CombatOverlay(parent,this.combat,this.physics)
    this.adventure=new Adventure(this.combat,this.model,this.world.day,this.input)
    this.gates=new LampGates(this.adventure.lantern)
    this.render.scene.add(this.gates.group)
    this.interactions=new Interaction(this.physics,this.adventure.quests)
    if(import.meta.env.DEV)performance.mark('qx:actors')
    this.render.scene.add(this.interactions.group)
    this.interactions.wolfPoint.position=this.enemies.list[0].pos
    this.interactions.bossPoint.position=this.enemies.boss.pos
    this.ui=new GameUI(this,parent)
    if(import.meta.env.DEV)performance.mark('qx:map')
    this.audio=new AudioManager(this.ui.settings,score)
    this.audio.unavailable=()=>this.ui.notify('当前浏览器无法启动音频，游历可继续','bad')
    this.ui.onSettings=s=>this.audio.settingsChanged(s)
    this.input.onGesture=()=>this.audio.start()
    this.ui.onSound=event=>this.audio.ui(event)
    this.combat.onCue=(cue,dist)=>this.audio.cue(cue,dist)
    this.body.onStep=(fast,wet)=>{
      this.audio.step(fast,wet)
      if(wet){
        this.effects.ground.ring(this.position,0x78ebf3,fast?1.26:.78,.441)
        this.effects.particles.burst(this.position,0x86e7ff,fast?11:6,1.98,.068,.349,.83)
      }
    }
    const event=this.body.onEvent
    this.body.onEvent=e=>{event(e);this.audio.motion(e)}
    this.ui.title()
  }
  async launch() {
    await this.render.warmup()
    if(this.stopped)return
    if(import.meta.env.DEV)performance.mark('qx:shaders')
    this.prepareDraws()
    await new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()))
    if(import.meta.env.DEV)performance.mark('qx:ready')
    this.loop(performance.now())
    if(import.meta.env.DEV)performance.mark('qx:title')
  }
  private prepareDraws() {
    // ANGLE can defer its vertex layout and shadow variants until the first
    // actual draw. Exercise the spawn district and the guardian offscreen.
    const {interactions,render,enemies}=this
    const p=this.position,b=enemies.boss
    interactions.group.visible=enemies.group.visible=true
    interactions.update(0,0,p,1)
    this.animation.update(0,1,this.body)
    this.world.update(0,p)
    this.effects.ground.warn(b)
    b.active=true
    enemies.render(0,1)
    render.preflight(p,b.pos)
    this.effects.ground.clear()
    b.active=false
    enemies.group.visible=interactions.group.visible=false
    this.animation.reset()
  }
  resetView() {
    this.camera.reset();this.animation.reset()
    this.effects.clear();this.flightFx.clear();this.battleUI.clear()
    this.training.reset()
    this.model.root.visible=true
    this.time.reset()
  }
  private step=(dt:number)=>{
    const i=this.input
    if(!i.enabled) return
    if(this.combat.damage.hitStop>0){this.combat.damage.hitStop-=dt;return}
    i.rotate(dt)
    this.ui.step()
    if(!this.ui.playing){i.endStep();return}
    this.adventure.lantern.aim(dt)
    this.combat.update(dt,i)
    this.adventure.tick(dt)
    i.endStep()
  }
  private loop=(now:number)=>{
    if(this.stopped)return
    try { this.drawFrame(now) }
    catch(err) { this.onFailure(err) }
  }
  private drawFrame(now:number) {
    if(document.hidden) {
      this.wasHidden=true
      this.frame=requestAnimationFrame(this.loop)
      return
    }
    if(this.wasHidden){this.wasHidden=false;this.time.reset();this.lastFrame=0}
    const unfocused=typeof document.hasFocus==='function'&&!document.hasFocus()
    const menuFrame=this.ui.mode==='photo'?1000/50:this.ui.mode==='talk'||this.ui.mode==='story'||this.ui.mode==='title'?1000/35:1000/10
    const interval=Math.max(this.testFrameBudget,unfocused?1000:this.ui.playing||this.ui.mode==='ascend'?0:menuFrame)
    if(this.lastFrame && this.lastMode===this.ui.mode && now-this.lastFrame<interval-1) {
      this.frame=requestAnimationFrame(this.loop)
      return
    }
    this.lastFrame=now
    this.lastMode=this.ui.mode
    const real=this.time.tick(now,this.step)
    const dt=this.ui.live?real:0
    const pose=this.ui.mode==='ascend'?{pose:'breakthrough' as const,progress:this.ui.ascendProgress,drawn:false}:this.combat.pose
    this.animation.update(this.combat.damage.hitStop>0?0:dt,this.world.day.air.daylight.value,this.body,pose)
    this.model.light.flash.value=Math.min(.81,this.combat.damage.flash*4)
    this.flightFx.update(this.body,dt)
    this.effects.update(this.combat.damage.hitStop>0?0:dt)
    this.training.update(dt)
    this.enemies.render(this.adventure.elapsed,this.world.day.air.daylight.value)
    this.camera.arena=this.enemies.boss.aggro&&!this.body.flight.active
    this.camera.showArray=this.combat.array.active||this.combat.action==='array'
    this.camera.follow(this.position,dt,this.body.flight.blend,this.body.speed,this.combat.charge*.64)
    const ambient=this.ui.mode==='story'||this.ui.mode==='talk'?real:dt
    this.interactions.update(ambient,this.adventure.elapsed,this.position,this.world.day.air.daylight.value)
    this.ui.update(real)
    this.gates.update(this.body,this.model.root.visible)
    this.contacts.update(this.body,this.interactions,this.enemies,this.model.root.visible)
    this.audio.update(real,this.body,this.world.day.air.daylight.value,this.enemies.fighting,this.ui.playing)
    this.world.update(dt,this.position,ambient)
    this.battleUI.update(dt,this.render.camera)
    this.render.draw(this.ui.playing?dt:0,this.position)
    this.ui.photo.afterDraw()
    this.frame=requestAnimationFrame(this.loop)
  }
  halt(){
    if(this.stopped)return
    this.stopped=true
    cancelAnimationFrame(this.frame)
    this.input.dispose()
    this.ui.dispose()
    this.audio.dispose()
  }
  dispose() { this.halt(); this.interactions.dispose(); this.world.dispose(); this.render.dispose() }
}
