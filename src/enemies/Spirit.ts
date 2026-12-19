import * as T from 'three'
import { Geo, Point, tint, mix } from '../utils/Geometry'
import { TAU } from '../utils/math'
import { lock } from '../characters/Hair'
import { medal } from '../characters/Jacket'
import { sides } from '../characters/Rig'
import { Enemy } from './Enemy'
import { part } from './Anatomy'

export function spiritModel(root:T.Group,mat:T.Material) {
  const dark=0x242045,iris=0x6e4fb1,glow=tint(0x7be9ff,3.1),violet=tint(0xc88aff,1.31)
  const g=new Geo(),mask=new Geo(),orbit=new Geo()
  g.rings([[-.54,.026,.043,0,.21],[-.327,.175,.165,0,.061],[.017,.214,.198],[.29,.298,.247],[.359,.247,.226],[.507,.055,.11]],(_u,v)=>mix(iris,dark,v),12)
  for(let j=0;j<11;j++){
    const a=j*TAU/11
    const point=(r:number,h:number,q:number):Point=>[Math.sin(a+q)*r,h,Math.cos(a+q)*r]
    g.quad(point(.277,.27,-.301),point(.277,.27,.301),point(.234,-.3,.352),point(.241,-.27,-.166),dark,iris)
    lock(g,[point(.254,.027,0),point(.253,-.412,.136),point(.291,-.661,.73),point(.147,-.917+.159*Math.cos(j*2),1.094)],.086,.054,dark,j%2?iris:violet,[Math.sin(a),0,Math.cos(a)],.033,7)
    lock(g,[point(.143,.165,0),point(.231,.45,.091),point(.324,.668,.363),point(.231,.767+.167*Math.cos(j*4.7),.734)],.097,.063,iris,j%2?glow:violet,[Math.sin(a),0,Math.cos(a)],.012,7)
  }
  const body=part(root,g,mat,'body',[0,1.189,0])
  mask.rings([[-.226,.013,.027,0,-.071],[-.134,.117,.071,0,-.063],[.025,.184,.089,0,-.014],[.142,.156,.074,0,.007],[.246,.017,.013]],0xf5e6ce,10)
  for(const s of sides){
    mask.triangle([s*.021,.017,-.119],[s*.157,.086,-.091],[s*.094,-.027,-.13],dark)
    mask.triangle([s*.052,.008,-.126],[s*.134,.057,-.115],[s*.097,-.013,-.132],glow)
    mask.triangle([s*.061,-.028,-.136],[s*.114,.001,-.139],[s*.092,-.159,-.146],iris)
    mask.beam([s*.107,.109,.028],[s*.202,.389,.135],.078,.006,0xa172c7,6)
  }
  medal(mask,0,.121,-.089,.041,0x483478,glow)
  part(body,mask,mat,'head',[0,.24,-.214])
  const n=44
  for(let j=0;j<n;j++) {
    const point=(q:number,r:number):Point=>[Math.sin(q*TAU/n)*r,Math.cos(q*TAU/n)*r,0]
    orbit.beam(point(j,.468),point(j+1,.468),.012,.012,j%3?0xb997eb:glow,5,false)
    if(j%4===0){
      orbit.triangle(point(j-.88,.467),point(j+.88,.467),point(j,.607),violet)
      orbit.triangle(point(j-.44,.471),point(j+.44,.471),point(j,.554),glow)
    }
  }
  part(body,orbit,mat,'orbit',[0,.303,.113])
  for(let j=0;j<2;j++) {
    const s=sides[j],sleeve=new Geo(),flame=new Geo()
    sleeve.rings([[-.381,.017,.018,s*.211,.158],[-.141,.118,.149,s*.13,.015],[.032,.124,.119,s*.036,0],[.142,.043,.04]],iris)
    part(body,sleeve,mat,'arm'+j,[s*.24,.107,0])
    flame.rings([[-.167,.002],[-.027,.098],[.07,.109],[.271,.046,.048,s*.052],[.361,.002,.002,s*.038]],(_u,t)=>mix(glow,iris,t),7)
    part(body,flame,mat,'fire'+j,[s*.449,-.071,-.163])
  }
}
export function animateSpirit(e:Enemy,m:Record<string,T.Object3D>,t:number,wind:number,hit:number) {
  m.body.position.y=1.194+Math.sin(t*2.88)*.127+.251*wind
  m.body.rotation.x=-.051*e.speed-.44*hit+.132*wind
  m.head.rotation.y=Math.sin(t)*.31
  m.orbit.rotation.z=t*.64
  for(let i=0;i<2;i++) {
    const s=sides[i]
    m['arm'+i].rotation.z=s*(.41+.263*Math.cos(t*2.32)+wind*.72)
    m['fire'+i].position.set(s*(.45+.067*Math.sin(t*4)-.34*wind),.29*wind+.073*Math.sin(t*3+s),-.128-.48*wind-.147*hit)
    m['fire'+i].rotation.y=t*3.33
    m['fire'+i].scale.setScalar(1+.74*wind)
  }
}
