import * as T from 'three'
import { Physics } from '../core/Physics'
import { Vista, vistas } from '../data/vistas'
import { Geo, mix, Point, tint } from '../utils/Geometry'
import { rng, TAU } from '../utils/math'
import { blue, bronze, gold, granite, ink, jade, lantern, marble, pillar, roof, slate, timber } from './Architecture'
import { balustrade, compass, stoneLight } from './Courtyard'
import { Halls } from './Halls'
import { crag } from './Boulders'
import { Vegetation } from './Vegetation'
import { swordGeometry } from '../characters/Sword'

const signs=[-1,1]
function tabletName(site:Vista) {
  const canvas=document.createElement('canvas')
  canvas.width=224;canvas.height=704
  const c=canvas.getContext('2d')!
  c.fillStyle='#203b40';c.fillRect(0,0,224,704)
  c.strokeStyle='#bd9664'
  for(const pad of [5,12])c.strokeRect(pad,pad,224-pad*2,704-pad*2)
  c.fillStyle='#ffdfa2';c.textAlign='center';c.textBaseline='middle'
  c.font='126px STXingkai, STKaiti, KaiTi, serif'
  for(let i=0;i<site.name.length;i++)c.fillText(site.name[i],112,194+i*146)
  c.font='42px STKaiti, KaiTi, serif';c.fillStyle='#c2e8d1'
  c.fillText('云岫',112,71)
  c.fillStyle='#af4d32';c.fillRect(76,578,72,74)
  c.font='50px STKaiti, KaiTi, serif';c.fillStyle='#ffdf99';c.fillText('记',112,617)
  const texture=new T.CanvasTexture(canvas)
  texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4
  const m=new T.Mesh(new T.PlaneGeometry(.739,2.31),new T.MeshBasicMaterial({map:texture}))
  m.position.set(0,1.79,.386);m.name=site.name
  return m
}
function bell(g:Geo) {
  g.rings([[.981,.743],[1.12,.738],[1.26,.61],[1.76,.567],[2.44,.537],[2.612,.439],[2.681,.22],[2.7,0]],(u,t)=>mix(0x384a43,0x9c8759,.33+.33*t+.12*Math.cos(u*TAU*6)),32)
  for(const [y,r] of [[1.048,.755],[1.156,.716],[1.617,.599],[2.264,.566],[2.406,.561]]){
    g.rings([[y,r],[y+.042,r]],bronze,28)
  }
  for(let i=0;i<16;i++){
    const a=i*TAU/16
    for(let j=0;j<4;j++) {
      const r=.564-j*.006
      g.orb([Math.sin(a)*r,1.74+j*.129,Math.cos(a)*r],.042,.048,.042,bronze,7,4)
    }
  }
  for(const s of signs){
    g.beam([s*.173,2.598,0],[0,2.968,0],.094,.06,gold)
    pillar(g,1.47*s,0,0,3.64,.171)
    lantern(g,1.91*s,3.36,.16,.76)
  }
  g.block([0,3.209,0],4.45,.261,.268,timber,.052)
  g.beam([0,2.824,0],[0,3.11,0],.042,.045,bronze)
  g.beam([0,.759,0],[0,2.06,0],.078,.084,timber)
  roof(g,0,3.71,0,5.41,3.86,1.89,false,'gate')
}
function sunGate(g:Geo){
  const p=(a:number,r:number,z:number):Point=>[Math.cos(a)*r,3.99+Math.sin(a)*r,z]
  for(let j=0;j<56;j++){
    const a=j*TAU/56,b=a+TAU/56
    g.quad(p(a,3.81,-.189),p(b,3.81,-.189),p(b,3.58,-.189),p(a,3.58,-.189),bronze)
    g.quad(p(a,3.81,.189),p(b,3.81,.189),p(b,3.58,.189),p(a,3.58,.189),j%4?gold:blue)
    g.quad(p(a,3.81,-.19),p(b,3.81,-.19),p(b,3.81,.19),p(a,3.81,.19),slate)
    g.quad(p(a,3.58,-.19),p(b,3.58,-.19),p(b,3.58,.19),p(a,3.58,.19),blue)
    if(j%2===0)g.triangle(p(a-.073,3.818,0),p(a+.073,3.818,0),p(a,j%4?4.128:4.384,0),j%4?bronze:gold)
  }
  g.block([0,.28,0],4.49,.56,1.77,granite,.121)
  g.block([0,.637,0],2.977,.178,1.284,bronze,.074)
  const sword=swordGeometry(true)
  g.append(sword,0,.732,0,0,3.98)
}
export class Vistas {
  readonly group=new T.Group()
  private sites:T.Group[]=[]
  constructor(private physics:Physics,private halls:Halls,private trees:Vegetation,private material:T.Material){
    for(let i=0;i<vistas.length;i++)this.site(vistas[i],i)
    this.group.name='云岫四景'
  }
  private site(v:Vista,i:number) {
    const {x,y,z}=v
    const root=new T.Group(),g=new Geo(),random=rng(32161+59*i)
    root.name=v.name
    root.position.set(x,y,z)
    const orientation=-v.heading
    root.rotation.y=orientation
    const point=(u:number,w:number):[number,number]=>[x+Math.cos(orientation)*u+Math.sin(orientation)*w,z-Math.sin(orientation)*u+Math.cos(orientation)*w]
    const rect=(u:number,w:number,width:number,d:number,bottom:number,top:number)=>{
      const [a,b]=point(u,w)
      this.physics.add(a,b,width/2,d/2,y+bottom,y+top,orientation)
    }
    const post=(u:number,w:number,r:number,h:number)=>{
      const [a,b]=point(u,w)
      this.physics.disc(a,b,r,y,y+h,false)
    }
    g.block([0,.064,0],10.26,.128,10.26,slate,.064)
    rect(0,0,10.26,10.26,-.13,.129)
    for(let j=-3;j<=3;j++)for(let k=-3;k<=3;k++) {
      g.block([j*1.447,.134,k*1.447],1.431,.087,1.428,mix(0x798588,0xb2b2a3,random()*.72),.018)
    }
    compass(g,0,.188,2.66,1.42,bronze,ink)
    rect(0,0,10.11,10.11,.11,.177)
    g.block([0,.277,0],2.05,.321,1.27,granite,.078)
    g.block([0,.449,0],1.69,.17,1.031,marble,.059)
    g.block([0,1.786,0],1.104,2.662,.722,slate,.108)
    g.block([0,3.171,0],1.436,.19,.961,bronze,.034)
    g.block([0,3.298,0],1.281,.131,.853,ink,.027)
    g.orb([0,3.541,0],.151,.206,.151,tint(0x71f5e3,2.43),14,9)
    rect(0,0,1.19,.81,.11,3.38)
    for(const s of signs){
      stoneLight(g,1.688*s,.173,0,.81)
      post(s*1.688,0,.251,1.87)
      balustrade(g,[s*5.01,.167,-4.96],[s*5.01,.167,-1.17],2)
      balustrade(g,[s*5.01,.167,1.16],[s*5.01,.167,4.96],2)
      rect(5.01*s,3.058,.21,3.8,.15,1.01)
      rect(5.01*s,-3.061,.21,3.8,.15,1.01)
      for(let j=0;j<3;j++){
        const u=s*(8.62+random()*3.77),w=(j-1)*7.47+random()*.7
        const [tx,tz]=point(u,w)
        const type=(j+i)%3===1?this.trees.cherry:this.trees.pine
        this.trees.place(type,tx,tz,.91+random()*.53,random()*TAU,y)
        for(let m=0;m<6;m++)this.trees.place(this.trees.bush,tx+random()*3.2-1.6,tz+random()*3.1-1.55,.68+random()*.41,m*.81,y)
        g.append(crag(335+j*16,8,true),u-s*1.22,-.22,w+.61,random()*TAU,1.05)
        post(u-s*1.22,w+.61,.76,.92)
      }
    }
    root.add(tabletName(v))
    if(v.id==='bell'){
      const shrine=new Geo();bell(shrine)
      g.append(shrine,0,0,-8.18)
      rect(0,-8.18,1.41,1.41,.66,2.78)
      rect(0,-8.18,4.36,2.9,3.1,4.77)
      post(-1.47,-8.18,.17,3.61);post(1.47,-8.18,.17,3.61)
    } else if(v.id==='sun'){
      const halo=new Geo();sunGate(halo)
      g.append(halo,0,0,-8.87)
      rect(0,-8.87,4.5,1.8,0,.726)
      post(0,-8.87,.33,5.91)
      for(const s of signs)post(s*3.688,-8.87,.22,5.94)
    } else if(v.id==='crane'){
      const [tx,tz]=point(0,-9.53)
      this.halls.pavilion('归鸿塔',tx,y,tz,6.34,3)
    } else {
      const [tx,tz]=point(0,-9.64)
      this.halls.pavilion('听瀑台',tx,y,tz,6.57)
      g.beam([0,.066,-9.64],[0,.79,-9.64],.34,.279,slate,8)
      g.beam([0,.79,-9.64],[0,.909,-9.64],1.17,1.17,granite,24)
      post(0,-9.64,1.15,.924)
      for(const s of signs) {
        g.beam([s*.41,.906,-9.64],[s*.41,1.058,-9.64],.059,.105,jade,10)
        g.beam([s*.41,1.058,-9.64],[s*.41,1.069,-9.64],.076,.076,0x6a4631,10)
      }
    }
    root.add(g.mesh(this.material))
    this.group.add(root);this.sites.push(root)
  }
  update(p:T.Vector3) {
    for(const s of this.sites)s.visible=s.position.distanceToSquared(p)<297*297
  }
}
