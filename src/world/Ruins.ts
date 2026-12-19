import * as T from 'three'
import { Physics } from '../core/Physics'
import { Geo, mix, Point, tint } from '../utils/Geometry'
import { rng, TAU } from '../utils/math'
import { arena, cave, vault, RUINS_Y, shrine } from '../data/places'
import { annulus, compass, stoneLight } from './Courtyard'
import { bronze, granite, ink, marble, slate } from './Architecture'
import { Boulders, crag } from './Boulders'
import { Vegetation } from './Vegetation'

const sides=[-1,1]
function monolith(g:Geo,x:number,y:number,z:number,h:number,w:number,broken:boolean,seed:number) {
  const rand=rng(seed)
  g.block([x,y+.17,z],w*1.91,.36,w*1.91,slate,.091)
  g.block([x,y+.46,z],w*1.66,.23,w*1.66,granite,.053)
  g.block([x,y+.691,z],w*1.43,.221,w*1.43,bronze,.045)
  const a=w*.5
  const p=(i:number,t:number):Point=>{
    const angle=i*TAU/8+TAU/16
    const k=(1-.11*t)*a
    return [x+Math.cos(angle)*k,y+.77+(h-.77)*t+(broken?t*(Math.sin(i*132+seed)*.51+.47*Math.cos(angle)):0),z+Math.sin(angle)*k]
  }
  for(let i=0;i<8;i++) {
    const j=(i+1)%8
    g.quad(p(i,0),p(i,1),p(j,1),p(j,0),mix(0x687487,0x979891,rand()*.3),0x9ea9ad)
    g.triangle(p(i,1),p(j,1),[x,y+h,z],0x69845a)
  }
  if(h>2.4) for(let n=0;n<2;n++){
    const uy=y+1+n*.31
    g.beam([x,uy,z],[x,uy+.135,z],w*.545,w*.551,n?slate:bronze,8)
  }
  if(!broken) {
    g.block([x,y+h-.12,z],w*1.12,.26,w*1.12,bronze,.048)
    g.block([x,y+h+.21,z],w*1.62,.47,w*1.62,slate,.08)
    g.block([x,y+h+.51,z],w*1.84,.19,w*1.84,marble,.032)
    g.block([x,y+h+.681,z],w*1.57,.17,w*1.57,0x728e56)
    for(const s of sides) {
      const dz=z+s*a*.959
      g.block([x,y+h*.55,dz],.112,h*.545,.04,ink)
      g.quad([x,y+h*.71,dz+.025*s],[x-.226,y+h*.58,dz+.025*s],[x,y+h*.45,dz+.025*s],[x+.226,y+h*.58,dz+.025*s],bronze)
      g.quad([x,y+h*.637,dz+.035*s],[x-.121,y+h*.58,dz+.035*s],[x,y+h*.523,dz+.035*s],[x+.121,y+h*.58,dz+.035*s],tint(0x3afef1,1.6))
    }
  }
}

