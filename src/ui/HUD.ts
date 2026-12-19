import * as T from 'three'
import type { Game } from '../core/Game'
import { clamp } from '../utils/math'
import { mentorIds, mentors, questName } from '../data/quests'
import { region } from '../data/places'
import { vistas } from '../data/vistas'
import { skills } from '../data/skills'
import { clockText, icon, keycap } from './Art'
import { visible } from '../combat/TargetLock'
import { lamps, lampTitle } from '../data/lantern'

const assign=(el:HTMLElement,value:string)=>{if(el.textContent!==value)el.textContent=value}
export class HUD {
  readonly root=document.createElement('section')
  readonly elements:Record<string,HTMLElement>={}
  private projected=new T.Vector3()
  private cache=0
  private lastNear=''
  private game:Game

  private names:HTMLElement[]=[]
  private canSee:boolean[]=[]

  constructor(game:Game,parent:HTMLElement) {
    this.game=game
    this.root.className='hud'
    const skill=(id:'wave'|'array')=>`<div class="ability ${id}" data-bar="${id}">
      <div class="ability-face">${icon(id,35)}<i></i><strong data-bar="${id}Time"></strong></div>
      ${keycap(skills[id].key)}<span>${skills[id].name}</span></div>`
    this.root.innerHTML=`
      <div class="hud-place"><div class="mini-wrap"><canvas width="300" height="300" class="mini-map" aria-label="小地图"></canvas><div class="north">北</div><span>${keycap('M')}</span></div>
        <div class="hud-area"><strong data-bar="area"></strong><span data-bar="time"></span></div></div>
      <div class="hud-quest" data-bar="quest"><div>${icon('goal',25)}<b data-bar="objectiveName">${questName}</b>${keycap('J')}</div>
        <span data-bar="goal"></span><small data-bar="meters"></small></div>
      <div class="hud-shortcuts">
        <span>${icon('soul',21)} 修行 ${keycap('Tab')}</span>
        <span>${icon('bag',21)} 行囊 ${keycap('B')}</span>
        <span>${icon('pause',20)} ${keycap('Esc')}</span></div>
      <div class="vitals"><div class="realm-sigil">${icon('soul',39)}</div>
        <div class="vital-data"><div class="who"><b>沈行舟</b><span data-bar="realm"></span></div>
          <div class="life-track health"><i data-bar="hp"></i><small data-bar="hpN"></small></div>
          <div class="life-track qi"><i data-bar="qi"></i><small data-bar="qiN"></small></div>
        </div>
        <div class="elixirs"><span>${keycap('1')}回春丹 <b data-bar="health"></b></span>
          <span>${keycap('2')}清心丹 <b data-bar="mana"></b></span>
        </div></div>
      <div class="abilities" data-bar="abilities">
        <div class="short-dodge" data-bar="dodge">${icon('dodge',24)}${keycap('C')}</div>
        <div class="short-flight">${icon('flying',27)}${keycap('R')}</div>
        ${skill('wave')}${skill('array')}</div>
      <div class="fly-data" data-bar="fly" hidden><div>${icon('flying',38)}<b>御剑</b><span data-bar="speed"></span></div>
        <p>${keycap('Space')} 上升　${keycap('C')} 下降　${keycap('Shift')} 加速　${keycap('R')} 落地</p></div>
      <div class="interact" data-bar="interact" hidden>${keycap('F')}<strong data-bar="interactText"></strong>${icon('arrow',22)}</div>
      <div class="target-note" data-bar="target">${icon('goal',33)}<span data-bar="targetDist"></span></div>
      <div class="tutorial" data-bar="tutorial">${keycap('WASD')} 移动　${keycap('Shift')} 冲刺　${keycap('Space')} 跳跃　${keycap('R')} 御剑</div>
      <div class="practice-data" data-bar="practice" hidden></div>
      <div class="debug-fps" data-bar="fps" hidden></div>`
    for(const el of this.root.querySelectorAll<HTMLElement>('[data-bar]'))this.elements[el.dataset.bar!]=el
    for(const id of mentorIds){
      const el=document.createElement('div')
      el.className='mentor-name'
      el.innerHTML='<i></i><strong>'+mentors[id].name+'</strong><span>'+mentors[id].rank.split(' · ')[1]+'</span>'
      el.hidden=true;this.names.push(el);this.root.append(el)
    }
    parent.append(this.root)
  }
  update(dt:number) {
    const {game:g,elements:el}=this,b=g.body,p=g.position,c=g.combat,h=c.damage,adv=g.adventure,world=g.interactions,cam=g.render.camera
    const near=world.near
    const act=b.flight.active||!h.alive||b.dodge>0
    el.interact.hidden=!near||act
    if(near&&this.lastNear!==near.id){
      assign(el.interactText,(near.kind==='plant'?'采集 · ':near.kind==='chest'?'开启 · ':near.kind==='tablet'?'调查 · ':near.kind==='view'?'读碑 · ':'交谈 · ')+near.name)
      this.lastNear=near.id
    }
    const run=adv.lantern.state
    const target=adv.lantern.target??world.objective(p)
    const dTo=target?target.position.distanceTo(p):0
    el.target.hidden=!target||dTo<3.35||g.enemies.boss.aggro
    if(target&&!el.target.hidden){
      const k=this.projected.copy(target.position)
      k.y+=run?0:('kind' in target && target.kind==='npc')?3.38:2.09
      k.project(cam)
      let x=k.x,y=-k.y
      if(k.z>1 || k.z<0){ x=x>0?-2:2;y=.2 }
      const edge=Math.max(Math.abs(x)/.879,Math.abs(y)/.698,1)
      let u=(.5+x/edge*.5)*innerWidth,v=(.5+y/edge*.5)*innerHeight
      if(v>innerHeight*.717&&(u<innerWidth*.33||u>innerWidth*.667))v=innerHeight*.717
      if(u<Math.min(291,innerWidth*.25)&&v<innerHeight*.474)v=innerHeight*.51
      el.target.style.transform='translate3d('+Math.round(u)+'px,'+Math.round(v)+'px,0) translate(-50%,-50%)'
      assign(el.targetDist,Math.ceil(dTo)+' 米')
    }
    this.cache-=dt
    const refresh=this.cache<=0
    for(let j=0;j<this.names.length;j++){
      const person=world.people[mentorIds[j]],name=this.names[j],distance=person.position.distanceTo(p)
      if(distance>22||g.enemies.boss.aggro){name.hidden=true;continue}
      const k=this.projected.copy(person.position);k.y+=2.11
      if(refresh)this.canSee[j]=visible(g.physics,cam.position,k,0,0,.05)
      k.project(cam)
      name.hidden=!this.canSee[j]||k.z>1||k.z<0||Math.abs(k.y)>.96||Math.abs(k.x)>.95
      if(name.hidden)continue
      name.style.transform='translate3d('+Math.round((k.x+1)*innerWidth/2)+'px,'+Math.round((1-k.y)*innerHeight/2)+'px,0) translate(-50%,-100%)'
    }
    el.abilities.hidden=b.flight.active
    el.fly.hidden=!b.flight.active
    if(b.flight.active)assign(el.speed,Math.round(b.velocity.length())+' 米/秒　高度 '+Math.round(p.y)+' 米')
    el.dodge.style.opacity=b.cooldown>0?'.43':'1'
    el.hp.style.transform='scaleX('+clamp(h.hp/h.power.maxHp)+')'
    el.qi.style.transform='scaleX('+clamp(h.qi/h.power.maxQi)+')'
    for(const id of ['wave','array'] as const){
      const cd=c.cooldown[id]
      el[id].style.setProperty('--cd',(cd/c.durations[id]*360)+'deg')
      el[id].classList.toggle('wait',cd>0||h.qi<skills[id].cost)
      assign(el[id+'Time'],cd>0?cd.toFixed(1):'')
    }
    if(!refresh)return
    this.cache=.105
    assign(el.hpN,Math.ceil(h.hp)+' / '+h.power.maxHp)
    assign(el.qiN,Math.floor(h.qi)+' / '+h.power.maxQi)
    assign(el.realm,adv.cultivation.realm.name)
    assign(el.health,String(adv.cultivation.pack.count('health')))
    assign(el.mana,String(adv.cultivation.pack.count('mana')))
    const area=vistas.find(v=>Math.abs(p.x-v.x)<29&&Math.abs(p.z-v.z)<29)??region(p.x,p.y,p.z)
    assign(el.area,area.name)
    assign(el.time,'云岫山脉　'+clockText(g.world.day.hour))
    el.quest.hidden=!run&&((adv.journal.stage>=6&&adv.journal.track==='main')||g.enemies.boss.aggro)
    if(run&&target){
      const dy=Math.round(target.position.y-p.y)
      assign(el.objectiveName,lampTitle+'　'+run.gate+'/'+lamps.length)
      assign(el.goal,(Math.abs(dy)<4?'保持高度':dy>0?'升高 '+dy+' 米':'下降 '+(-dy)+' 米')+'　·　长按 T 对准')
      assign(el.meters,run.time.toFixed(1)+' 秒　　X 退出')
    } else {
      assign(el.objectiveName,adv.quests.objectiveName)
      assign(el.goal,adv.quests.instruction)
      assign(el.meters,target?Math.ceil(dTo)+' 米':'')
    }
    el.tutorial.hidden=!g.ui.settings.showHints||adv.elapsed>18||adv.journal.stage>0||!!near||b.flight.active||g.enemies.fighting||innerWidth<1030
    if(!el.fps.hidden)assign(el.fps,g.time.fps+' FPS　'+g.render.gl.domElement.width+' × '+g.render.gl.domElement.height)
    el.practice.hidden=!g.training.active||g.enemies.fighting
    if(!el.practice.hidden)assign(el.practice,'试剑木人　'+g.training.hits+' 击　合计 '+g.training.total+'　最高 '+g.training.best)
  }
}
