import * as T from 'three'
import type { Game } from '../core/Game'
import { clamp } from '../utils/math'
import { WATER_Y } from '../data/places'
import { icon, button, keycap } from './Art'
import { requestDownload } from './Download'
import './photo.css'

type Preset='head'|'body'|'behind'|'landscape'
export class Photo {
  private origin=new T.Vector3()
  private offset=new T.Vector3()
  private right=new T.Vector3()
  private yaw=0
  private tilt=0
  private radius=5.45
  private fov=52
  private aimY=1.26
  private aimX=0
  private focus=false
  private hero=true
  private quiet=false
  private drag?:{x:number,y:number}
  private save=false
  private mounted=false
  private container?:HTMLElement
  private scope?:AbortController
  constructor(private game:Game,private message:(text:string)=>void){}
  markup(){
    const slider=(id:string,label:string,min:number,max:number,value:number,steps=1)=>
      `<label class="photo-slider"><span>${label}</span><input type="range" min="${min}" max="${max}" value="${value}" step="${steps}" data-photo="${id}"></label>`
    return `<div class="photo-surface">
      <div class="lens-guide"><i></i><i></i><i></i><i></i></div>
      <div class="photo-instruction">拖动环视　滚轮变焦　${keycap('H')} 隐藏面板　${keycap('P')} 返回</div>
      <section class="photo-control">
        <header>${icon('swordStar',25)}<b>云岫留影</b><button class="photo-back" data-do="close" aria-label="结束留影">${icon('close',20)}</button></header>
        <div class="photo-switches">
        ${button('photo-body','全身')}${button('photo-head','特写')}${button('photo-behind','背影')}${button('photo-landscape','远眺')}</div>
        ${slider('height','高度',.1,2.46,1.26,.01)}
        ${slider('side','横移',-1.1,1.1,0,.01)}
        ${slider('fov','视场',27,83,52)}
        <div class="photo-switches">
          ${button('photo-actor','隐藏人物')}${button('photo-focus','背景虚化','',this.game.render.quality==='low')}
        </div>
        ${button('photo-save','保存无界面画面','primary wide')}
        <small>PNG · ${this.game.render.gl.domElement.width} × ${this.game.render.gl.domElement.height}</small>
      </section></div>`
  }
  open(parent:HTMLElement) {
    this.mounted=true
    this.container=parent.querySelector('.photo-surface')!
    this.yaw=this.game.input.yaw;this.tilt=this.game.input.pitch
    this.radius=this.game.input.zoom;this.fov=52;this.aimY=1.26;this.aimX=0
    this.hero=true;this.focus=this.quiet=this.save=false
    this.scope=new AbortController()
    const opts={signal:this.scope.signal}
    const pane=this.container
    const panel=(t:EventTarget|null)=>(t as HTMLElement)?.closest?.('.photo-control')
    pane.addEventListener('mousedown',e=>{
      if(e.button!==0||panel(e.target))return
      this.drag={x:e.clientX,y:e.clientY};pane.classList.add('panning')
    },opts)
    const stop=()=>{this.drag=undefined;pane.classList.remove('panning')}
    window.addEventListener('mouseup',stop,opts)
    window.addEventListener('blur',stop,opts)
    pane.addEventListener('mouseleave',stop,opts)
    pane.addEventListener('mousemove',e=>{
      const d=this.drag
      if(!d||!e.buttons)return
      this.yaw+=(e.clientX-d.x)*.0064
      this.tilt=clamp(this.tilt+(e.clientY-d.y)*.005,-1.13,1.42)
      d.x=e.clientX;d.y=e.clientY
    },opts)
    pane.addEventListener('wheel',e=>{
      if(panel(e.target))return
      e.preventDefault()
      this.radius=clamp(this.radius*Math.exp(Math.sign(e.deltaY)*.111),.44,18)
    },{...opts,passive:false})
    pane.addEventListener('input',e=>{
      const slider=e.target as HTMLInputElement,v=Number(slider.value)
      if(slider.dataset.photo==='height')this.aimY=v
      if(slider.dataset.photo==='side')this.aimX=v
      if(slider.dataset.photo==='fov')this.fov=v
    },opts)
    window.addEventListener('keydown',e=>{
      if(e.repeat)return
      if(e.code==='KeyH'){
        this.quiet=!this.quiet
        pane.classList.toggle('hide-frame',this.quiet)
      }else if(e.code==='Enter'&&document.activeElement?.tagName!=='BUTTON')this.save=true
    },opts)
    this.reflect()
  }
  private preset(id:Preset){
    const front=this.game.body.yaw+Math.PI
    this.hero=id!=='landscape'
    this.focus=(id==='head'||id==='body')&&this.game.render.quality!=='low'
    this.aimX=0
    if(id==='head'){
      this.yaw=front-.36;this.radius=1.16;this.fov=39;this.aimY=1.564;this.tilt=.04
    } else if(id==='body'){
      this.yaw=front+.32;this.radius=3.42;this.fov=39;this.aimY=.943;this.tilt=.074
    } else if(id==='behind'){
      this.yaw=front-Math.PI-.47;this.radius=3.35;this.fov=43;this.aimY=1.041;this.tilt=.194
    } else {
      this.yaw=this.game.input.yaw;this.radius=2.7;this.fov=69;this.aimY=1.678;this.tilt=-.04
    }
  }
  action(id:string){
    if(id==='save')this.save=true
    else if(id==='actor')this.hero=!this.hero
    else if(id==='focus')this.focus=!this.focus
    else if(id==='head'||id==='body'||id==='behind'||id==='landscape')this.preset(id)
    this.reflect()
  }
  private reflect(){
    const c=this.container!
    for(const [name,value] of [['height',this.aimY],['side',this.aimX],['fov',this.fov]] as const)
      c.querySelector<HTMLInputElement>('[data-photo="'+name+'"]')!.value=String(value)
    c.querySelector<HTMLElement>('[data-do="photo-actor"]')!.textContent=this.hero?'隐藏人物':'显示人物'
    c.querySelector<HTMLElement>('[data-do="photo-focus"]')!.textContent=this.focus?'取消虚化':'背景虚化'
  }
  update() {
    const {game:g,origin:o,offset:v,right:r}=this,cam=g.render.camera
    const s=Math.sin(this.yaw),c=Math.cos(this.yaw)
    r.set(c,0,s)
    o.copy(g.position).addScaledVector(r,this.aimX);o.y+=this.aimY
    v.set(-s*Math.cos(this.tilt),Math.sin(this.tilt),c*Math.cos(this.tilt))
    let d=this.radius
    for(let i=.14;i<=d+.12;i+=.114){
      if(g.physics.solid(o.x+v.x*i,o.y+v.y*i,o.z+v.z*i,.11,true)){
        d=Math.max(.2,i-.145);break
      }
    }
    cam.position.copy(o).addScaledVector(v,d)
    cam.position.y=Math.max(cam.position.y,WATER_Y+.17,g.physics.terrain(cam.position.x,cam.position.z)+.177)
    cam.lookAt(o);cam.fov=this.fov;cam.updateProjectionMatrix();cam.updateMatrixWorld()
    g.render.focalDistance=this.focus?d:0
    g.model.root.visible=this.hero
    g.flightFx.group.visible=this.hero
  }
  afterDraw() {
    if(!this.mounted||!this.save)return
    this.save=false
    try{
      this.game.render.gl.domElement.toBlob(blob=>{
        if(!blob){this.message('此画面无法保存');return}
        try{
          requestDownload(blob,'云岫留影-'+Date.now()+'.png')
          this.message('已生成留影，请查看浏览器下载记录')
        }catch{this.message('无法导出留影，请检查下载权限')}
      },'image/png')
    }catch{this.message('当前浏览器无法保存画面')}
  }
  close() {
    this.scope?.abort()
    this.mounted=false;this.container=undefined;this.drag=undefined
    this.game.render.focalDistance=0;this.game.model.root.visible=true;this.game.flightFx.group.visible=true
  }
}
