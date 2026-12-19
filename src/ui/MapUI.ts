import type { Game } from '../core/Game'
import { HeightField } from '../world/HeightField'
import { clamp, lerp, TAU } from '../utils/math'
import { places, trails, WATER_Y } from '../data/places'
import { button, icon } from './Art'
import { vistas } from '../data/vistas'
import { lamps } from '../data/lantern'

const size=960
const pos=(x:number)=>(x+400)*size/800
const checkpoints:Record<string,[number,number,number?]>={
  sect:[0,121],bamboo:[-123,21],cliff:[200.1,3],ruins:[87,-142],lake:[-30,27],island:[83,-59,97],upper:[-137,-201,142]
}
const pigment=[
  [0,46,140,151],[4.7,180,199,160],[10.5,148,188,145],[23,117,166,130],[39,93,145,119],
  [66,86,125,109],[105,112,134,126],[141,165,166,146],[190,233,219,185],[350,253,252,237]
]
function chart(field:HeightField) {
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=size
  const ctx=canvas.getContext('2d')!
  const image=ctx.createImageData(size,size),data=image.data
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const x=i/size*800-400,z=j/size*800-400,h=field.height(x,z),k=(i+j*size)*4
    const slope=field.height(x-1.2,z-1.2)-h
    const shade=clamp(.982-slope*.135,.64,1.28)
    const line=Math.floor(h/8)!==Math.floor(field.height(x+.82,z+.69)/8)
    let b=0
    while(b<pigment.length-2 && h>pigment[b+1][0])b++
    const a=pigment[b],c=pigment[b+1],t=clamp((h-a[0])/(c[0]-a[0]))
    for(let q=0;q<3;q++){
      let color=lerp(a[q+1],c[q+1],t)*shade
      if(line)color*=.85
      if(h<=WATER_Y)color=lerp([39,105,129][q],[115,198,195][q],clamp((h+4.81)/8.04))
      else if(h<WATER_Y+.49)color=[205,218,173][q]
      data[k+q]=color
    }
    data[k+3]=255
  }
  ctx.putImageData(image,0,0)
  for(const path of trails) {
    ctx.beginPath()
    for(const [x,z] of path)ctx.lineTo(pos(x),pos(z))
    ctx.strokeStyle='rgba(60,71,44,.55)';ctx.lineWidth=4.1;ctx.stroke()
    ctx.strokeStyle='#ebd49e';ctx.lineWidth=2.15;ctx.stroke()
  }
  ctx.save()
  ctx.translate(pos(0),pos(125))
  for(const [x,z,w,d] of [[0,28,23,14],[-29,-14,10,14],[29,-15,10,14],[-29,17,10,15],[29,10,10,15],[0,-29,20,4],[0,2.5,34,19]]) {
    ctx.fillStyle='#d5bf93';ctx.strokeStyle='#52665c'
    ctx.fillRect((x-w/2)*1.2,(z-d/2)*1.2,w*1.2,d*1.2)
    ctx.strokeRect((x-w/2)*1.2,(z-d/2)*1.2,w*1.2,d*1.2)
  }
  ctx.restore()
  for(const [x,z,r] of [[87,-187,24],[196,2,11],[83,-68,16],[-137,-208,12]]){
    ctx.beginPath();ctx.arc(pos(x),pos(z),r*1.2,0,TAU)
    ctx.fillStyle=x===87?'#aaad8b':'#bbc794'
    ctx.strokeStyle='#e1d9aa';ctx.lineWidth=2.6
    ctx.fill();ctx.stroke()
  }
  return canvas
}
function diamond(ctx:CanvasRenderingContext2D,x:number,y:number,r:number,tone:string) {
  ctx.beginPath();ctx.moveTo(x,y-r);ctx.lineTo(x+r*.78,y);ctx.lineTo(x,y+r);ctx.lineTo(x-r*.78,y);ctx.closePath()
  ctx.fillStyle=tone;ctx.fill();ctx.lineWidth=1.45;ctx.strokeStyle='#fff4c9';ctx.stroke()
}
export class MapUI {
  readonly terrain:HTMLCanvasElement
  readonly mini:HTMLCanvasElement
  private miniCtx:CanvasRenderingContext2D
  private timer=0
  selected='sect'
  constructor(private g:Game,mini:HTMLCanvasElement) {
    this.terrain=chart(g.world.terrain.field)
    this.mini=mini;this.miniCtx=mini.getContext('2d')!
  }
  update(dt:number) {
    this.timer-=dt
    if(this.timer>0)return
    this.timer=.082
    const ctx=this.miniCtx,g=this.g,p=g.position,r=g.body.flight.active?122:52,h=150
    const x=(x:number)=>(x-p.x)/r*h+h,z=(z:number)=>(z-p.z)/r*h+h
    ctx.save()
    ctx.fillStyle='#506458';ctx.fillRect(0,0,300,300)
    ctx.drawImage(this.terrain,pos(p.x-r),pos(p.z-r),r*2.4,r*2.4,0,0,300,300)
    ctx.fillStyle='#14352a31';ctx.fillRect(0,0,300,300)
    ctx.translate(h,h);ctx.rotate(g.input.yaw)
    const grad=ctx.createRadialGradient(0,0,8,0,0,143)
    grad.addColorStop(0,'#fffeefac');grad.addColorStop(1,'#f2ede100')
    ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,145,-2.23,-.91);ctx.closePath();ctx.fillStyle=grad;ctx.fill()
    ctx.restore()
    for(const o of g.interactions.all){
      if(!o.available||o.position.distanceToSquared(p)>r*r||Math.abs(o.position.y-p.y)>22)continue
      const cx=x(o.position.x),cz=z(o.position.z)
      if(o.kind==='npc'){diamond(ctx,cx,cz,8,'#285fa2');continue}
      if(o.kind==='plant'&&o.position.distanceToSquared(p)>21*21)continue
      ctx.beginPath();ctx.arc(cx,cz,o.kind==='plant'?4:6,0,TAU)
      ctx.fillStyle=o.kind==='plant'?'#c6ffe5':'#ffd37b';ctx.strokeStyle='#40584a';ctx.fill();ctx.stroke()
    }
    for(const e of g.enemies.list) {
      if(!e.active||!e.alive||Math.abs(e.pos.y-p.y)>18)continue
      ctx.beginPath();ctx.arc(x(e.pos.x),z(e.pos.z),e.boss?9:5,0,TAU)
      ctx.fillStyle='#e35539';ctx.fill();ctx.strokeStyle='#692817';ctx.stroke()
    }
    const target=g.adventure.lantern.target??g.interactions.objective(p)
    if(target){
      const a=x(target.position.x)-h,b=z(target.position.z)-h
      const t=Math.max(1,Math.hypot(a,b)/127)
      diamond(ctx,h+a/t,h+b/t,12,'#e8a825')
    }
    this.arrow(ctx,h,h,1.03)
  }
  private arrow(ctx:CanvasRenderingContext2D,x:number,z:number,s:number) {
    ctx.save()
    ctx.translate(x,z);ctx.rotate(this.g.body.yaw);ctx.scale(s,s)
    ctx.beginPath();ctx.moveTo(0,-19);ctx.lineTo(-11,12);ctx.lineTo(0,7);ctx.lineTo(11,12);ctx.closePath()
    ctx.shadowBlur=5;ctx.shadowColor='#243838';ctx.fillStyle='#f9ffef';ctx.fill();ctx.strokeStyle='#164f59';ctx.lineWidth=3;ctx.stroke()
    ctx.restore()
  }
  markup(){
    const g=this.g,site=places.find(p=>p.id===this.selected)??places[0]
    const know=g.adventure.journal.explored.includes(site.id)
    const buttons=places.map(p=>
      button('site-'+p.id,icon(p.id==='sect'||p.id==='island'||p.id==='upper'?'shrine':'pin',18)+p.name+
        (g.adventure.journal.explored.includes(p.id)?'<i>已至</i>':'<i>未至</i>'),'map-location '+(site.id===p.id?'chosen':''))).join('')
    const markers=places.map(p=>`<button data-do="site-${p.id}" class="map-place ${this.selected===p.id?'selected':''}" style="left:${(p.x+400)/8}%;top:${(p.z+400)/8}%">${icon('shrine',18)}<b>${p.name}</b></button>`).join('')
    const active=g.enemies.fighting||!g.body.grounded
    const overlooks=vistas.map(v=>`<button class="vista-point ${g.adventure.journal.seen.includes(v.id)?'taken':''}" style="left:${(v.x+400)/8}%;top:${(v.z+400)/8}%" data-do="mark-${v.id}" title="追踪${v.name}">${icon('goal',18)}<b>${v.name}</b></button>`).join('')
    const pin=g.adventure.journal.pin
    const flag=pin?`<div class="map-flag" style="left:${(pin.x+400)/8}%;top:${(pin.z+400)/8}%">${icon('pin',25)}</div>`:''
    return `<div class="map-layout"><div class="map-square"><canvas id="atlas" width="960" height="960"></canvas>${markers}
      ${overlooks}${flag}<div class="map-self" style="left:${(g.position.x+400)/8}%;top:${(g.position.z+400)/8}%;transform:translate(-50%,-50%) rotate(${g.body.yaw}rad)"></div>
      <div class="map-north">北</div><div class="scale-bar">100 米</div></div>
      <aside class="map-list"><h3>云岫山脉</h3>
        <div class="map-sites">${buttons}</div>
        <h3>${site.name} <small>${site.title}</small></h3>
        <p>相距 ${Math.floor(Math.hypot(g.position.x-site.x,g.position.z-site.z))} 米${'y' in site?'　海拔 '+site.y+' 米':''}</p>
        <div class="book-actions">${button('mark-'+site.id,'标记地点')}${button('teleport-'+site.id,active?'不可传送':know?'御风前往':'抵达后开启','primary',active||!know)}</div>
        <div class="legend"><span>◆ 目标</span><span>● 敌人</span><span>◇ 宝匣</span></div>
        <div class="map-help">${pin?`<span>标记　${Math.round(pin.x)}，${Math.round(pin.z)}</span>${button('unmark','清除','track-task')}`:'点击地图空白处可设标记'}</div>
      </aside></div>`
  }
  pinPoint(x:number,z:number,site?:string) {
    x=clamp(Math.round(x),-399,399);z=clamp(Math.round(z),-399,399)
    const tag=[...places,...vistas].find(p=>p.id===site)
    if(site==='ruins'){
      x=this.g.interactions.stone.position.x;z=this.g.interactions.stone.position.z
    }
    const y=tag&&'y' in tag?tag.y:Math.max(WATER_Y,this.g.world.terrain.height(x,z))
    this.g.adventure.quests.mark({x,y,z,site:tag?.id})
  }
  click(event:MouseEvent,el:HTMLCanvasElement) {
    const box=el.getBoundingClientRect()
    if(!box.width||!box.height)return
    this.pinPoint((event.clientX-box.left)/box.width*800-400,(event.clientY-box.top)/box.height*800-400)
  }
  draw(canvas:HTMLCanvasElement) {
    const ctx=canvas.getContext('2d')!,g=this.g,p=g.position
    ctx.drawImage(this.terrain,0,0)
    ctx.strokeStyle='#ffffff32';ctx.lineWidth=1
    for(let i=1;i<8;i++){
      ctx.beginPath();ctx.moveTo(120*i,0);ctx.lineTo(120*i,960)
      ctx.moveTo(0,120*i);ctx.lineTo(960,120*i);ctx.stroke()
    }
    for(const box of g.interactions.chests) {
      if(!box.available||box.position.distanceTo(p)>86 && !g.adventure.journal.explored.includes('ruins'))continue
      diamond(ctx,pos(box.position.x),pos(box.position.z),7,'#624d32')
    }
    for(const e of g.enemies.list){
      if(!e.alive)continue
      ctx.beginPath();ctx.arc(pos(e.pos.x),pos(e.pos.z),e.boss?11:5,0,TAU)
      ctx.fillStyle='#a13d30';ctx.fill()
      ctx.strokeStyle='#ffe9a3';ctx.stroke()
    }
    if(g.adventure.lantern.state){
      const start=g.adventure.lantern.state.gate
      ctx.beginPath();ctx.moveTo(pos(p.x),pos(p.z))
      for(let i=start;i<lamps.length;i++){
        const v=lamps[i].position
        ctx.lineTo(pos(v.x),pos(v.z))
      }
      ctx.lineWidth=5;ctx.strokeStyle='#fceaac';ctx.stroke()
      for(let i=start;i<lamps.length;i++){
        const v=lamps[i].position
        diamond(ctx,pos(v.x),pos(v.z),8,'#c08b45')
      }
    }
    const goal=g.adventure.lantern.target??g.interactions.objective(p)
    if(goal)diamond(ctx,pos(goal.position.x),pos(goal.position.z),16,'#f6ab36')
    this.arrow(ctx,pos(p.x),pos(p.z),1.57)
  }
  destination(id:string) {
    if(!this.g.adventure.journal.explored.includes(id)||!this.g.body.grounded||this.g.enemies.fighting)return
    return checkpoints[id]
  }
}
