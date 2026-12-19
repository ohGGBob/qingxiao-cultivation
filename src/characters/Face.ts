import * as T from 'three'
import { Geo, Point, tint } from '../utils/Geometry'
import { clamp, lerp, smooth } from '../utils/math'
import { ActorLight, costumes, toon } from './Palette'
import { Rig, Role, sides } from './Rig'

/** Chin-to-crown sections. Each ring gives height, half-width, depth and sagittal offset. */
const sections=[
  [-.004,.0001,.0001,-.068],[.004,.023,.036,-.058],[.015,.038,.054,-.043],
  [.029,.054,.072,-.027],[.046,.069,.084,-.017],[.068,.079,.094,-.009],
  [.086,.086,.100,-.003],[.109,.091,.104,.003],[.128,.092,.104,.006],
  [.149,.093,.107,.005],[.174,.095,.108,.006],[.195,.094,.106,.009],
  [.218,.087,.099,.012],[.237,.076,.088,.015],[.254,.053,.071,.014],
  [.266,.028,.039,.016],[.27,.001,.002,.015]
]
const bump=(x:number,y:number,wx:number,wy:number)=>Math.exp(-(x*x/(wx*wx)+y*y/(wy*wy)))
function profile(y:number,role:Role) {
  let i=0
  while (i<sections.length-2 && y>sections[i+1][0])i++
  const a=sections[i],b=sections[i+1],t=clamp((y-a[0])/(b[0]-a[0]))
  const jaw=role==='instructor'?1+.119*(1-smooth(.03,.132,y)):role==='apothecary'?.94:1
  return [lerp(a[1],b[1],t)*jaw,lerp(a[2],b[2],t),lerp(a[3],b[3],t)]
}
function depth(x:number,y:number,role:Role) {
  const [rx,rz,z0]=profile(y,role)
  const q=clamp(Math.abs(x)/rx)
  const mask=Math.sqrt(Math.max(0,1-q*q))
  const bridge=.011*bump(x,y-.114,.012,.036)
  const nose=.015*bump(x,y-.084,.0115,.014)+.003*bump(x,y-.078,.017,.007)
  const lips=.0055*bump(x,y-.049,.021,.011)
  const orbital=.0057*bump(Math.abs(x)-.043,y-.123,.027,.018)
  const cheeks=.004*bump(Math.abs(x)-.049,y-.09,.027,.027)
  return z0-rz*mask**.77-(bridge+nose+lips+cheeks-orbital)*mask
}

export function scalpPoint(a:number,y:number,role:Role):Point {
  const [rx,rz,z0]=profile(y,role),x=rx*Math.sin(a)
  const z=Math.cos(a)>=0?depth(x,y,role):z0-rz*Math.cos(a)
  return [x*1.075,y+.006,z*1.096]
}

