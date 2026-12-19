import * as T from 'three'
import type { Game } from '../core/Game'
import { Snapshot, SaveSlot, slotNames, parseSave } from '../core/SaveStore'
import { guideMenu, settingsMenu, saveMenu, pauseMenu } from './Menu'
import { Opening, opening } from './Opening'
import { getSettings, saveSettings, defaults, Settings } from '../core/Settings'
import './title.css'
import { Result } from '../cultivation/Inventory'
import { Item, items, Medicine, Pill, Relic, rewardString } from '../data/items'
import { Technique } from '../data/skills'
import { Mentor, mainStory } from '../data/quests'
import { region, places } from '../data/places'
import { vistas } from '../data/vistas'
import { realms } from '../data/realms'
import { clamp } from '../utils/math'
import { button, closeButton } from './Art'
import { Books, Chapter, chapterIds } from './Books'
import { cacheNote, dialogue, shop, tablet, viewNote, lampNote } from './Dialogue'
import { lamps } from '../data/lantern'
import { HUD } from './HUD'
import { MapUI } from './MapUI'
import { Photo } from './Photo'
import { requestDownload } from './Download'
import { trialMenu } from './TrialMenu'
import './screens.css'
import './dialogue.css'
import './hud.css'

export type Mode='title'|'guide'|'settings'|'play'|'book'|'talk'|'shop'|'story'|'pause'|'saves'|'defeat'|'ascend'|'confirm'|'rest'|'photo'
export class GameUI {
  readonly hud:HUD
  readonly books:Books
  readonly map:MapUI
  readonly photo:Photo
  readonly settings=getSettings()
  readonly opening:Opening
  onSettings=(_s:Settings)=>{}
  readonly overlay=document.createElement('div')
  readonly toasts=document.createElement('div')
  mode:Mode='play'
  chapter:Chapter='growth'
  speaker?:Mentor
  currentTrade:'buy'|'sell'='buy'
  product:Item='dew'
  private scope=new AbortController()
  private elapsed=0
  private lastPause=0
  private cameraTarget=new T.Vector3()
  private at=new T.Vector3()
  private confirmAction=()=>{}
  private dismiss=()=>this.play()

  private lastExplore=''
  private toastQueue:{el:HTMLElement,expiry:number}[]=[]
  private visibleAfterDefeat=false
  private saveNotice=0
  private zenith=0
  private noteUntil=0

