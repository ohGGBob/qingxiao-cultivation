import * as T from 'three'
import { Contact } from '../combat/DamageSystem'
import { CombatSystem } from '../combat/CombatSystem'
import { clamp, dist } from '../utils/math'
import { visible } from '../combat/TargetLock'
import { Physics } from '../core/Physics'
import './combat.css'

const moveNames={bite:'扑咬',maul:'怒砸',swing:'回旋',swipe:'横扫',throw:'幽焰',smash:'碎岩',quake:'裂地波',leap:'踏山',enrage:'妖力迸发'}
type NumberSlot={el:HTMLElement,life:number,max:number,origin:T.Vector3,dx:number,up:number}
export class CombatOverlay {
  readonly root=document.createElement('div')
  private boss:HTMLElement
  private bossHp:HTMLElement
  private bossRear:HTMLElement
  private bossTitle:HTMLElement
  private bossAct:HTMLElement
  private playerFlash:HTMLElement
  private charge:HTMLElement
  private cursor=0
  private lastCheck=0
  private labels:{root:HTMLElement,hp:HTMLElement,threat:HTMLElement,clear:boolean}[]=[]
  private numbers:NumberSlot[]=[]
  private world=new T.Vector3()
  private screen=new T.Vector3()
  visible=true
  constructor(parent:HTMLElement,private combat:CombatSystem,private physics:Physics) {
    const layer=this.root
    layer.className='battle'
    layer.innerHTML=`
      <div class="hit-glass"></div>
      <section class="boss-bar" style="visibility:hidden">
        <div class="boss-name"><span></span>裂山妖猿<span></span></div>
        <div class="boss-rank">第一相　·　守陵</div>
        <div class="boss-track"><i></i><b></b><em></em></div>
        <div class="boss-action"></div>
      </section>
      <div class="hold-meter" hidden><span>破 空</span><div><i></i></div></div>
    `
    this.boss=layer.querySelector('.boss-bar')!
    this.bossHp=layer.querySelector('.boss-track b')!
    this.bossRear=layer.querySelector('.boss-track i')!
    this.bossTitle=layer.querySelector('.boss-rank')!
    this.bossAct=layer.querySelector('.boss-action')!
    this.charge=layer.querySelector('.hold-meter')!
    this.playerFlash=layer.querySelector('.hit-glass')!
    for(const e of combat.enemies.list) {
      const el=document.createElement('div')
      el.className='enemy-label'
      el.innerHTML='<strong>'+e.spec.name+'</strong><div><i></i></div><span></span><em></em>'
      el.hidden=true
      layer.append(el)
      this.labels.push({root:el,hp:el.querySelector('i')!,threat:el.querySelector('span')!,clear:true})
    }
    for(let i=0;i<34;i++){
      const el=document.createElement('div')
      el.hidden=true;el.className='float-hit'
      layer.append(el)
      this.numbers.push({el,life:0,max:0,origin:new T.Vector3(),dx:0,up:0})
    }
    parent.append(layer)
  }
  contact(c:Contact) {
    const n=this.numbers[this.cursor++%this.numbers.length]
    n.origin.copy(c.point)
    n.origin.y+=c.target?c.target.spec.height*.79+c.target.airborne:1.61
    const el=n.el
    el.textContent=c.type==='dodge'?'闪避':(c.type==='heal'?'+':c.target?'':'−')+c.value
    el.className='float-hit '+c.type+(c.critical?' crit':'')
    el.hidden=false
    n.dx=(this.cursor%2?-1:1)*(16+Math.random()*47)
    n.up=36+Math.random()*33
    n.life=n.max=c.type==='array'?.64:.83
  }
  private project(p:T.Vector3,camera:T.PerspectiveCamera) {
    const s=this.screen.copy(p).project(camera)
    if(s.z>1||s.z<0||Math.abs(s.x)>1.04||Math.abs(s.y)>1.08)return false
    s.x=(.5+.5*s.x)*innerWidth
    s.y=(.5-.5*s.y)*innerHeight
    return true
  }
  update(dt:number,camera:T.PerspectiveCamera) {
    this.root.style.visibility=this.visible?'visible':'hidden'
    if(!this.visible)return
    const c=this.combat,p=c.body.position,b=c.enemies.boss,s=this.screen
    const showBoss=b.aggro || (!b.alive&&b.timer<1.67&&dist(b.pos,p)<46)
    this.boss.style.visibility=showBoss?'inherit':'hidden'
    if(showBoss){
      const ratio=clamp(b.hp/b.maxHp)
      const width='scaleX('+ratio+')'
      this.bossHp.style.transform=width;this.bossRear.style.transform=width
      const title=(b.echo?b.echo.name+'　·　':'')+(b.rage?'第二相　·　焚脉':'第一相　·　守陵')
      if(this.bossTitle.textContent!==title)this.bossTitle.textContent=title
      const action=b.attacking?moveNames[b.move]:''
      if (this.bossAct.textContent!==action)this.bossAct.textContent=action
      this.boss.classList.toggle('phase-two',b.rage)
    }
    this.playerFlash.style.opacity=String(c.damage.flash*3.74)
    this.charge.hidden=c.action!=='charge'
    if(!this.charge.hidden){
      this.charge.style.setProperty('--charge',String(c.charge))
      this.charge.classList.toggle('full',c.charge>=1)
    }
    this.lastCheck-=dt
    const check=this.lastCheck<=0
    if(check)this.lastCheck=.146
    for(const e of c.enemies.list) {
      const item=this.labels[e.id],el=item.root,locked=c.lock.locked===e
      if(!e.active||!e.alive||dist(e.pos,p)>31||e.boss&&!locked||Math.abs(e.pos.y-p.y)>16){el.hidden=true;continue}
      this.world.copy(e.pos);this.world.y+=e.spec.height*(e.boss?.69:1.19)+.28+e.airborne
      if(check)item.clear=visible(this.physics,camera.position,this.world,0,0,.044)
      if(!item.clear||!this.project(this.world,camera)) {el.hidden=true;continue}
      el.hidden=false
      el.classList.toggle('locked',locked)
      el.classList.toggle('boss-target',e.boss)
      el.style.transform='translate3d('+Math.round(s.x)+'px,'+Math.round(s.y)+'px,0) translate(-50%,-100%)'
      item.hp.style.transform='scaleX('+clamp(e.hp/e.maxHp)+')'
      const warning=e.attacking?moveNames[e.move]:e.state==='detect'?'！':''
      if(item.threat.textContent!==warning)item.threat.textContent=warning
    }
    for(const n of this.numbers) {
      if(n.life<=0)continue
      n.life-=dt
      if(n.life<=0||!this.project(n.origin,camera)){n.el.hidden=true;continue}
      n.el.hidden=false
      const u=1-n.life/n.max,v=1-(1-u)**2
      const scale=1+.37*Math.sin(Math.PI*clamp(u*3.9))-.117*v
      n.el.style.transform='translate3d('+Math.round(s.x+n.dx*v)+'px,'+Math.round(s.y-n.up*v)+'px,0) translate(-50%,-50%) scale('+scale+')'
      n.el.style.opacity=String(Math.min(1,(1-u)*3.75))
    }
  }
  clear(){
    this.boss.style.visibility='hidden'
    this.charge.hidden=true
    for(const n of this.numbers){n.life=0;n.el.hidden=true}
    for(const l of this.labels)l.root.hidden=true
  }
}
