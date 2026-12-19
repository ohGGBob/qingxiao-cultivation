import * as T from 'three'
import { Physics } from '../core/Physics'
import { Geo, mix, Point, tint, Tint } from '../utils/Geometry'
import { rng, TAU } from '../utils/math'
import { bladeRack } from './Props'
import { SECT_Y, bridge } from '../data/places'
import { blue, bronze, gold, granite, ink, lacquer, lantern, marble, pillar, slate, timber, white } from './Architecture'

const signs=[-1,1]
export function annulus(g:Geo,x:number,y:number,z:number,r:number,width:number,c:Tint,n=72,start=0,sweep=TAU) {
  const p=(u:number,v:number):Point=>[x+Math.sin(start+u*sweep)*(r+v*width),y,z+Math.cos(start+u*sweep)*(r+v*width)]
  g.grid(n,1,p,c,true)
}
export function compass(g:Geo,x:number,y:number,z:number,r:number,c:Tint,alt:Tint) {
  const at=(a:number,rr:number):Point=>[x+Math.sin(a)*rr*r,y,z+Math.cos(a)*rr*r]
  for(const [rr,w] of [[.15,.023],[.33,.01],[.72,.012],[.825,.008],[.96,.023],[1,.006]])annulus(g,x,y,z,rr*r,w*r,c,96)
  for(let j=0;j<8;j++){
    const a=j*TAU/8
    g.quad(at(a,.176),at(a+.134,.31),at(a,.70),at(a-.134,.31),j%2?alt:c)
    g.triangle(at(a+.166,.35),at(a+.616,.35),at(a+.391,.57),alt)
    annulus(g,x,y,z,.906*r,.013*r,c,12,a+.093,TAU/8-.186)
    for(let i=0;i<5;i++) {
      const b=a+i*TAU/40
      g.triangle(at(b-.021,.83),at(b+.021,.83),at(b,i===0?.949:.876),c)
    }
  }
}
export function balustrade(g:Geo,from:Point,to:Point,n:number,wood=false) {
  const [x,y,z]=from,dx=to[0]-x,dy=to[1]-y,dz=to[2]-z
  const p=(t:number,h=0):Point=>[x+dx*t,y+dy*t+h,z+dz*t]
  const main=wood?lacquer:marble,trim=wood?timber:granite
  g.beam(p(0,.77),p(1,.77),.083,.083,main,8)
  g.beam(p(0,.33),p(1,.33),.058,.058,trim,6)
  g.beam(p(0,.7),p(1,.7),.021,.021,wood?gold:white,6)
  for(let i=0;i<=n;i++){
    const [sx,sy,sz]=p(i/n)
    g.block([sx,sy+.47,sz],.21,.94,.21,main,.027)
    g.block([sx,sy+.12,sz],.31,.24,.31,trim,.027)
    g.block([sx,sy+.94,sz],.28,.094,.28,wood?gold:white,.024)
    g.beam([sx,sy+.98,sz],[sx,sy+1.14,sz],.138,.048,wood?blue:marble,6)
    if(i<n){
      for(let j=1;j<4;j++){
        const t=(i+j/4)/n
        g.beam(p(t,.31),p(t,.76),.042,.04,main,5)
      }
    }
  }
}
export function stoneLight(g:Geo,x:number,y:number,z:number,s=1) {
  const lamp=new Geo()
  lamp.block([0,.095,0],.74,.19,.74,granite,.045)
  lamp.block([0,.235,0],.54,.09,.54,marble,.024)
  lamp.beam([0,.28,0],[0,.86,0],.186,.142,slate,8)
  lamp.beam([0,.73,0],[0,.916,0],.22,.359,granite,8)
  lamp.block([0,.969,0],.679,.113,.679,marble,.02)
  lamp.block([0,1.294,0],.417,.571,.417,tint(0xffb449,2))
  for(const i of signs)for(const j of signs) lamp.block([i*.219,1.294,j*.219],.066,.586,.066,ink)
  lamp.block([0,1.589,0],.706,.094,.706,granite,.02)
  for(const i of signs) {
    const p=.47*i
    lamp.quad([-.47,1.58,p],[.47,1.58,p],[.129,1.873,.129*i],[-.129,1.873,.129*i],ink,slate)
    lamp.quad([p,1.58,-.47],[p,1.58,.47],[.129*i,1.873,.129],[.129*i,1.873,-.129],ink,slate)
  }
  lamp.orb([0,1.956,0],.14,.16,.14,bronze,8,5)
  g.append(lamp,x,y,z,0,s)
}

