import * as T from 'three'
import type { Game } from '../core/Game'
import { Snapshot } from '../core/SaveStore'
import { mainStory } from '../data/quests'
import { realms } from '../data/realms'
import { button, icon, minutes } from './Art'
import { clamp } from '../utils/math'

const scroll=`<svg width="112" height="16" viewBox="0 0 112 16" fill="none" stroke="currentColor" aria-hidden="true">
  <path d="M1 8H106 M35 11H67L75 5H90L99 8 M44 5H56L63 10H82L89 6 M97 8L103 3 111 8 103 13Z"/>
</svg>`
export function opening(snapshot:Snapshot|null) {
  const resumed=snapshot!==null
  const detail=resumed?realms[snapshot.growth.realm].name+'　·　'+mainStory[snapshot.journal.stage].heading+'　'+minutes(snapshot.playtime):''
  return `<section class="opening">
    <div class="title-side">
      <div class="wordmark">
        <div class="title-overline">${scroll}<span>云岫山脉</span>${scroll}</div>
        <h1 aria-label="青霄问道"><span>青</span><span>霄</span><span>问</span><span>道</span><i>青岚</i></h1>
        <svg class="title-sword" viewBox="0 0 430 30" aria-hidden="true" fill="none" stroke="currentColor">
          <path d="M21 16Q127 7 371 13L424 16 369 18Q138 15 23 16ZM64 16L111 20M301 16 351 14 M12 16H124"/>
          <path d="M136 4Q130 12 118 15Q127 17 140 26L138 20 146 16 138 12ZM135 16 126 14 113 16 126 18Z" fill="currentColor"/>
          <path d="M43 18Q89 29 122 17M46 12Q98 7 117 16 M15 15L25 11 34 15 25 19Z"/>
        </svg>
      </div>
      <div class="entry-list">
        <button type="button" class="start-game" data-do="${resumed?'continue':'begin'}">
          ${icon('swordStar',25)}<span>${resumed?'继续游历':'踏入山门'}</span>${icon('swordStar',25)}
        </button>
        ${resumed?`<div class="saved-copy">${detail}</div>
          <div class="entry-line">${button('begin','另启新程','title-option')}${button('saves','读取存档','title-option')}</div>`:''}
        <div class="entry-line">${button('guide',icon('manual',21)+'操作指引','title-option')}${button('settings',icon('settings',21)+'游戏设置','title-option')}</div>
        ${resumed?'':button('saves','导入存档','title-option title-import')}
      </div>
    </div>
    <footer>青霄问道　<span>·</span>　卷一　<span>云岫初行</span></footer>
  </section>`
}
export class Opening {
  private look=new T.Vector3()
  private time=0
  constructor(private g:Game){}
  enter() {
    const g=this.g
    this.time=0
    g.world.opening=true
    g.world.day.hour=9.16;g.world.day.rate=0
    g.body.place(.11,121,29.113,3.96)
    g.input.setActive(false)
    g.combat.reset();g.resetView()
    g.interactions.group.visible=false;g.enemies.group.visible=false
    g.world.day.tick(0)
  }
  leave(){
    const g=this.g
    g.world.opening=false
    g.world.day.rate=1
    g.interactions.group.visible=g.enemies.group.visible=true
    g.render.focalDistance=0
  }
  camera(dt:number) {
    const g=this.g,p=g.position,camera=g.render.camera
    const t=this.time+=dt
    const yaw=.074+.046*Math.sin(.159*t)
    const d=2.11+.077*Math.cos(.28*t)+.19*Math.exp(-t*.93)
    const h=1.371+.018*Math.sin(.47*t)
    const s=Math.sin(yaw),c=Math.cos(yaw)
    const offset=clamp(innerWidth/innerHeight*.174,.27,.83)*d
    camera.fov=44
    camera.position.set(p.x-s*d-c*offset,p.y+h-.079,p.z+c*d-s*offset)
    this.look.set(p.x-c*offset,p.y+h,p.z-s*offset)
    camera.lookAt(this.look)
    camera.updateProjectionMatrix();camera.updateMatrixWorld()
    g.render.focalDistance=d
  }
}
