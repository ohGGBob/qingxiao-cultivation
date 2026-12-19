import * as T from 'three'
import { Physics } from '../core/Physics'
import { roofHeight } from './Architecture'
import { furnish } from './Interior'
import { Geo, Point, tint } from '../utils/Geometry'
import { TAU } from '../utils/math'
import { blue, bronze, gold, granite, ink, jade, lacquer, lantern, marble, paper, pillar, plaque, roof, slate, timber, white } from './Architecture'

type Rect=(x:number,z:number,w:number,d:number,bottom:number,top:number,floor?:boolean,camera?:boolean,profile?:(x:number,z:number)=>number)=>void
const sides=[-1,1]
export class Halls {
  readonly group=new T.Group()
  private list:{near:T.Group,far:T.Mesh,p:T.Vector3,detail:number}[]=[]
  constructor(private physics:Physics,private material:T.Material) {this.group.name='青岚宗与仙阙'}
  private make(name:string,x:number,y:number,z:number,yaw:number,detail:number,
    build:(g:Geo,far:boolean,add:Rect,group:T.Group)=>void) {
    const add:Rect=(cx,cz,w,d,bot,top,floor=true,camera=true,profile)=>{
      const c=Math.cos(yaw),s=Math.sin(yaw)
      this.physics.add(x+c*cx+s*cz,z-s*cx+c*cz,w*.5,d*.5,y+bot,y+top,yaw,false,floor,camera,
        profile?(u,v)=>y+profile(u,v):undefined)
    }
    const geo=new Geo(),simple=new Geo(),near=new T.Group()
    build(geo,false,add,near)
    near.add(geo.mesh(this.material))
    build(simple,true,()=>{},new T.Group())
    const far=simple.mesh(this.material,false,false)
    for(const model of [near,far]){
      model.name=name
      model.position.set(x,y,z)
      model.rotation.y=yaw
      this.group.add(model)
    }
    this.list.push({near,far,p:near.position,detail})
  }
  update(p:T.Vector3) {
    for(const {near,far,p:loc,detail} of this.list) {
      const d=p.distanceTo(loc)
      near.visible=d<detail
      far.visible=!near.visible && d<472
    }
  }
  gate(x:number,y:number,z:number,yaw=0) {
    this.make('青岚山门',x,y,z,yaw,115,(g,far,add,group)=>{
      const h=6.68
      for(const sign of sides) {
        for(const front of sides) {
          const cx=sign*3.76,cz=front*1.36
          pillar(g,cx,0,cz,h,.294,far)
          add(cx,cz,.72,.72,0,h,false)
          if(!far) {
            lantern(g,sign*3.31,h-.64,front*2.14,1.16)
            g.beam([cx,4.66,cz],[sign*2.02,6.15,cz],.129,.18,timber,8)
            g.beam([cx,4.89,cz],[sign*2.1,6.31,cz],.073,.113,gold,6)
            g.block([cx,3.62,front*1.647],.475,3.83,.084,timber,.04)
            for(const k of sides)g.block([cx+k*.191,3.62,front*1.696],.02,3.68,.017,gold)
            for(let i=0;i<7;i++) {
              const cy=2.12+.5*i
              g.quad([cx,cy+.18,front*1.704],[cx+.101,cy,front*1.704],[cx,cy-.18,front*1.704],[cx-.101,cy,front*1.704],gold)
            }
          }
        }
        const outer=8.32*sign
        for(const j of sides){
          pillar(g,outer,0,j*.87,4.38,.22,far)
          add(outer,j*.87,.54,.54,0,4.38,false)
          g.block([sign*6.03,3.92,j*.87],4.64,.5,.34,blue)
          if(!far)lantern(g,sign*7.57,4.03,j*1.26,.84)
        }
        roof(g,sign*6.65,4.55,0,6.48,4.38,1.59,far,'gate')
        add(sign*6.65,0,6.48,4.38,3.69,6.97,true,true,roofHeight(4.55,6.48,4.38,1.59,'gate'))
        g.block([sign*3.74,h-.42,0],.43,.5,4.54,blue)
        if(!far){
          g.block([sign*3.74,h-.72,0],.45,.066,4.4,gold)
          g.block([sign*3.74,h-.79,0],.44,.061,4.46,lacquer)
        }
      }
      for(const j of sides) {
        g.block([0,h-.38,j*1.36],9.38,.67,.47,blue,.042)
        g.block([0,h-.83,j*1.36],8.51,.29,.49,lacquer)
        if(!far) {
          g.block([0,h-.68,j*1.36],9.41,.082,.5,gold)
          g.block([0,h-.21,j*1.36],9.39,.069,.51,jade)
          g.block([0,h-1.08,j*1.36],7.79,.102,.36,bronze)
          g.block([0,h-.87,j*1.72],3.95,1.54,.27,bronze,.1)
          g.block([0,h-.87,j*1.84],3.71,1.38,.156,ink,.034)
          group.add(plaque('青岚宗',3.61,1.29,0,h-.87,j*1.927,j<0?Math.PI:0))
          for(const sign of sides) {
            for(let i=0;i<6;i++){
              const u=sign*(2.16+i*.242),v=h-.395
              g.quad([u,v+.161,j*1.614],[u+.11,v,j*1.614],[u,v-.162,j*1.614],[u-.11,v,j*1.614],gold)
            }
          }
        }
      }
      g.block([0,h+.018,0],8.16,.175,3.31,timber)
      roof(g,0,h+.33,0,12.1,6.3,2.59,far,'gate')
      add(0,0,8.36,3.45,h-1.12,h+.18)
      add(0,0,12.1,6.3,h+.054,h+3.68,true,true,roofHeight(h+.33,12.1,6.3,2.59,'gate'))
    })
  }
  hall(name:string,x:number,y:number,z:number,w:number,d:number,yaw:number,grand=false) {
    this.make(name,x,y,z,yaw,grand?105:73,(g,far,add,group)=>{
      const base=grand?1.26:.72, h=grand?6.55:4.17,top=base+h, over=grand?2:1.38
      const a=w/2,b=d/2
      const steps=grand?7:4,stepW=grand?8.3:4
      g.block([0,base*.49,0],w+2.52,base,d+2.52,granite,.087)
      g.block([0,base-.13,0],w+2.75,.26,d+2.75,marble,.07)
      add(0,0,w+2.75,d+2.75,-.84,base)
      for(let i=0;i<steps;i++) {
        const cz=b+1.36+(steps-i)*.39-.19,sy=base*(i+1)/steps
        g.block([0,sy-.135,cz],stepW,.27,.418,i%2?marble:0xcac7bd,.024)
        add(0,cz,stepW,.402,-.22,sy)
      }
      for(const sign of sides) {
        g.block([sign*a,base+h*.48,-.64],.26,h*.96,d-1.28,white)
        g.block([sign*a,base+.34,-.64],.4,.68,d-1.27,slate)
        g.block([sign*a,top-.39,0],.44,.58,d+1.23,blue)
        add(sign*a,-.64,.32,d-1.28,base,top,false)
        if(!far) {
          const support=(s:number):Point=>[sign*(stepW*.5+.16),base*s+.37,b+1.28+(1-s)*.39*steps]
          g.beam(support(0),support(1),.17,.17,marble,6)
          for(let i=0;i<=2;i++) {
            const [sx,sy,sz]=support(i*.5)
            g.block([sx,sy-.177,sz],.41,.92,.41,marble,.04)
            g.orb([sx,sy+.32,sz],.19,.24,.19,bronze,8,5)
          }
        }
      }
      g.block([0,base+h*.5,-b],w,h,.26,white)
      g.block([0,base+.41,-b],w+.22,.81,.35,granite)
      add(0,-b,w,.33,base,top,false)
      const n=grand?5:3,bay=w/n
      for(let i=0;i<=n;i++) {
        const u=i*bay-a
        pillar(g,u,base,b,h,grand?.268:.195,far)
        add(u,b,grand?.54:.39,grand?.54:.39,base,top,false)
        if(!far && (i===0||i===n||grand&&i>1&&i<n-1))lantern(g,u,top-.38,b+.72,grand?1.18:.81)
        if (i===n) continue
        const cx=u+bay/2,cz=b-1.49
        if(i===(n-1)/2) {
          if(!far){
            for(const sign of sides) {
              g.block([sign*(bay*.5-.36),base+h*.41,cz],.72,h*.82,.26,lacquer,.023)
              g.orb([sign*(bay*.5-.51),base+1.23,cz+.176],.094,.096,.069,gold,9,5)
              add(sign*(bay*.5-.36),cz,.72,.29,base,top,false)
            }
          }
        } else {
          g.block([cx,base+h*.48,cz],bay,h*.96,.21,timber)
          g.block([cx,base+h*.515,cz+.116],bay-.24,h*.55,.06,tint(paper,1.15))
          if(!far) {
            for(let j=1;j<9;j++){
              const sx=cx+bay*(j/9-.5)
              g.block([sx,base+h*.515,cz+.147],.053,h*.55,.089,j%3===0?lacquer:timber)
            }
            for(let j=0;j<6;j++)g.block([cx,base+h*(.239+j*.11),cz+.15],bay-.17,.052,.109,timber)
            g.block([cx,base+h*.18,cz+.147],bay-.24,h*.075,.092,lacquer)
          }
          add(cx,cz,bay,.26,base,top,false)
        }
        if(!far) for(const sign of sides) g.block([sign*(a+.15),base+h*.52,-b+(i+.5)*(d-1.34)/n],.178,h*.98,.193,lacquer)
      }
      g.block([0,top-.37,b],w+1.96,.61,.43,blue)
      g.block([0,top-.69,b],w+.85,.093,.47,gold)
      g.block([0,top-.85,b],w+.38,.23,.46,lacquer)
      g.block([0,top-.02,0],w+.76,.14,d+.91,timber)
      add(0,b,w,.48,top-.97,top,false)
      const rise=grand?3.15:2.54
      roof(g,0,top+.28,0,w+over*2,d+over*2,rise,far)
      add(0,0,w+2*over,d+2*over,top-.43,top+rise+1.24,true,true,roofHeight(top+.28,w+over*2,d+over*2,rise))
      if (!far) {
        furnish(name,g,group,add,w,d,base,h,grand)
        const bw=grand?4.5:2.68,bh=grand?1.43:.93
        g.block([0,top-.79,b+.33],bw+.21,bh+.22,.26,bronze,.046)
        group.add(plaque(name,bw,bh,0,top-.79,b+.467))
        // A low altar and scroll recess remain accessible through the central bay.
        g.block([0,base+.42,-b+1.45],w*.41,.84,1.21,timber,.08)
        g.block([0,base+.87,-b+1.45],w*.42,.12,1.23,bronze,.03)
        add(0,-b+1.45,w*.42,1.25,base,base+.93)
        g.block([0,base+h*.54,-b+.22],w*.35,h*.77,.22,ink,.064)
        for(let j=0;j<36;j++) {
          const angle=j*TAU/36,to=angle+TAU/36
          const p=(a:number):Point=>[Math.cos(a)*h*.267,base+h*.565+Math.sin(a)*h*.267,-b+.36]
          g.beam(p(angle),p(to),.034,.031,gold,4,false)
        }
        for(const s of sides) {
          lantern(g,s*w*.14,base+2.53,-b+1.43,.74)
          g.beam([s*w*.14,base+.93,-b+1.43],[s*w*.14,base+2.56,-b+1.43],.042,.04,bronze)
        }
      }
      if (grand) {
        const y2=top+3.62
        g.block([0,top+1.77,0],w*.714,3.29,d*.71,lacquer)
        g.block([0,top+2.42,0],w*.735,1.38,d*.72,blue)
        g.block([0,y2-.51,0],w*.81,.081,d*.82,gold)
        if(!far) for(let i=-4;i<=4;i++) {
          for(const s of sides) g.block([i*w*.083,top+2.52,s*d*.371],.22,2.03,.24,lacquer)
        }
        roof(g,0,y2,0,w*.94,d+.84,3.77,far)
        add(0,0,w*.74,d*.73,top+.11,y2-.065)
        add(0,0,w*.94,d+.84,y2-.245,y2+4.67,true,true,roofHeight(y2,w*.94,d+.84,3.77))
      }
    })
  }
  pavilion(name:string,x:number,y:number,z:number,size:number,levels=1) {
    this.make(name,x,y,z,0,88,(g,far,add,group)=>{
      g.block([0,.128,0],size+.97,.256,size+.97,marble,.055)
      add(0,0,size+.97,size+.97,-.33,.256)
      for(let i=0;i<levels;i++){
        const w=size-i*.71,b=.26+i*3.82,h=i?2.64:3.64
        for(const a of sides)for(const c of sides) {
          pillar(g,a*w*.395,b,c*w*.395,h,.17,far)
          if(!far && i===0)lantern(g,a*w*.461,b+h-.16,c*w*.449,.75)
          add(a*w*.395,c*w*.395,.36,.36,b,b+h,false)
        }
        g.block([0,b+h-.05,0],w-.2,.19,w-.2,timber)
        if(i) {
          g.block([0,b+h*.41,0],w*.81,h*.82,w*.81,blue)
          if(!far) for(const sign of sides) {
            for(const angle of [0,Math.PI*.5]){
              const facade=new Geo()
              facade.block([0,0,sign*w*.411],w*.71,h*.56,.087,tint(paper,1.14))
              for(let j=-6;j<=6;j++) facade.block([j*w*.057,0,sign*w*.423],j%3===0?.13:.057,h*.68,.11,j%3===0?lacquer:timber)
              for(const k of [-1,0,1])facade.block([0,k*h*.243,sign*w*.424],w*.76,.092,.116,timber)
              facade.block([0,-h*.332,sign*w*.43],w*.82,.082,.131,gold)
              g.append(facade,0,b+h*.47,0,angle)
            }
          }
        }
        roof(g,0,b+h+.19,0,w+1.74,w+1.74,2.45,far,'pagoda')
        if(i)add(0,0,w*.81,w*.81,b,b+h-.07)
        add(0,0,w+1.74,w+1.74,b+h-.21,b+h+3.32,true,true,roofHeight(b+h+.19,w+1.74,w+1.74,2.45,'pagoda'))
      }
      if(!far)group.add(plaque(name,2.56,.74,0,3.24,size*.43))
    })
  }
}