export class Courtyard {
  readonly group=new T.Group()
  private grounds=new T.Group()
  private crossing=new T.Group()
  constructor(private physics:Physics,material:T.Material) {
    this.group.name='青岚宗庭院'
    this.group.add(this.grounds,this.crossing)
    const paving=new Geo(),props=new Geo()
    this.pave(paving)
    this.decorate(props)
    this.gallery(props)
    this.grounds.add(paving.mesh(material,false),props.mesh(material))
    this.grounds.position.y=SECT_Y
    const bridgeGeo=new Geo()
    this.woodBridge(bridgeGeo)
    this.crossing.add(bridgeGeo.mesh(material))
    this.crossing.position.set(bridge.x,5.4,bridge.z)
  }
  private pave(g:Geo) {
    const rand=rng(918)
    const platform=(x:number,z:number,w:number,d:number,y:number,cols:number,rows:number)=>{
      this.physics.add(x,z,w*.5,d*.5,SECT_Y-.54,SECT_Y+y)
      const dx=w/cols,dz=d/rows
      g.block([x,y-.15,z],w,.26,d,slate)
      for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
        const cx=x-w/2+dx*(i+.5),cz=z-d/2+dz*(j+.5)
        const col=mix(0x89989c,0xc1bfb1,rand()*.52+.21)
        g.block([cx,y-.056,cz],dx-.014,.112,dz-.013,col,.017)
      }
    }
    platform(0,127.5,34,19,.113,20,14)
    platform(0,102,8.84,32,.105,6,24)
    platform(0,140.5,10.76,8,.105,7,6)
    for(const s of signs){
      platform(s*20,122,6,4.97,.1,4,4)
      platform(s*20,111,6,4.88,.1,4,4)
      platform(s*20,116,3,5.16,.1,2,3)
      platform(s*20,134,6,5,.1,4,4)
      platform(s*13.1,111,7.8,2.37,.044,6,2)
      for(let i=0;i<17;i++){
        const z=87+i*1.87,x=4.28*s
        g.block([x,.116,z],.584,.177,1.858,0x617780,.026)
        g.block([x-s*.47,.111,z],.24,.046,1.853,slate,.01)
        g.block([x-s*.47,.139,z],.051,.024,1.86,bronze)
        g.block([x-s*.73,.107,z],.069,.027,1.854,bronze)
      }
      for(let i=0;i<7;i++) {
        const z=88.72+i*4.46,x=4.27*s
        g.quad([x-.2,.216,z],[x,.216,z-.46],[x+.2,.216,z],[x,.216,z+.46],bronze)
      }
      for(const u of [3.25,3.43]){
        g.block([s*u,.111,102],.047,.014,31.9,0x797254)
      }
      for(let i=0;i<2;i++) {
        const d=i*.18
        g.block([0,.123,127.5+s*(9.21-d)],33.5,.014,.079,slate)
        g.block([s*(16.72-d),.123,127.5],.069,.014,18.44,slate)
      }
    }
    for(let j=0;j<2;j++) {
      const r=j===0?7.23:3.96
      const z=j===0?127.56:102.8
      const y=j===0?.142:.123
      annulus(g,0,y,z,r*.73,r*.28,0x627e83,96)
      annulus(g,0,y,z,0,r*.73,0xa8b3ae,96)
      compass(g,0,y+.011,z,r,0xd7b36c,0x57767a)
      for(let i=0;i<4;i++) {
        const a=i*TAU/4
        annulus(g,0,y+.019,z,r*.77,r*.023,0x354e57,12,a+.137,1.303)
      }
    }
  }
  private decorate(g:Geo) {
    for(const s of signs) {
      for(const z of [99.5,107.2,116.3,139.4]){
        const x=(z>118?5.08:4.79)*s
        stoneLight(g,x,.06,z,.94)
        this.physics.disc(x,z,.32,SECT_Y,SECT_Y+1.89)
      }
      for(const z of [103.63,111.69]) {
        balustrade(g,[4.69*s,.02,z-2.85],[4.69*s,.02,z+2.85],3)
        this.physics.add(4.69*s,z,.13,2.85,SECT_Y,SECT_Y+.92,0,false,false)
      }
      for(const z of [118.33,136.61]) {
        const sgn=z>130?1:-1
        balustrade(g,[s*6.4,.113,z],[s*16.62,.113,z],5)
        this.physics.add(s*11.51,z,5.12,.145,SECT_Y,SECT_Y+.99,0,false,false)
        stoneLight(g,s*6.02,.112,z,.86)
        this.physics.disc(s*6.02,z,.28,SECT_Y,SECT_Y+1.8)
        for(const x of [8.76,15.91]) {
          const u=x*s,v=z+sgn*.87
          pillar(g,u,0,v,3.31,.114)
          g.beam([u-.64,3.31,v],[u+.64,3.31,v],.064,.064,blue)
          g.beam([u,3.34,v],[u,3.91,v],.14,.017,gold,7)
          lantern(g,u+s*.53,3.29,v,.72)
          this.physics.disc(u,v,.18,SECT_Y,SECT_Y+3.71)
        }
      }
      const rack=bladeRack()
      g.append(rack,s*13.42,.12,131.26,s*.36)
      this.physics.add(s*13.42,131.26,1.52,.47,SECT_Y,SECT_Y+1.91,s*.36,false,false)
    }
  }
  private gallery(g:Geo) {
    const plank=0x8e5940
    for(let i=0;i<45;i++) {
      const x=38.25+i*.5
      g.block([x,.034,121],.482,.19,4.46,i%2?timber:plank,.026)
    }
    this.physics.add(49.26,121,11.26,2.22,SECT_Y-.18,SECT_Y+.127)
    for(const sign of signs) {
      const z=121+sign*2.13
      balustrade(g,[38.16,.11,z],[55.1,.11,z],8,true)
      this.physics.add(46.63,z,8.46,.13,SECT_Y,SECT_Y+1,0,false,false)
      g.block([48.25,-.21,z],21,.45,.31,timber)
      for(let i=0;i<4;i++) {
        const x=42.36+i*4.17
        g.beam([x,-15.77,z],[x,0,z],.29,.24,timber,8)
        g.beam([x,-4.4,z],[x+3.44,-.27,z],.127,.13,bronze,6)
        this.physics.disc(x,z,.24,SECT_Y-15.77,SECT_Y-.18)
      }
    }
    for(const z of [115.8,126.2]){
      balustrade(g,[54.97,.21,z],[65.36,.21,z],5,true)
      this.physics.add(60.16,z,5.2,.112,SECT_Y,SECT_Y+1.15,0,false,false)
    }
    balustrade(g,[65.36,.21,115.79],[65.36,.21,126.2],5,true)
    this.physics.add(65.36,121,.113,5.21,SECT_Y,SECT_Y+1.15,0,false,false)
    g.block([60.16,-.013,121],10.71,.49,10.65,timber,.059)
    this.physics.add(60.16,121,5.36,5.33,SECT_Y-.27,SECT_Y+.23)
    for(let j=0;j<22;j++)g.block([60.16,.23,115.96+j*.48],10.54,.11,.467,j%2?plank:0x975f44,.02)
    for(const s of signs)for(const k of signs) {
      const x=60.16+s*4.77,z=121+k*4.77
      g.beam([x,-25,z],[x,-.12,z],.45,.32,timber)
      this.physics.disc(x,z,.42,SECT_Y-25,SECT_Y-.24)
      stoneLight(g,x,.24,z,.81)
    }
  }
  private woodBridge(g:Geo) {
    const rise=(z:number)=>1.91*Math.cos(z*Math.PI/28)
    for(let i=0;i<70;i++) {
      const z=i*.4-13.8,y=rise(z)
      g.block([0,y-.091,z],4.56,.183,.398,i%3?0x96664a:0x87563b,.018)
      this.physics.add(bridge.x,z+bridge.z,2.28,.21,y+4.99,y+5.4)
    }
    for(const s of signs){
      const x=2.08*s
      for(let j=0;j<10;j++){
        const z=j*2.8-14,dy=rise(z)
        const b=rise(z+2.8)
        balustrade(g,[x,dy,z],[x,b,z+2.8],1,true)
        this.physics.add(bridge.x+x,bridge.z+z+1.4,.12,1.4,5.28+Math.min(dy,b),6.3+Math.max(dy,b),0,false,false)
        g.beam([x,dy-.28,z],[x,b-.28,z+2.8],.189,.189,timber,7)
        if(j%2===0) {
          g.beam([x,-6,z],[x,dy,z],.23,.193,timber)
          this.physics.disc(bridge.x+x,bridge.z+z,.22,-.6,5.27+dy)
        }
      }
      for(const k of signs) {
        const z=12.33*k
        g.beam([x,rise(z),z],[x,3.51,z],.131,.131,lacquer)
        g.beam([x-s*.83,3.41,z],[x+s*.32,3.41,z],.084,.084,blue)
        lantern(g,x-s*.56,3.42,z,.86)
      }
    }
  }
  update(p:T.Vector3) {
    this.grounds.visible=Math.hypot(p.x,p.z-121)<199
    this.crossing.visible=Math.hypot(p.x-bridge.x,p.z-bridge.z)<199
  }
}