  onSound=(_sound:'accept'|'close'|'alert'|'ascend'|'collect'|'reward'|'brew')=>{}
  constructor(readonly g:Game,private parent:HTMLElement) {
    this.opening=new Opening(g)
    this.photo=new Photo(g,text=>this.notify(text))
    this.books=new Books(g.adventure)
    this.hud=new HUD(g,parent)
    this.map=new MapUI(g,this.hud.root.querySelector('.mini-map')!)
    this.overlay.className='overlay';this.overlay.hidden=true
    this.toasts.className='toasts'
    this.toasts.setAttribute('role','status')
    this.toasts.setAttribute('aria-live','polite')
    parent.append(this.overlay,this.toasts)
    const opts={signal:this.scope.signal}
    this.overlay.addEventListener('change',e=>{
      const field=e.target as HTMLInputElement
      if(field.id==='bring-save'&&field.files?.[0])void this.importFile(field.files[0])
    },opts)
    this.overlay.addEventListener('input',e=>{
      const field=e.target as HTMLInputElement|HTMLSelectElement
      const k=field.dataset.key
      if(!k)return
      const s=this.settings
      if(k==='quality'&&(field.value==='high'||field.value==='medium'||field.value==='low'))s.quality=field.value
      else if((k==='mute'||k==='shake'||k==='invertY'||k==='captureMouse'||k==='showHints'||k==='autoScale'||k==='fps')&&field instanceof HTMLInputElement)s[k]=field.checked
      else if(k==='sensitivity'||k==='volume'||k==='sound'||k==='music'||k==='ambience') {
        s[k]=Number(field.value)/100
        const display=field.parentElement?.querySelector('output')
        if(display)display.textContent=field.value+'%'
      }
      this.applySettings()
      if(!saveSettings(s))this.notify('设置仅在本次游历生效','bad')
    },opts)
    this.overlay.addEventListener('click',e=>{
      g.input.onGesture()
      const target=e.target as HTMLElement
      if(target.id==='atlas'){
        this.map.click(e,target as HTMLCanvasElement)
        this.book('map')
        return
      }
      const btn=(e.target as HTMLElement).closest<HTMLButtonElement>('[data-do]')
      if(btn&&!btn.disabled)this.handle(btn.dataset.do!)
    },opts)
    window.addEventListener('keydown',e=>{
      if(this.mode==='play'||e.altKey||e.metaKey||e.ctrlKey||e.isComposing)return
      if(e.code==='ArrowDown'||e.code==='ArrowUp'){
        const active=document.activeElement
        if(active?.tagName==='SELECT'||(active as HTMLInputElement|null)?.type==='range')return
        const choices=Array.from(this.overlay.querySelectorAll<HTMLElement>(
          'button:not([disabled]):not(.close-btn), input:not([hidden]):not([disabled]), select:not([disabled])'
        ))
        if(choices.length){
          e.preventDefault()
          const index=choices.findIndex(el=>el===active)
          const next=e.code==='ArrowDown'?index+1:index<=0?choices.length-1:index-1
          const target=choices[next%choices.length]
          target.focus({preventScroll:true})
          target.scrollIntoView?.({block:'nearest',inline:'nearest'})
        }
        return
      }
      if(e.repeat)return
      if(this.mode==='title'&&e.code==='Enter'&&document.activeElement?.tagName!=='BUTTON'){
        e.preventDefault()
        g.input.onGesture()
        this.overlay.querySelector<HTMLButtonElement>('.start-game')?.click()
      }
      if(e.code==='KeyF'&&(this.mode==='talk'||this.mode==='story')){
        e.preventDefault()
        this.overlay.querySelector<HTMLButtonElement>('button.choice,button.primary')?.click()
      }
    },opts)
    g.input.onMenu=code=>this.hotkey(code)
    g.input.onBlur=()=>{
      if(this.mode==='play'&&g.combat.damage.alive) {
        this.lastPause=performance.now()
        if(g.adventure.running)this.flush()
        this.pause()
      }
    }
    g.combat.onTip=text=>this.notify(text)
    const a=g.adventure
    a.quests.onReward=(name,r)=>this.notify(name+'　'+rewardString(r),'prize')
    a.quests.onStage=(stage,r)=>{
      this.notify('青岚山异动 · '+mainStory[stage].heading,'chapter')
      if(Object.keys(r).length)this.notify(rewardString(r),'prize')
      this.onSound('reward')
    }
    a.cultivation.onBreakthrough=(_from,to)=>this.ascend(to)
    a.trial.onFinish=text=>this.notify(text,'chapter')
    a.lantern.onPass=(index,done,best,seconds)=>{
      const origin=lamps[index].position
      g.effects.particles.burst(origin,0xffd588,done?96:38,4.2,.14,.84,.68)
      g.effects.illuminate(g.position,0xffbc51,done?29:12)
      this.onSound(done?'reward':'collect')
      if(done)this.notify('长明灯已送达　'+seconds.toFixed(1)+' 秒'+(best?'　新纪录':'')+'　·　脚下是望月台','chapter')
    }
    a.lantern.onLeave=()=>this.notify('灯火已送回宗门，可再向周师兄领灯')
    a.onSaved=(success,text)=>{
      if(!success&&performance.now()>this.saveNotice){this.notify(text,'bad');this.saveNotice=performance.now()+60000}
    }
    const contact=g.combat.onContact
    g.combat.onContact=e=>{contact(e);if(e.target&&!e.target.alive)this.onSound('reward')}
    const prior=g.body.onEvent
    g.body.onEvent=e=>{
      prior(e)
      if(e==='blocked')this.notify('头顶空间不足，请到开阔处起飞')
      if(e==='altitude')this.notify('已至云霄之巅')
    }
    window.addEventListener('pagehide',()=>{if(a.running&&g.combat.damage.alive)a.save('auto')},opts)
    this.applySettings()
  }
  private applySettings(){
    const g=this.g,s=this.settings
    g.input.invertY=s.invertY;g.input.sensitivity=s.sensitivity
    g.input.captureMouse=s.captureMouse
    g.camera.shakeEnabled=s.shake
    g.render.autoScale=s.autoScale
    if(g.render.quality!==s.quality)g.render.setQuality(s.quality)
    if(!s.autoScale&&g.render.scale!==1){g.render.scale=1;g.render.resize()}
    this.hud.elements.fps.hidden=!s.fps
    this.onSettings(s)
  }
  title() {
    this.g.adventure.running=false
    this.g.adventure.lantern.restore()
    this.opening.enter()
    this.show('title',opening(this.g.adventure.saves.latest()))
  }
  get playing(){return this.mode==='play'}
  get live(){return this.mode==='play'||this.mode==='ascend'||this.g.world.opening}
  notify(text:string,tone='') {
    if(!text)return
    const el=document.createElement('div')
    el.className='toast '+tone;el.textContent=text
    this.toasts.append(el)
    this.toastQueue.push({el,expiry:performance.now()+(tone==='chapter'?4750:3310)})
    const count=this.mode==='play'?3:1
    while(this.toastQueue.length>count)this.toastQueue.shift()!.el.remove()
  }
  private clearNotes(){
    for(const t of this.toastQueue)t.el.remove()
    this.toastQueue.length=0
  }
  private flush() {
    const a=this.g.adventure
    if(a.running&&this.g.combat.damage.alive){
      const res=a.save('auto')
      if(!res.ok)this.notify(res.text,'bad')
    }
  }
  start(snapshot?:Snapshot,capture=false) {
    const g=this.g
    this.opening.leave()
    g.adventure.load(snapshot)
    this.clearNotes()
    g.resetView()
    this.visibleAfterDefeat=false
    this.lastExplore=''
    this.play(capture)
  }
  private show(mode:Mode,html:string) {
    const g=this.g
    if(this.mode==='talk'&&mode!=='talk'&&this.speaker)g.interactions.people[this.speaker].ani.silence()
    if(this.mode==='photo'&&mode!=='photo')this.photo.close()
    if(mode!==this.mode && mode!=='play')this.clearNotes()
    this.elapsed=0
    this.mode=mode
    this.overlay.className='overlay mode-'+mode
    this.overlay.innerHTML=html
    this.overlay.hidden=mode==='play'
    this.hud.root.hidden=mode!=='play'
    g.battleUI.visible=mode==='play'
    if(mode!=='play') {
      g.input.setActive(false)
      g.combat.interrupt()
    }
    this.parent.dataset.mode=mode
  }
  play(capture=true) {
    if(document.hidden || (typeof document.hasFocus==='function'&&!document.hasFocus())) {
      this.flush();this.speaker=undefined
      this.g.model.root.visible=true
      this.pause()
      return
    }
    this.show('play','')
    this.speaker=undefined
    this.g.input.setActive(true,capture)
    this.g.camera.reset()
    this.g.model.root.visible=true
  }
  pause() {
    this.show('pause',pauseMenu(this.g.adventure))
  }
  private saveMenu() { this.show('saves',saveMenu(this.g.adventure)) }
  private async importFile(file:File) {
    const picker=this.overlay.querySelector('#bring-save')
    const stillOpen=()=>this.mode==='saves'&&picker===this.overlay.querySelector('#bring-save')
    try{
      if(file.size>256000)throw new Error('文件过大')
      const save=parseSave(await file.text())
      if(!stillOpen())return
      if(!save)throw new Error('不支持的格式')
      const g=save.growth
      const summary=realms[g.realm].name+'，修为 '+g.xp+'，'+mainStory[save.journal.stage].heading+'。'
      this.ask('导入并继续游历',summary+'将替换自动存档，手动档位不变。',()=>{
        this.start(save,true)
        const res=this.g.adventure.save('auto')
        if(res.ok)this.notify('已导入进度 · '+realms[g.realm].name,'prize')
        else this.notify('本次导入仅在当前页面有效。请在离开前导出当前进度。','bad')
      },()=>this.saveMenu())
    }catch{
      if(!stillOpen())return
      this.saveMenu();this.notify('文件不符合青霄问道存档格式，已保留当前进度','bad')
    }
  }
  private exportFile(slot:SaveSlot|'current'){
    const a=this.g.adventure
    if(slot==='current'&&(!a.running||!this.g.combat.damage.alive))return
    const s=slot==='current'?a.capture():a.saves.read(slot)
    if(!s){this.notify('此档位没有可导出的进度','bad');return}
    const name=slot==='current'?'当前进度':slotNames[slot]
    try{
      const file=new Blob([a.saves.serialize(s)],{type:'application/json'})
      requestDownload(file,'青霄问道-'+name+'-'+s.when+'.json')
      this.notify('已生成存档，请查看浏览器下载记录','prize')
    }catch{
      this.notify('无法导出这份存档，请检查下载权限','bad')
    }
  }
  private result(value:Result,quiet=false) {
    if(!quiet||!value.ok)this.notify(value.text,value.ok?'prize':'bad')
    if(value.ok) {this.onSound('accept');this.flush()}
    return value.ok
  }
  private ask(title:string,description:string,action:()=>void,back:()=>void) {
    this.confirmAction=action;this.dismiss=back
    this.show('confirm',`<div class="paper confirm-card"><h2>${title}</h2><p>${description}</p><div class="book-actions">
      ${button('cancel','取消')}${button('yes','确定','primary')}</div></div>`)
  }
  private close() {
    if(this.mode==='ascend'||this.mode==='defeat')return
    if(this.mode==='confirm'){this.dismiss();return}
    if(!this.g.adventure.running){this.title();return}
    if(this.mode==='saves'||this.mode==='settings'||this.mode==='guide'||this.mode==='rest'){this.pause();return}
    this.play()
  }
  private hotkey(code:string) {
    if(this.mode==='title')return
    if(!this.g.combat.damage.alive||this.mode==='ascend'||this.mode==='defeat')return
    if(code==='KeyP'){
      if(this.playing)this.enterPhoto()
      else if(this.mode==='photo')this.play()
      return
    }
    if(code==='Escape') {
      if(performance.now()-this.lastPause<244)return
      if(this.playing)this.pause()
      else this.close()
      return
    }
    const page=code==='KeyM'?'map':code==='KeyB'?'bag':code==='KeyJ'?'journal':code==='Tab'?'growth':undefined
    if(page&&(this.mode==='play'||this.mode==='book')){
      if(this.mode==='book'&&(this.chapter===page||code==='Tab'))this.play()
      else this.book(page)
    }
  }
  private book(chapter:Chapter) {
    this.chapter=chapter
    this.show('book',this.books.page(chapter))
    if(chapter==='map'){
      const page=this.overlay.querySelector<HTMLElement>('.book-page')!
      page.innerHTML=this.map.markup()
      this.map.draw(page.querySelector('canvas')!)
    }
  }
  private enterPhoto(){
    this.show('photo',this.photo.markup())
    this.photo.open(this.overlay)
  }
  private talk(who:Mentor,part?:string) {
    this.speaker=who
    this.show('talk',dialogue(this.g.adventure,who,part))
    this.g.interactions.people[who].ani.speak(this.overlay.querySelector('.talk-copy p')?.textContent?.length??32)
  }
  private trade(){ this.show('shop',shop(this.g.adventure,this.currentTrade,this.product)) }
  private ascend(to:number) {
    const g=this.g
    this.clearNotes()
    this.zenith=to
    this.show('ascend',`<div class="break-copy"><span>灵台澄澈　·　道心初成</span><h2>${realms[to].name}</h2><p>${realms[to].art}　${realms[to].effect}</p></div>`)
    g.effects.clear()
    g.effects.ground.ring(g.position,realms[to].color,4.61,1.53)
    g.effects.illuminate(g.position,realms[to].color,36)
    this.noteUntil=0
    this.onSound('ascend')
  }
  private handle(command:string) {
    const [verb,id,amount]=command.split('-')
    const g=this.g,a=g.adventure,c=a.cultivation,q=a.quests
    this.onSound(verb==='close'?'close':'accept')
    if(verb==='continue'){
      const snapshot=a.saves.latest()
      if(snapshot)this.start(snapshot,true)
      else this.notify('没有可用存档','bad')
      return
    }
    if(verb==='begin'){
      if(a.saves.latest())this.ask('另启新程','新进度将替换自动存档。已有的三个手动存档会保留。',()=>{this.start(undefined,true);this.flush()},()=>this.title())
      else this.start(undefined,true)
      return
    }
    if(verb==='title'){
      const res=a.save('auto')
      if(res.ok)this.title()
      else this.ask('未能保存',res.text+'。仍要回到标题吗？',()=>this.title(),()=>this.pause())
      return
    }
    if(verb==='guide'){this.show('guide',guideMenu());return}
    if(verb==='reread'){this.show('story',tablet(true));return}
    if(verb==='lamps'){this.show('story',lampNote(a));return}
    if(verb==='launch'){
      const res=a.lantern.start()
      if(!res.ok){this.notify(res.text,'bad');return}
      g.resetView();this.play()
      this.notify(res.text,'chapter');this.flush();return
    }
    if(verb==='trial'){
      const res=a.trial.start(Number(id))
      if(!res.ok){this.notify(res.text,'bad');return}
      g.input.yaw=0;g.input.pitch=.14
      g.resetView();this.play()
      this.notify(res.text,'chapter');this.flush()
      return
    }
    if(verb==='photo'){if(id)this.photo.action(id);else this.enterPhoto();return}
    if(verb==='settings'){this.show('settings',settingsMenu(this.settings));return}
    if(verb==='defaults'){
      Object.assign(this.settings,defaults);saveSettings(this.settings);this.applySettings()
      this.show('settings',settingsMenu(this.settings));return
    }
    if(verb==='rest'){
      if(g.enemies.fighting||!g.body.grounded){this.notify('请在安全地点落地后调息','bad');return}
      this.show('rest',`<section class="paper pause-panel">${closeButton()}<span class="eyebrow">暂驻此地</span><h2>调息</h2>
        <p>择时醒转，恢复气血与灵力。</p>${[['6.2','晨曦'],['12','午时'],['18.1','落霞'],['22.6','星夜']].map(([t,label])=>button('hour-'+t,label,'wide')).join('')}</section>`)
      return
    }
    if(verb==='hour'){
      g.world.day.hour=Number(id);g.world.day.tick(0)
      const h=g.combat.damage
      h.restore(h.power.maxHp,h.power.maxQi)
      this.play();this.flush();return
    }
    if(verb==='close'||verb==='resume'){this.close();return}
    if(verb==='yes'){this.confirmAction();return}
    if(verb==='cancel'){this.dismiss();return}
    if(chapterIds.includes(verb as Chapter)){this.book(verb as Chapter);return}
    if(verb==='item'){this.books.selected=id as Item;this.book('bag');return}
    if(verb==='recipe'){this.books.recipe=id as Pill;this.book('alchemy');return}
    if(verb==='speak'){this.talk(id as Mentor,amount);return}
    if(verb==='trade'&&!id){this.currentTrade='buy';this.product='dew';this.trade();return}
    if(verb==='buy'||verb==='sell'){this.currentTrade=verb;this.product='dew';this.trade();return}
    if(verb==='choose'){this.product=id as Item;this.trade();return}
    if(verb==='trade'){this.result(c.trade(id as Item,this.currentTrade,Number(amount)));this.trade();return}
    if(verb==='accept'||verb==='report'||verb==='side'||verb==='submit'||verb==='read'){
      const res=verb==='accept'?q.accept():verb==='report'?q.report():verb==='side'?q.signUp(Number(id) as 0|1):verb==='submit'?q.submit(Number(id) as 0|1):q.inspect()
      if(this.result(res,verb==='accept'||verb==='report'))this.play()
      return
    }
    if(verb==='drink'||verb==='equip'||verb==='study'||verb==='upgrade'||verb==='brew') {
      const res=verb==='drink'?c.drink(id as Medicine):verb==='equip'?c.equip(id as Relic):verb==='study'?c.study(Number(id)):verb==='upgrade'?c.upgrade(id as Technique):c.brew(id as Pill)
      if(this.result(res)&&verb==='brew')this.onSound('brew')
      this.book(verb==='study'?'manuals':this.chapter)
      return
    }
    if(verb==='attune') {
      const set=()=>{this.result(c.attune(Number(id)));this.book('growth')}
      if(c.data.attuned)this.ask('重新感应灵根','将消耗 24 枚灵石，已修炼的功法和境界保持不变。',set,()=>this.book('growth'))
      else set()
      return
    }
    if(verb==='ascend'){
      if(!g.body.grounded||g.enemies.fighting){this.notify('请于安全地带落地后突破','bad');return}
      const gate=c.realm.gate
      if(!gate)return
      this.ask('突破至'+c.next!.name,'消耗 '+gate.xp+' 修为、'+gate.stones+' 灵石与一枚'+items[gate.pill].name+'。突破后恢复全部气血和灵力。',()=>{
        const res=c.breakthrough()
        if(!this.result(res,true))this.book('growth')
      },()=>this.book('growth'))
      return
    }
    if(verb==='site'){this.map.selected=id;this.book('map');return}
    if(verb==='observe'){
      const site=vistas.find(s=>s.id===id)
      if(!site)return
      if(this.result(q.observe(site),true)){
        this.play()
        this.g.effects.ground.ring(g.position,0xffdf96,3.79,.92)
        this.onSound('reward')
      }
      return
    }
    if(verb==='track'&&(id==='training'||id==='medicine'||id==='main'||id==='pin')) {
      q.follow(id);this.play();return
    }
    if(verb==='mark') {
      const p=[...places,...vistas].find(p=>p.id===id)
      if(p)this.map.pinPoint(p.x,p.z,p.id)
      this.play();return
    }
    if(verb==='unmark'){q.mark();this.book('map');return}
    if(verb==='teleport'){
      const dest=this.map.destination(id)
      if(!dest)return
      g.body.place(...dest);g.input.yaw=0;g.input.pitch=.17
      g.combat.endEncounter();g.resetView();this.play()
      this.flush()
      return
    }
    if(verb==='saves'){this.saveMenu();return}
    if(verb==='export'){this.exportFile(id as SaveSlot|'current');return}
    if(verb==='import'){this.overlay.querySelector<HTMLInputElement>('#bring-save')?.click();return}
    if(verb==='write'){
      const slot=id as SaveSlot
      const write=()=>{const res=a.save(slot);this.notify(res.text,res.ok?'prize':'bad');this.saveMenu()}
      if(a.saves.read(slot))this.ask('覆盖'+slotNames[slot],'将用当前游历进度替换此存档。',write,()=>this.saveMenu())
      else write()
      return
    }
    if(verb==='load'){
      const snap=a.saves.read(id as SaveSlot)
      if(snap&&!a.running)this.start(snap,true)
      else if(snap)this.ask('读取'+slotNames[id as SaveSlot],'未保存的进度会丢失。',()=>this.start(snap,true),()=>this.saveMenu())
      else this.notify('无法读取该存档','bad')
      return
    }
    if(verb==='revive') {
      a.revive();g.resetView();this.visibleAfterDefeat=false;this.play();this.flush()
    }
  }
  private interact() {
    const g=this.g,o=g.interactions.near,q=g.adventure.quests
    if(!o||!g.combat.damage.alive||g.body.dodge>0)return
    if(g.body.flight.active){this.notify('按 R 落地后交互');return}
    if(o.kind==='npc')this.talk(o.who)
    if(o.kind==='tablet')this.show('story',q.log.stage===6?trialMenu(g.adventure):tablet(q.log.inspected))
    if(o.kind==='view')this.show('story',viewNote(o.site,q.log.seen.includes(o.id),q.log.seen.length))
    if(o.kind==='plant') {
      if(this.result(q.collect(o.id,o.type,o.type==='dew'?98:149),true)){
        o.available=false;o.root.visible=false
        g.effects.particles.burst(o.position,0x9effd7,26,2.41,.147,.74,1.17)
        this.onSound('collect')
      }
    }
    if(o.kind==='chest'){
      if(this.result(q.open(o.id,o.data.reward),true)){
        o.available=false;o.opened=.033
        g.effects.particles.burst(o.position,0xffcd77,61,3.16,.156,.74,1.19)
        this.show('story',cacheNote(o.data))
      }
    }
  }
  step() {
    const g=this.g,{input:i,adventure:a}=g
    if(!g.combat.damage.alive)return
    if(i.pressed('KeyF'))this.interact()
    if(i.pressed('Digit1'))this.result(a.cultivation.drink('health'))
    if(i.pressed('Digit2'))this.result(a.cultivation.drink('mana'))
  }
  private updateCamera() {
    const g=this.g,cam=g.render.camera,who=this.speaker
    if(g.world.opening)return
    if(this.mode==='photo'){this.photo.update();return}
    if(who&&(this.mode==='talk'||this.mode==='shop')) {
      const o=g.interactions.people[who],p=o.position,yaw=-o.root.rotation.y
      g.model.root.visible=false
      const s=Math.sin(yaw),c=Math.cos(yaw)
      const offset=clamp(innerWidth/innerHeight*.197,.22,.48)
      const height=1.05+(o.root.scale.y-1)*1.27
      this.at.set(p.x+s*2.58-c*.34,p.y+height+.383,p.z-c*2.58-s*.34)
      this.cameraTarget.set(p.x-c*offset,p.y+height+.241,p.z-s*offset)
      g.render.focalDistance=2.52
      cam.fov=36;cam.position.copy(this.at);cam.lookAt(this.cameraTarget)
      cam.updateProjectionMatrix();cam.updateMatrixWorld()
    }
  }
  update(dt:number) {
    const g=this.g,a=g.adventure,p=g.position
    g.render.focalDistance=0
    if(g.world.opening)this.opening.camera(dt)
    this.elapsed+=dt
    while(this.toastQueue.length&&this.toastQueue[0].expiry<performance.now())this.toastQueue.shift()!.el.remove()
    if(this.playing){
      const area=region(p.x,p.y,p.z)
      if(area.id!==this.lastExplore&&!g.body.flight.active&&g.body.grounded){
        this.lastExplore=area.id
        if(area.id!=='range' && a.quests.discover(area.id))this.notify('初至 '+area.name+'　·　'+area.title,'chapter')
      }
      if(!g.combat.damage.alive && g.combat.damage.defeat>1.47&&!this.visibleAfterDefeat){
        this.visibleAfterDefeat=true
        this.show('defeat',`<section class="fallen"><h2>魂归青岚</h2><p>此行所得已保留，回宗调息后可再下山。</p>${button('revive','回宗复苏','primary wide')}</section>`)
      }
      this.hud.update(dt);this.map.update(dt)
    } else {
      this.updateCamera()
      if(this.mode==='ascend') {
        if(this.elapsed>=this.noteUntil) {
          this.noteUntil=this.elapsed+.283
          g.effects.ground.ring(p,realms[this.zenith].color,3.6+this.elapsed,.91)
          g.effects.particles.burst(p,realms[this.zenith].color,38,2.83,.092,1.29,1.65)
          g.effects.illuminate(p,realms[this.zenith].color,17.1)
        }
        if(this.elapsed>2.66)this.play(false)
      }
    }
  }
  get ascendProgress(){return this.mode==='ascend'?clamp(this.elapsed/2.66):0}
  dispose() { this.photo.close();this.scope.abort() }
}
