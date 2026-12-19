import { Geo, mix, Point, tint } from '../utils/Geometry'
import { rng, TAU } from '../utils/math'
import { card, Leaf, woodUV } from './Leaves'

type Twig={p:Point,r:number,a:number,tone:number}

function roots(g:Geo,r:number,c:number) {
  for(let i=0;i<6;i++){
    const a=i*TAU/6
    g.beam([0,r*1.55,0],[Math.sin(a)*r*2.52,-.1,Math.cos(a)*r*2.52],r*.53,r*.11,c,5)
  }
}
export function pine(far=false) {
  const g=new Geo(),rand=rng(682),wood=0x634239
  const twigs:Twig[]=[]
  let last:Point=[0,-.46,0]
  const trunk:Point[]=[last,[.21,1.95,-.03],[.07,3.63,.05],[-.37,5.67,.11],[-.45,7.46,.26],[-.14,8.63,.22]]
  if (!far) roots(g,.38,wood)
  g.rings(trunk.map(([x,y,z],i)=>[y,.325*(1-i/5.4),.28*(1-i/5.4),x,z]),(_,t)=>tint(wood,.75+t*.57),far?4:10)
  for(let i=0;i<13;i++) {
    const a=i*2.39+.2,k=1-i/15,v=[2,3,4][Math.floor(i/5)]
    const base=trunk[v],r=(1.6+rand())*k+.16
    const tip:Point=[base[0]+Math.sin(a)*r,3.47+i*.42+rand()*.35,base[2]+Math.cos(a)*r]
    const elbow:Point=[base[0]+Math.sin(a)*r*.57,tip[1]-.45,base[2]+Math.cos(a)*r*.53]
    if(!far) {
      g.beam(base,elbow,k*.14+.033,.071,wood,5,false)
      g.beam(elbow,tip,.071,.031,wood,5,false)
      g.beam(elbow,[tip[0]+.41,tip[1]-.23,tip[2]+.35],.04,.021,wood,4,false)
    }
    twigs.push({p:tip,r:1.66*k+.91,a,tone:.4+rand()*.49})
  }
  woodUV(g)
  for(let i=0;i<twigs.length;i++) {
    const {p,r,a,tone}=twigs[i]
    const leaf=mix(0x145147,0x589543,tone*.63+i*.026)
    const n=far?2:6
    for(let j=0;j<n;j++) {
      const ang=j*TAU/n+a
      const w=far?r*1.65:r*(1.17+rand()*.42)
      card(g,Leaf.Pine,[p[0]+Math.cos(ang)*.22*r,p[1]+(j%2)*.26,p[2]-Math.sin(ang)*.19*r],
        w,w*(j%2?.66:1.06),ang,j%2?.34:1.22,tint(leaf,.78+rand()*.42+i*.013),.51)
    }
  }
  return g
}
export function bamboo(far=false) {
  const g=new Geo(),rand=rng(58),count=far?2:3
  const tips:Twig[]=[]
  for(let j=0;j<count;j++) {
    const a=j*2.54,k=j===1?.76:j===2?.58:1
    const x=Math.sin(a)*.29,z=Math.cos(a)*.31
    const height=9.6*k,r=.055*k+.034
    const sx=Math.sin(a)*.86,sz=Math.cos(a)*.72
    const at=(t:number):Point=>[x+sx*t*t,height*t,z+sz*t*t]
    if (far) {
      g.beam(at(-.05),at(1),r,.029,0x407854,4,false)
    } else {
      let p=at(-.077)
      for(let i=1;i<=13;i++) {
        const t=i/13,end=at(t),c=mix(0x3e7749,0x8da948,t)
        g.beam(p,end,r*(1.02-t*.52),r*(.94-t*.54),tint(c,.76),6,false,c)
        if (i<11) g.beam(at(t-.003),at(t+.002),r*(1.17-t*.54),r*(1.09-t*.54),0x81a95a,6,false)
        p=end
      }
    }
    for(let i=0;i<6;i++){
      const angle=a+i*2.11,high=.43+i*.094+rand()*.06,w=.85+rand()
      const p=at(high)
      const tip:Point=[p[0]+Math.sin(angle)*w*k,p[1]+.62*k,p[2]+Math.cos(angle)*w*k]
      if(!far) g.beam(p,tip,.024,.006,0x629453,4,false)
      tips.push({p:tip,r:(1.9+rand()*.6)*k,a:angle,tone:.2+rand()*.56})
    }
  }
  woodUV(g)
  for(const {p,r,a,tone} of tips) {
    const c=mix(0x226743,0xaac947,tone)
    card(g,Leaf.Bamboo,p,r,r*.95,a,.21,c)
    card(g,Leaf.Bamboo,p,r*1.1,r*.83,a+1.48,.62,c,.56)
    if(!far) card(g,Leaf.Bamboo,[p[0],p[1]-.42,p[2]],r,r*.98,a+.97,1.44,tint(c,.83))
  }
  return g
}
export function floweringTree(far=false,willow=false,broad=false) {
  const g=new Geo(),rand=rng(willow?37:broad?82:421)
  const bark=willow?0x664b3b:0x573038
  let last:Point=[0,-.5,0]
  if (!far) roots(g,.53,bark)
  const branches:Twig[]=[]
  const trunk:Point[]=[last,[.33,1.27,.12],[-.08,2.74,.37],[-.63,3.65,.44],[-.48,4.68,.35],[.14,5.84,-.17],[.37,6.58,-.28]]
  g.rings(trunk.map(([x,y,z],i)=>[y,.54*(1-i/6.7),.5*(1-i/6.7),x,z]),(_,t)=>mix(0x483039,0x88553e,t*.82),far?5:11)
  for(let i=0;i<11;i++){
    const a=i*2.4+.39,k=1-i/13
    const base=trunk[2+Math.floor(i/3)]
    const d=1.2+k*(2.33+rand()*1.15)
    const h=3.93+i*.28+rand()*.67
    const elbow:Point=[base[0]+Math.sin(a)*d*.53,base[1]+.63+k*.39,base[2]+Math.cos(a)*d*.58]
    const tip:Point=[base[0]+Math.sin(a)*d,h,base[2]+Math.cos(a)*d]
    if(!far) {
      g.beam(base,elbow,.17*k+.033,k*.115+.026,bark,7)
      g.beam(elbow,tip,.113*k+.037,.039,bark,6)
      for(let j=0;j<3;j++){
        const dir=a+j*1.96,w=rand()+.52
        const end:Point=[tip[0]+Math.cos(dir)*w,h+.2+rand()*.72,tip[2]+Math.sin(dir)*w]
        g.beam(tip,end,.045,.018,tint(bark,1.35),4,false)
        branches.push({p:end,r:1.34+rand()*.45,a:dir,tone:.41+rand()*.53})
      }
    }
    branches.push({p:tip,r:far?3.9:2.7,a,tone:.29+rand()*.41})
  }
  branches.push({p:[.1,6.93,0],r:3,a:1,tone:.88})
  woodUV(g)
  for(const {p,r,a,tone} of branches){
    const c=willow?mix(0x377946,0xb4c65b,tone):broad?mix(0x22654f,0x9fc04f,tone):mix(0xed637a,0xffd4c4,tone)
    const type=(willow||broad)?Leaf.Broad:Leaf.Blossom
    const n=far?3:5
    for(let j=0;j<n;j++) {
      const b=a+j*2
      const center:Point=[p[0]+Math.sin(b)*.24*r,p[1]+(rand()-.35)*.5,p[2]+Math.cos(b)*.24*r]
      card(g,type,center,r*1.3,r*(j%2?.96:1.33),b,j%2?.34:1.13,tint(c,.88+.36*rand()),.6)
    }
    if (willow && (r>2||rand()>.55)) {
      const l=1.5+rand()*3.1
      for(let j=0;j<(far?1:4);j++){
        const b=a+j*1.8
        card(g,Leaf.Willow,[p[0]+Math.sin(b)*.42*r,p[1]-l*.44,p[2]+Math.cos(b)*.42*r],
          r*.8,l,b,.165,c,1.25)
      }
    }
  }
  return g
}
export function shrub(far=false,reed=false) {
  const g=new Geo()
  for(let i=0;i<(far?3:8);i++) {
    const a=i*2.4
    card(g,reed?Leaf.Reed:Leaf.Bush,[Math.sin(a)*.15,.42,Math.cos(a)*.15],1.25,1+Math.sin(i*11)*.21,a,.24+Math.cos(a)*.25,
      mix(reed?0xb7cb69:0x50944b,0xadc566,i/9),.36)
  }
  return g
}
