import * as T from 'three'
import { Physics } from '../core/Physics'
import { CLIFF_Y } from '../data/places'
import { Geo, tint } from '../utils/Geometry'
import { rng, TAU } from '../utils/math'
import { swordGeometry } from '../characters/Sword'
import { annulus, compass, stoneLight } from './Courtyard'
import { bronze, granite, slate } from './Architecture'
import { Boulders, crag } from './Boulders'
import { Vegetation } from './Vegetation'

const cx=196,cz=2
export class SwordCliff {
  readonly group=new T.Group()
  private suspended:T.Mesh[]=[]
  constructor(physics:Physics,rocks:Boulders,trees:Vegetation,material:T.Material) {
    const rand=rng(668)
    this.group.name='断剑崖 · 千锋冢'
    const g=new Geo(),stone=new Geo()
    for(let i=0;i<18;i++){
      const angle=TAU*i/18
      annulus(g,0,.07,0,6.21,2.19,i%2?slate:granite,6,angle,.347)
      annulus(g,0,.068,0,.01,6.19,0x687579,6,angle,.349)
    }
    compass(g,0,.089,0,6.61,bronze,0x3b515b)
    physics.disc(cx,cz,8.43,CLIFF_Y-.58,CLIFF_Y+.071,true)
    const ancient=swordGeometry(true)
    const relic=ancient.mesh(material)
    relic.position.set(0,15.63,-.72)
    relic.rotation.set(.07,.13,Math.PI-.138)
    relic.scale.set(18.26,16.67,20)
    this.group.add(relic)
    physics.disc(cx-1.17,cz-.71,1.52,CLIFF_Y,CLIFF_Y+18.9)
    for(let i=0;i<37;i++){
      const angle=i*2.399,r=4.36+rand()*8.94
      const x=Math.sin(angle)*r,z=Math.cos(angle)*r
      if(x>0&&Math.abs(z)<3.3||z>0&&Math.abs(x)<2.71)continue
      const scale=.63+rand()*1.76
      const sword=new Geo()
      const a=rand()*.77-.385
      for(let j=0;j<ancient.positions.length;j+=3){
        const x=ancient.positions[j],y=ancient.positions[j+1],z=ancient.positions[j+2]
        const c=new T.Color().fromArray(ancient.colors,j).lerp(new T.Color(0x60717b),.31)
        sword.point([x*Math.cos(a)+y*Math.sin(a),-y*Math.cos(a)+x*Math.sin(a),z],c)
      }
      sword.indices.push(...ancient.indices)
      g.append(sword,x,scale*.94,z,angle+rand(),scale)
      stone.append(crag(i*27,6,false),x,-.15,z,angle,.36+rand()*.29)
      if(scale>1.12)physics.disc(cx+x,cz+z,.24,CLIFF_Y,CLIFF_Y+scale*1.18)
    }
    for(let j=0;j<8;j++){
      const x=-13+rand()*25,z=-12-rand()*5,h=6.32+rand()*9.15
      const column=crag(j+128,8,false,0x526574)
      for(let i=1;i<column.positions.length;i+=3)column.positions[i]*=h/3.7
      stone.append(column,x,-.44,z,rand()*TAU,3.7)
      physics.disc(cx+x,cz+z,2.71,CLIFF_Y-2,CLIFF_Y+h-.57,true)
    }
    // Chiselled slashes cut across the memorial stones.
    for(const side of [-1,1]) {
      stoneLight(g,side*3.59,.04,8.63,1)
      const x=side*8.4
      stone.block([x,3.74,-7.57],3.67,7.94,1.36,slate,.22)
      physics.add(cx+x,cz-7.57,1.86,.7,CLIFF_Y-.16,CLIFF_Y+7.71)
      for(let j=0;j<3;j++){
        const by=1.42+j*1.72, off=side*.16*j
        g.triangle([x-1.36,by-.46,-6.884],[x+1.62,by+1.49+off,-6.884],[x-.21,by+.41,-6.883],0x182e3b)
        g.triangle([x-1.36,by-.46,-6.88],[x+1.05,by+1.16+off,-6.88],[x+.03,by+.42,-6.88],tint(0x73fdef,1.65))
      }
      trees.place(trees.pine,cx+side*14.52,cz-6.12,1.73,side,CLIFF_Y)
      trees.place(trees.cherry,cx+side*11.73,cz+12.22,1.21,side,CLIFF_Y)
    }
    this.group.add(g.mesh(material),stone.mesh(rocks.stone))
    this.group.position.set(cx,CLIFF_Y,cz)
    for(let i=0;i<26;i++) {
      const a=TAU*i/26,r=18+rand()*32
      const x=Math.sin(a)*r,z=Math.cos(a)*r,y=9.77+rand()*25.87,w=1.07+rand()*3.51
      const m=crag(i*17+51,9,i%3===0).mesh(rocks.stone)
      m.position.set(x,y,z);m.scale.set(w,w*(1+rand()*.78),w*.85)
      m.rotation.z=rand()*.61-.31
      m.userData.rest=y
      this.group.add(m);this.suspended.push(m)
      physics.disc(cx+x,cz+z,w*.76,CLIFF_Y+y-w*.29,CLIFF_Y+y+m.scale.y,true)
    }
  }
  update(p:T.Vector3,time:number) {
    this.group.visible=Math.hypot(p.x-cx,p.z-cz)<431
    if(this.group.visible)this.suspended.forEach((m,i)=>{
      m.position.y=m.userData.rest+Math.sin(i+time*.54)*.16
      m.rotation.y=i*23+time*(i%2?-.032:.036)
    })
  }
}