type Ctx=CanvasRenderingContext2D
const path=(ctx:Ctx,d:string,color:string,stroke=0)=>{
  if(stroke){ctx.lineWidth=stroke;ctx.strokeStyle=color;ctx.stroke(new Path2D(d))}
  else {ctx.fillStyle=color;ctx.fill(new Path2D(d))}
}
const oval=(ctx:Ctx,x:number,y:number,rx:number,ry:number,fill:string)=>{
  ctx.fillStyle=fill;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill()
}
function blush(ctx:Ctx,x:number,y:number,rx:number,ry:number,color:string) {
  ctx.save()
  ctx.translate(x,y);ctx.scale(rx,ry)
  const grad=ctx.createRadialGradient(0,0,0,0,0,1)
  grad.addColorStop(0,color);grad.addColorStop(1,'rgba(211,86,74,0)')
  ctx.fillStyle=grad;ctx.fillRect(-1,-1,2,2);ctx.restore()
}
function portrait(role:Role) {
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=1024
  const ctx=canvas.getContext('2d')!
  // Local units in the facial plane, relative to the centreline. The camera looks down +Z.
  ctx.translate(512,1024-1024*.005/.28)
  ctx.scale(1024/220,-1024/280)
  ctx.fillStyle='white';ctx.fillRect(-117,-10,234,291)
  const old=role==='elder',fem=role==='apothecary'
  for(const s of sides) {
    ctx.save();ctx.scale(s,1)
    blush(ctx,54,94,35,19,fem?'rgba(255,114,131,.42)':'rgba(255,121,95,.26)')
    blush(ctx,43,123,36,16,'rgba(156,76,67,.3)')
    blush(ctx,59,142,23,9,'rgba(173,98,89,.18)')
    blush(ctx,9,91,7,16,'rgba(190,78,59,.2)')
    const brow=old?'#86796a':fem?'#6d4146':'#33232a'
    path(ctx,fem?'M14 146 Q43 163 59 159 L76 151 Q52 157 37 154 Q22 150 14 146':
      'M12 142 L30 147 Q51 155 60 155 L77 150 Q66 156 57 159 Q51 161 40 157 L16 149 Z',brow)
    if(old) {
      path(ctx,'M13 142 Q39 158 61 156 L79 146 L67 155 Q62 166 47 163 L19 151Z','#f9e9da')
      path(ctx,'M19 102 Q47 89 67 100 M65 114 L77 113 M14 73 L27 49','#bb77556b',1.2)
    }
    path(ctx,'M17 132 Q35 141 60 139 L70 136 Q53 144 33 138 Z','#c58376ad')
    path(ctx,'M3 77 Q6 79 10 78 Q7 77 4 76Z','#b16c6299')
    ctx.restore()
  }
  blush(ctx,0,81,14,7,'rgba(244,118,89,.36)')
  blush(ctx,0,44,25,7,'rgba(209,69,67,.24)')
  path(ctx,'M-4 86 Q-1 92 3 86 Q1 84 -4 86','#fffef1')
  path(ctx,'M-24 51 Q-10 53 -5 54 L0 52 L6 54 Q16 52 24 51 L11 49 Q0 46 -18 49 Z',fem?'#c35367':'#cf8173b7')
  path(ctx,'M-24 51 Q-16 51 -7 50 Q6 48 24 51 Q18 49 6 48 L-11 49 Z','#713c3c')
  path(ctx,'M-11 45 Q1 42 9 45 Q0 43 -5 43Z','#ffe3cb')
  path(ctx,'M-7 37 Q0 33 10 38 Q1 35 -7 37Z','#bc8374')
  if(role==='instructor')path(ctx,'M44 165 Q48 138 69 97 L66 109 Q50 143 48 166Z','#ad6557')
  if(fem) {
    path(ctx,'M0 153 C-12 168 0 165 0 177 C0 165 12 168 0 153','#b54255')
    oval(ctx,0,162,1.8,3,'#ffe7a2')
  }
  const tex=new T.CanvasTexture(canvas)
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
  return tex
}

