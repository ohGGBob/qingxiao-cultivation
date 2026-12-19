import * as T from 'three'
import { Geo, mix, Point, tint, Tint } from '../utils/Geometry'
import { clamp, lerp, smooth, TAU } from '../utils/math'
import { Air, atmospheric } from './Surface'

export const lacquer=0x983e2d, timber=0x542a2a, shadowWood=0x341e27, gold=0xeab764,
  bronze=0xb77f44, blue=0x24606b, glaze=0x296777, jade=0x77b6a4, ink=0x162f42, paper=0xffdda3,
  white=0xe7dbc2, marble=0xb6bab4, granite=0x828d92, slate=0x596771
export function architectureMaterial(air:Air) {
  const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.73})
  return atmospheric(mat,'architecture',s=>{
    s.uniforms.brush=air.noise
    s.uniforms.sunUp=air.daylight
    s.vertexShader='varying vec2 vDesign;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n vDesign=uv;')
    s.fragmentShader='uniform sampler2D brush;uniform float sunUp;varying vec2 vDesign;\n'+s.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 p=vLandscapePosition;
        vec2 xy=vec2(p.x+.82*p.z,p.y+p.z*.37-p.x*.28);
        vec4 grain=texture2D(brush,xy*vec2(.43,.096));
        vec4 crack=texture2D(brush,(p.xz+vec2(.43,.78)*p.y)*.158+grain.rg*.023);
        float wear=.846+.18*grain.r+.12*crack.g;
        float lampFlag=step(1.08,diffuseColor.r);
        if(vDesign.y>1.5){
          float u=vDesign.x,v=vDesign.y;
          float rib=1.-smoothstep(.023,.23,abs(fract(u)-.5));
          float lip=smoothstep(.83,1.,fract(v));
          float distFade=1.-smoothstep(19.,61.,length(cameraPosition-p));
          float detail=(.79+rib*.57-lip*.22+.046*sin(floor(u)*31.+floor(v)*12.4));
          wear*=mix(1.,detail,distFade);
        }
        diffuseColor.rgb*=wear;
      `).replace('#include <opaque_fragment>',`
        outgoingLight+=lampFlag*diffuseColor.rgb*(.28+(1.-sunUp)*1.56);
        #include <opaque_fragment>
      `)
  })
}
const signs=[-1,1]
function stripe(g:Geo,fn:(t:number)=>Point,steps:number,r:number,c:Tint,taper=1) {
  let a=fn(0)
  for(let j=1;j<=steps;j++) {
    const b=fn(j/steps)
    g.beam(a,b,lerp(r,r*taper,(j-1)/steps),lerp(r,r*taper,j/steps),c,6,false)
    a=b
  }
}

type RoofType='hall'|'pagoda'|'gate'
function roofSections(w:number,d:number,rise:number,kind:RoofType) {
  const a=w*.5,b=d*.5,half=kind==='pagoda'?.055:Math.max(.18,a-b*.83)
  const kick=Math.min(1.38,rise*.46)
  const lift=(u:number,v:number)=>rise*(1-v)**1.84+kick*u**6*(.27+.73*v**3)
  const end=(u:number,v:number)=>lift(1,v)-kick*(1-u**4)*v**1.5
  return {a,b,half,kick,lift,end}
}
export function roofHeight(y:number,w:number,d:number,rise:number,kind:RoofType='hall') {
  const {a,b,half,lift,end}=roofSections(w,d,rise,kind)
  // Reuse the actual near-grid subdivisions. Near the flared corners the
  // continuous curve can sit visibly below the triangular roof tiles.
  const rows=7,cols=16
  const sample=(side:boolean,lateral:number,v:number)=>{
    const row=Math.min(rows-1,Math.floor(v*rows)),t=v*rows-row
    const lo=row/rows,hi=(row+1)/rows
    const w0=side?b*lo:lerp(half,a,lo),w1=side?b*hi:lerp(half,a,hi)
    const normalized=clamp((lateral/lerp(w0,w1,t)+1)*.5)
    const i=Math.min(cols-1,Math.floor(normalized*cols))
    const u0=i*2/cols-1,u1=(i+1)*2/cols-1,z=side?end:lift
    const delta=(normalized*cols-i)*lerp(w0,w1,t)
    if(delta<=(1-t)*w0 && w0>.000001)
      return lerp(z(u0,lo),z(u0,hi),t)+(z(u1,lo)-z(u0,lo))*delta/w0
    return lerp(z(u1,lo),z(u0,hi),t)+(z(u1,hi)-z(u0,hi))*(delta-(1-t)*w0)/w1
  }
  return (x:number,z:number)=>{
    const px=Math.min(a,Math.abs(x)),pz=Math.min(b,Math.abs(z))
    const v=pz/b,span=lerp(half,a,v)
    const h=px<=span?sample(false,x,v):sample(true,z,clamp((px-half)/(a-half)))
    const ridge=kind!=='pagoda'&&px<half+.27?.222*smooth(.213,.021,pz):0
    const hip=Math.abs(px-span)*b/Math.hypot(a-half,b)
    const trim=.146*smooth(.157,.057,hip)
    return y+h+Math.max(ridge,trim)+.011
  }
}
/** Four ruled roof fields. Ridge, corners and the dark undersides are independent profiles. */
export function roof(g:Geo,x:number,y:number,z:number,w:number,d:number,rise:number,far=false,kind:RoofType='hall') {
  const {a,b,half,kick,lift,end}=roofSections(w,d,rise,kind)
  const k=far?6:16,m=far?3:7
  const roofC=kind==='gate'?0x2f6577:kind==='pagoda'?0x295366:glaze
  const front=(sign:number,u:number,v:number):Point=>[x+lerp(half,a,v)*u,y+lift(u,v),z+sign*b*v]
  const side=(sign:number,u:number,v:number):Point=>[x+sign*lerp(half,a,v),y+end(u,v),z+b*v*u]
  for(const sign of signs) {
    for(const fn of [front,side]) {
      const begin=g.n
      g.grid(k,m,(u,v)=>fn(sign,2*u-1,v),(_u,v)=>mix(ink,roofC,.36+.64*v),true)
      const width=fn===front?w:d
      for(let i=begin;i<g.n;i++){
        const v=g.uv[i*2+1]
        g.uv[i*2]=g.uv[i*2]*width/.214
        g.uv[i*2+1]=2+v*b/.29
      }
      // Deep bargeboards cast a fine shadow line under the glazed tiles.
      for(let i=0;i<k;i++) {
        const p=fn(sign,2*i/k-1,1),q=fn(sign,2*(i+1)/k-1,1)
        const u:Point=[p[0],p[1]-.22,p[2]],v:Point=[q[0],q[1]-.22,q[2]]
        g.quad(p,q,v,u,ink,shadowWood)
        if(!far) {
          g.beam(p,q,.058,.058,jade,5,false)
          g.beam(u,v,.044,.044,bronze,5,false)
          const off:Point=[x+(p[0]-x)*.7,y-.21,z+(p[2]-z)*.7]
          const off2:Point=[x+(q[0]-x)*.7,y-.21,z+(q[2]-z)*.7]
          g.quad(u,v,off2,off,timber,shadowWood)
          g.beam(u,off,.058,.085,lacquer,5)
        }
      }
      if(!far && fn===front){
        const n=Math.ceil(w/.265)
        for(let i=0;i<n;i++) {
          const [cx,cy,cz]=fn(sign,(i+.5)*2/n-1,1)
          g.beam([cx,cy-.065,cz],[cx,cy-.065,cz+sign*.1],.061,.079,i%5===0?gold:0x558b93,7)
        }
      }
    }
    if(!far) {
      for(const corner of signs){
        stripe(g,t=>front(sign,corner,t),8,.132,ink,.73)
        stripe(g,t=>{
          const p=front(sign,corner,t);p[1]+=.112;return p
        },8,.034,gold)
        const origin=front(sign,corner,1)
        stripe(g,t=>[origin[0]+corner*t*.43,origin[1]+.72*t*t,origin[2]+sign*t*.4],5,.096,gold,.08)
        g.orb([origin[0],origin[1]+.079,origin[2]],.147,.139,.147,bronze,7,4)
      }
    }
  }
  if(kind==='pagoda') {
    g.beam([x,y+rise-.13,z],[x,y+rise+1.44,z],.246,.032,gold,9)
    for(let i=0;i<4;i++)g.orb([x,y+rise+i*.24,z],.37-i*.048,.092,.37-i*.048,i%2?bronze:gold,9,4)
  } else {
    for(const sign of signs) {
      const line=(t:number):Point=>[x+sign*(half+.32)*t,y+rise+.081+kick*.28*t**5,z]
      stripe(g,line,far?3:9,far?.156:.168,0x214252)
      if(!far) {
        stripe(g,t=>{ const p=line(t);p[1]+=.135;return p },9,.044,gold)
        const [ax,ay,az]=line(1)
        stripe(g,t=>[ax+sign*(Math.sin(t*2.1)*.5),ay+t**2*.94,az],6,.177,gold,.1)
        g.orb([ax,ay+.18,az],.25,.25,.19,bronze,8,5)
        g.orb([ax,ay+.23,az],.158,.15,.201,jade,8,4)
      }
    }
  }
}
export function pillar(g:Geo,x:number,y:number,z:number,h:number,r:number,far=false) {
  g.beam([x,y+.05,z],[x,y+h,z],r,r*.9,lacquer,far?6:14,true,0xa84b31)
  if(far)return
  g.block([x,y+.1,z],r*3.35,.2,r*3.35,marble,.047)
  const p:[number,number,number,number,number][]=[
    [.17,1.47,1.5,slate,.12],[.275,1.55,1.37,marble,.096],[.369,1.31,1.2,granite,.11],
    [.468,1.31,1.31,white,.055],[.52,1.12,1.12,timber,.19],[.686,1.14,1.15,gold,.05],
    [h-.96,1.03,1.04,gold,.053],[h-.88,1.02,1.04,blue,.34],[h-.57,1.16,1.17,bronze,.058]
  ]
  for(const [offset,a,b,c,t] of p)g.beam([x,y+offset,z],[x,y+offset+t,z],a*r,b*r,c,12,true)
  bracket(g,x,y+h,z,r)
}
/** Stacked dougong arms extend past a post in alternating axes. */
export function bracket(g:Geo,x:number,y:number,z:number,r:number) {
  const unit=r*1.84
  for(let i=0;i<3;i++) {
    const len=unit*(1.4+i*.95),h=y-.41+i*.217
    g.block([x,h,z],len,.182,unit*.79,i%2?blue:timber,.024)
    g.block([x,h+.06,z],unit*.76,.175,len,i%2?lacquer:blue,.014)
    for(const s of signs) {
      g.block([x+s*(len*.5-.095),h+.104,z],.211,.212,unit*.89,bronze,.022)
      g.block([x,h+.145,z+s*(len*.5-.099)],unit*.84,.16,.222,gold,.022)
    }
  }
}
export function lantern(g:Geo,x:number,y:number,z:number,scale=1) {
  const lamp=new Geo()
  lamp.beam([0,0,0],[0,-.42,0],.018,.018,bronze,5)
  lamp.beam([0,-.33,0],[0,-.42,0],.171,.255,ink,10)
  lamp.beam([0,-.39,0],[0,-.45,0],.249,.249,gold,10)
  lamp.rings([[-1.07,.18],[-.98,.292],[-.79,.345],[-.63,.345],[-.51,.292],[-.415,.18]],tint(0xff542a,1.65),14)
  for(let i=0;i<6;i++){
    const a=i*TAU/6
    stripe(lamp,t=>{
      const r=.21+.141*Math.sin(t*Math.PI)
      return [r*Math.cos(a),-.415-t*.646,r*Math.sin(a)]
    },4,.01,bronze)
  }
  lamp.beam([0,-1.075,0],[0,-1.01,0],.21,.25,gold,10)
  lamp.beam([0,-1.15,0],[0,-1.07,0],.14,.21,ink,10)
  lamp.beam([0,-1.18,0],[0,-1.56,0],.024,.053,lacquer)
  lamp.orb([0,-1.19,0],.065,.079,.065,gold,8,4)
  g.append(lamp,x,y,z,0,scale)
}
export function plaque(text:string,w:number,h:number,x:number,y:number,z:number,angle=0) {
  const canvas=document.createElement('canvas')
  canvas.width=768;canvas.height=Math.round(canvas.width*h/w)
  const ctx=canvas.getContext('2d')!,width=canvas.width,height=canvas.height
  ctx.fillStyle='#0f2935';ctx.fillRect(0,0,width,height)
  ctx.strokeStyle='#deb87a'
  for(const pad of [6,16]){ctx.lineWidth=pad===6?6:2;ctx.strokeRect(pad,pad,width-pad*2,height-pad*2)}
  ctx.fillStyle='#ffdd94'
  const size=height*.74
  ctx.font='600 '+size+'px "STKaiti","KaiTi","Noto Serif SC",serif'
  ctx.textAlign='center';ctx.textBaseline='middle'
  for(let i=0;i<text.length;i++)ctx.fillText(text[i],width*.12+width*.76*(i+.5)/text.length,height*.52)
  const tex=new T.CanvasTexture(canvas)
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex}))
  mesh.position.set(x,y,z)
  mesh.rotation.y=angle
  return mesh
}