export class Ruins {
  readonly group=new T.Group()
  private ruins=new T.Group()
  private valley=new T.Group()
  private seal=new T.Group()
  private glyph:T.Mesh
  constructor(private physics:Physics,private rocks:Boulders,private trees:Vegetation,private material:T.Material) {
    this.group.name='沉星古迹'
    this.group.add(this.ruins,this.valley)
    const g=new Geo()
    this.colonnade(g)
    this.floor(g)
    this.arch(g)
    this.ruins.add(g.mesh(this.material))
    this.ruins.position.set(arena.x,RUINS_Y,arena.z)
    this.grotto(vault.x,5,-183,0,true)
    this.grotto(cave.x,7.5,cave.z,Math.PI*.5,false)
    const ring=new Geo()
    for(let i=0;i<3;i++)annulus(ring,0,0,0,.98+i*.154,.027,tint(0x65ffe8,2.4),68)
    compass(ring,0,.02,0,1.08,tint(0x51ffe4,2.7),tint(0xf8b96a,2.4))
    this.glyph=ring.mesh(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.84,depthWrite:false}),false,false)
    this.glyph.rotation.x=Math.PI*.5
    this.seal.add(this.glyph)
    this.seal.position.set(shrine.x+2.7,RUINS_Y+1.91,shrine.z-.31)
    this.group.add(this.seal)
  }
  private colonnade(g:Geo) {
    const rand=rng(2123),{x:ax,z:az}=arena
    for(let i=1;i<24;i++) {
      if(i===12||i===6||i===18)continue
      const a=i*TAU/24
      const x=23.64*Math.sin(a),z=23.64*Math.cos(a)
      const broken=rand()>.52,h=broken?2.4+rand()*4:8.81
      monolith(g,x,0,z,h,1.77,broken,736+i)
      this.physics.disc(ax+x,az+z,1.056,RUINS_Y,RUINS_Y+h+.66,true)
      if(i===1 || i===23 || i===2 || i===22 || !broken && rand()>.4) {
        const next=a+(i<12?1:-1)*TAU*.029
        const end:Point=[23.64*Math.sin(next),h+.91,23.64*Math.cos(next)]
        if (h>5)g.beam([x,h+.91,z],end,.823,.62,slate,5)
      }
      for(let k=0;k<6;k++) {
        const u=x+(rand()-.5)*4.94,v=z+(rand()-.5)*5.25
        if(Math.hypot(u,v)<21.12)continue
        const r=.35+rand()*.87
        this.rocks.place(this.rocks.boulder,ax+u,RUINS_Y,az+v,r,r*.76,rand()*TAU)
      }
      this.trees.place(this.trees.bush,ax+x,az+z+1.44,1.2+rand()*.74,a,RUINS_Y)
    }
    for(const s of sides) {
      for(let j=0;j<9;j++) {
        const x=s*(27.77+rand()*.9),z=-22.91+j*5.42
        const h=2.1+rand()*3.6
        if(j===4||j===5)continue
        g.block([x,h*.5,z],1.49,h,5.53,0x798583,.176)
        g.block([x,h,z],1.77,.32,5.46,0x69894d,.063)
        this.physics.add(ax+x,az+z,.79,2.78,RUINS_Y-.37,RUINS_Y+h)
        if(j%3===0)this.trees.place(this.trees.pine,ax+x+s,az+z,1.22,j,RUINS_Y)
      }
      for(let j=0;j<3;j++) {
        const z=26+j*5,x=6.3*s,h=j===1?3.56:6.95
        monolith(g,x,0,z,h,1.49,j===1,829+j)
        this.physics.disc(ax+x,az+z,.955,RUINS_Y,RUINS_Y+h+.64,true)
      }
      g.block([s*13.46,3.26,31],7.38,1.32,1.6,granite,.15)
      for(let j=0;j<2;j++){
        const x=s*(10.61+5.91*j)
        monolith(g,x,0,31,1.966,1.27,false,95+j)
        this.physics.disc(ax+x,az+31,.93,RUINS_Y,RUINS_Y+3.88,true)
      }
      this.physics.add(ax+s*13.46,az+31,3.69,.8,RUINS_Y+2.6,RUINS_Y+3.96)
    }
    // The broken star tablet is offset to leave the ancient avenue open.
    monolith(g,2.7,0,34.95,3.67,1.31,true,21)
    this.physics.disc(ax+2.7,az+34.95,.81,RUINS_Y,RUINS_Y+3.74,true)
    stoneLight(g,-2.75,.06,34.94,.87)
    this.physics.disc(ax-2.75,az+34.94,.33,RUINS_Y,RUINS_Y+1.81)
  }
  private floor(g:Geo) {
    const rand=rng(826)
    for(let j=0;j<9;j++){
      const r=j*2.31,span=2.29,n=Math.max(12,Math.ceil(r*2.7))
      for(let i=0;i<n;i++) {
        const a=(i+(j%2?.5:0))*TAU/n
        const c=mix(0x505e70,0x909394,rand()*.69)
        annulus(g,0,.075+rand()*.014,0,r,span,c,4,a,TAU/n-.0017)
      }
    }
    this.physics.disc(arena.x,arena.z,20.8,RUINS_Y-.35,RUINS_Y+.09,true)
    for(let i=0;i<8;i++){
      const a=i*TAU/8
      annulus(g,0,.098,0,16.6,.4,ink,14,a+.046,TAU/8-.092)
      annulus(g,0,.101,0,16.8,.055,bronze,14,a+.046,TAU/8-.092)
    }
    compass(g,0,.096,0,11.07,0xb79260,0x374c59)
    for(let j=0;j<12;j++) {
      for(let i=-2;i<=2;i++) {
        const x=i*1.54,z=21+j*1.42
        g.block([x,.016,z],1.52,.093,1.407,mix(0x738181,0x95958a,rand()),.032)
      }
    }
  }
  private arch(g:Geo) {
    const {x:cx,z:cz}=arena
    for(const s of sides) {
      const x=s*6.06,z=-23.42
      monolith(g,x,0,z,12.3,2.96,false,210)
      this.physics.disc(cx+x,cz+z,1.83,RUINS_Y,RUINS_Y+12.94,true)
      for(let j=0;j<3;j++){
        const w=8.3-j*.58
        g.block([s*6.54,13.56+j*.61,z],w,.56,3.11-j*.236,j%2?bronze:slate,.112)
      }
      for(let j=0;j<11;j++){
        const a=-.68+j*.217,b=a+.196
        const pos=(t:number,r:number):Point=>[s*Math.cos(t)*r,6.58+Math.sin(t)*r,z-1.52]
        g.quad(pos(a,6.26),pos(a,7.39),pos(b,7.39),pos(b,6.26),0x8ea7a6,slate)
        g.beam(pos(a,6.23),pos(b,6.23),.091,.091,bronze,6)
        g.beam(pos(a,7.47),pos(b,7.47),.111,.106,bronze,6)
      }
    }
    for(let i=0;i<5;i++)g.block([0,.21+i*.34,-23.71-i*.72],13.45,.41,7.48-i*.75,granite,.061)
    for(let i=0;i<5;i++)this.physics.add(cx,cz-23.71-i*.72,6.73,(7.48-i*.75)*.5,RUINS_Y,RUINS_Y+.41+i*.34)
  }
  private grotto(x:number,y:number,z:number,yaw:number,ancient:boolean) {
    const rand=rng(ancient?761:815),rock=new Geo(),decor=new Geo()
    const c=Math.cos(yaw),s=Math.sin(yaw)
    const collider=(u:number,v:number,w:number,d:number,base:number,top:number)=>this.physics.add(x+c*u+s*v,z-s*u+c*v,w/2,d/2,y+base,y+top,yaw)
    for(const sign of sides) {
      collider(sign*5.94,0,4.24,20,-.76,6.64)
      for(let j=0;j<11;j++){
        const u=sign*(6.25+rand()*.81),v=-10+j*1.94
        const piece=crag(j*17+491,9,j%3===0,0x465769)
        for(let k=1;k<piece.positions.length;k+=3)piece.positions[k]*=2.1+rand()*.43
        rock.append(piece,u,-.36,v,rand()*TAU,3.1)
      }
      if(ancient)monolith(decor,sign*3.82,0,10.52,4.31,1.29,false,7)
      for(let j=0;j<4;j++) {
        const v=7.98-j*3.8,u=sign*3.19
        stoneLight(decor,u,0,v,.72)
        for(let k=0;k<4;k++) {
          const px=u+rand()*1.21-.6,pz=v+rand()*.94-.49
          const end:Point=[px+rand()*.39,.61+rand()*1.14,pz]
          decor.beam([px,-.14,pz],end,.169,.081,tint(ancient?0x7f62e4:0x14c3b7,1.17),5)
          decor.beam(end,[end[0],end[1]+.31,end[2]],.081,0,tint(ancient?0xb097ff:0x8cfffb,2.42),5)
        }
      }
    }
    rock.block([0,3.25,-9.79],12.3,7.4,3.5,0x414e63,.32)
    collider(0,-9.79,12.3,3.5,-1,7.28)
    collider(0,-.18,12.7,21.68,4.93,9.12)
    rock.block([0,6.8,-.18],13.48,3.76,21.76,0x46566c,.72)
    for(let j=0;j<18;j++){
      rock.append(crag(31+j,9,j%2===0),rand()*8.7-4.36,6.32,rand()*16-8,rand()*TAU,rand()*1.87+3.12)
    }
    for(let j=0;j<21;j++) {
      const u=(rand()-.5)*8.14,v=(rand()-.5)*16.26
      rock.beam([u,5.15,v],[u-.21,3.53+rand()*1.12,v],.39,.02,0x596275,5)
    }
    // Dark moss floor and a dais for the cache, both below the overhead rock bridge.
    decor.block([0,.015,0],7.9,.11,16.71,0x3e5357,.05)
    collider(0,0,7.9,16.71,-.23,.07)
    compass(decor,0,.092,-4,2.39,bronze,slate)
    const model=new T.Group()
    model.add(rock.mesh(this.rocks.stone),decor.mesh(this.material))
    model.position.set(x,y,z);model.rotation.y=yaw
    model.name=ancient?'伏魔地宫':'听泉洞'
    if(ancient) {model.position.sub(this.ruins.position);this.ruins.add(model)}
    else this.valley.add(model)
  }
  update(p:T.Vector3,time:number) {
    this.ruins.visible=Math.hypot(p.x-arena.x,p.z-arena.z)<410
    this.valley.visible=Math.hypot(p.x-cave.x,p.z-cave.z)<285
    this.seal.visible=this.ruins.visible
    this.glyph.rotation.z=time*.24
    this.glyph.position.y=.08*Math.sin(time*1.92)
  }
}