function eyes(role:Role){
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=288
  const ctx=canvas.getContext('2d')!
  ctx.setTransform(1024/174,0,0,288/48,512,144)
  const fem=role==='apothecary',old=role==='elder'
  for(const s of sides){
    ctx.save();ctx.scale(s,fem?1.08:old?.81:1);ctx.translate(4,0);ctx.scale(.919,1)
    const shape=new Path2D('M14 4 Q26 -8 43 -8 Q57 -9 70 -9 L65 -3 Q56 9 38 10 Q24 10 14 4Z')
    ctx.save();ctx.clip(shape)
    const sclera=ctx.createLinearGradient(0,-12,0,10)
    sclera.addColorStop(0,'#957c83');sclera.addColorStop(.67,'#fffaf1');sclera.addColorStop(1,'#fffefd')
    ctx.fillStyle=sclera;ctx.fillRect(8,-19,70,36)
    const x=39.8,y=-.7,r=fem?12.32:10.72
    oval(ctx,x,y,r,r*1.14,'#231d2b')
    const iris=ctx.createLinearGradient(x,y-10,x,y+10)
    iris.addColorStop(0,'#17172b');iris.addColorStop(.38,'#193043');iris.addColorStop(.83,costumes[role].eyes);iris.addColorStop(1,'#f2d47a')
    ctx.fillStyle=iris;ctx.beginPath();ctx.ellipse(x,y,r*.839,r,0,0,TAU);ctx.fill()
    for(let j=0;j<13;j++){
      const a=.27+j*.205
      ctx.beginPath();ctx.strokeStyle='#e1fff268';ctx.lineWidth=.52
      ctx.moveTo(x+Math.cos(a)*5.8,y+Math.sin(a)*6.7)
      ctx.lineTo(x+Math.cos(a)*8.4,y+Math.sin(a)*9.4);ctx.stroke()
    }
    oval(ctx,x,y-.6,r*.421,r*.658,'#12131e')
    oval(ctx,x-s*3.72,y-3.6,2.39,2.53,'#ffffff')
    oval(ctx,x+s*4.18,y+4.9,1.27,1.28,'#f5ffc9')
    ctx.restore()
    path(ctx,'M13 6 Q25 -12 48 -11 Q62 -11 76 -14 L67 -5 Q53 -6 42 -6 Q25 -6 13 6','#1f1826')
    path(ctx,'M15 4 Q23 -6 45 -7 Q24 -6 15 4','#581d22')
    path(ctx,'M66 -7 Q56 10 38 10 Q50 10 53 9 Q63 3 71 -7Z','#543537')
    if(fem)path(ctx,'M61 -9 L76 -18 L72 -9 L80 -13 L66 -3Z','#1f1721')
    path(ctx,'M19 9 Q27 13 33 13 Q25 13 19 9','#bc8178')
    ctx.restore()
  }
  const tex=new T.CanvasTexture(canvas)
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
  return tex
}
const TAU=Math.PI*2
export class Face {
  readonly eyes:T.Mesh
  readonly voice:T.Mesh
  private eyeG:T.BufferGeometry
  private phase:number
  private closed=-1
  constructor(private role:Role,rig:Rig,light:ActorLight) {
    const skin=costumes[role].skin
    const face=new Geo()
    const steps=72
    face.grid(80,steps,(u,v)=>{
      const a=(u-.5)*TAU,y=v*.274-.004
      const [rx,rz,z0]=profile(y,role)
      const x=rx*Math.sin(a)
      return [x,y,Math.cos(a)>=0?depth(x,y,role):z0-rz*Math.cos(a)]
    },(u,v)=>tint(skin,1-.13*smooth(.28,.46,Math.abs(u-.5))-.073*smooth(.72,.93,v)),true)
    face.weld(0,80,steps+1)
    for(let i=0;i<face.n;i++){
      const k=i*3,x=face.positions[k],y=face.positions[k+1],z=face.positions[k+2]
      face.uv[i*2]=z<.02?.5-x/.22:.936
      face.uv[i*2+1]=(y+.005)/.28
    }
    const mat=toon(light,'face',portrait(role))
    const head=face.mesh(mat)
    head.name='眉目与面部'
    rig.head.add(head)
    const lids=new Geo()
    lids.grid(58,10,(u,v)=>{
      const x=(.5-u)*.174,y=.117+(v-.5)*.048
      return [x,y,depth(x,y,role)-.0014]
    },0xffffff)
    this.eyeG=lids.build()
    const eyeMat=new T.MeshBasicMaterial({map:eyes(role),transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,toneMapped:false})
    this.eyes=new T.Mesh(this.eyeG,eyeMat)
    this.eyes.renderOrder=2;this.eyes.name='眼睑'
    rig.head.add(this.eyes)
    const lips=new Geo()
    lips.grid(24,4,(u,v)=>{
      const x=(.5-u)*.042,y=.05+(v-.5)*.009*Math.sin(u*Math.PI)
      return [x,y,depth(x,y,role)-.00086]
    },(_u,v)=>v>.94?0xffe9d1:v>.56?0x5c282d:0x903c46)
    this.voice=lips.mesh(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),false,false)
    this.voice.name='说话口形'
    this.voice.visible=false
    rig.head.add(this.voice)
    this.phase=role==='elder'?1:role==='instructor'?2.48:role==='apothecary'?3.17:0
  }
  blink(t:number,shut=false) {
    const k=(t+this.phase)%4.87
    const closed=shut?1:1-smooth(.027,.116,Math.abs(k-2.11))
    if(closed===this.closed)return
    this.closed=closed
    const pos=this.eyeG.getAttribute('position')
    for(let j=0;j<=10;j++)for(let i=0;i<=58;i++){
      const idx=j*59+i,x=pos.getX(idx)
      const y=.117+(j/10-.5)*.048*(1-.88*closed)-.004*closed
      pos.setXYZ(idx,x,y,depth(x,y,this.role)-.0014)
    }
    pos.needsUpdate=true
  }
  speak(t:number,amount:number){
    const k=clamp(amount*(.45+.32*Math.sin(t*27.6)+.21*Math.sin(t*34.58)+.08*Math.sin(t*66.31)))
    this.voice.visible=k>.123
    if(!this.voice.visible)return
    const pos=this.voice.geometry.getAttribute('position')
    const width=.035+.006*Math.cos(t*9.79)
    for(let j=0;j<=4;j++)for(let i=0;i<=24;i++){
      const x=(.5-i/24)*width
      const y=.05+(j/4-.73)*.013*k*Math.sin(i*Math.PI/24)
      pos.setXYZ(j*25+i,x,y,depth(x,y,this.role)-.00094)
    }
    pos.needsUpdate=true
  }
}
