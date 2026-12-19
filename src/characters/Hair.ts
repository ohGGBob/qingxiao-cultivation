import * as T from 'three'
import { Geo, mix, Point, Tint, tint } from '../utils/Geometry'
import { rng, smooth, TAU } from '../utils/math'
import { Palette } from './Palette'
import { Rig, Role, sides, Skin } from './Rig'
import { scalpPoint } from './Face'

/** A flattened, tapered lock with a wider ridge toward the light. */
export function lock(g:Geo,points:Point[],width:number,thick:number,base:Tint,gloss:Tint,normal:Point=[0,0,-1],end=.022,quality=8){
  const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
  const n=new T.Vector3(...normal),side=new T.Vector3(),last=new T.Vector3(),out=new T.Vector3()
  const start=g.n,cols=7
  for(let j=0;j<=quality;j++) {
    const t=j/quality,p=path.getPoint(t),tangent=path.getTangent(t)
    side.crossVectors(tangent,n)
    if (side.lengthSq()<.0001)side.set(1,0,0)
    side.normalize()
    if(j && side.dot(last)<0)side.negate()
    last.copy(side)
    out.crossVectors(side,tangent).normalize()
    const w=(.81+.22*Math.sin(t*Math.PI))*(1-smooth(.38,1,t)*(1-end))
    for(let i=0;i<cols;i++){
      const a=i*TAU/cols,cs=Math.cos(a),sn=Math.sin(a)
      const pt=p.clone().addScaledVector(side,cs*width*w).addScaledVector(out,sn*thick*w)
      const shine=.12+.63*Math.max(0,sn)*(.52+.47*Math.cos(8.7*t+.38))+(i===2?.24:0)
      g.point(pt.toArray(),mix(base,gloss,shine),i/cols,t)
      if(j) {
        const pa=start+(j-1)*cols+i,pb=start+(j-1)*cols+(i+1)%cols
        g.indices.push(pa,pa+cols,pb,pb,pa+cols,pb+cols)
      }
    }
  }
}

export function hair(rig:Rig,role:Role,p:Palette) {
  const hair=new Skin(),ornament=new Skin(),rand=rng(543)
  const old=role==='elder',healer=role==='apothecary',short=role==='instructor'
  const [,,hz]=rig.head.bind
  const hy=rig.head.bind[1]
  const at=(x:number,y:number,z:number):Point=>[x,hy+y,hz+z]
  const path=(points:Point[])=>points.map(point=>at(...point))
  const root=p.hair,high=p.highlight
  // Hairline follows the bone structure. The low back is covered by loose locks.
  const offset=hair.n
  hair.grid(56,22,(u,v)=>{
    const a=(u-.5)*TAU,forehead=Math.max(0,Math.cos(a))
    const edge=.039+.151*Math.pow(forehead,1.76)+.068*Math.pow(Math.abs(Math.sin(a)),6)
    const y=edge+(.27-edge)*v
    return at(...scalpPoint(a,y,role))
  },(u,v)=>mix(root,high,.12+.35*smooth(.35,.93,v)+.129*Math.sin(u*TAU*16)),true)
  hair.weld(offset,56,23)
  for(const s of sides){
    for(let j=0;j<8;j++){
      const t=j/7,k=1-t
      const points:Point[]=[
        [s*(.007+t*.074),.197-.063*t,-.089+t*.041],
        [s*(.023+t*.072),.247-.087*t,-.078+t*.032],
        [s*(.021+t*.092),.286-.107*t,.003+t*.018],
        [s*(.019+t*.066),.257-.049*t,.088],
        [s*.019,.255,.119]
      ]
      lock(hair,path(points),.016+k*.005,.008,root,high,[s*.62,1,0],.14,13)
    }
    for(let i=0;i<5;i++){
      const z=.009+i*.024,tip=short?.072:.024-rand()*.037
      lock(hair,path([[s*.088,.201,z-.037],[s*.105,.154,z],[s*(.089+rand()*.019),.071,z+.019],[s*(.073+rand()*.022),tip,z+.035]]),
        .023,.011,root,high,[s,0,-.24])
    }
    for(let j=0;j<3;j++) {
      const k=j/2
      lock(hair,path([[s*(.043+.031*k),.228,-.075],[s*(.09+.009*k),.182,-.059+.016*k],
        [s*(.092+.013*k),.114,-.054+.014*k],[s*(.087+.012*k),.045,-.063+.004*k],
        [s*(.069+.027*k),healer?-.113-.12*k:short?.039:-.021-.079*k,-.083-.013*k]]),
        .014-.004*k,.008,root,high,[s*.8,0,-1],.007,11)
    }
  }
  const fringe:[number,number,number,number,number,number][]=[
    [-.007,.257,-.052,.193,-.084,.111],[-.01,.245,.025,.195,.039,.15],
    [-.023,.247,-.041,.194,-.076,.145],[-.015,.231,-.019,.193,-.031,.155],
    [.005,.248,.059,.196,.085,.112],[.017,.253,.071,.214,.098,.153],
    [.002,.223,.036,.192,.066,.133],[-.023,.259,-.082,.2,-.101,.116]
  ]
  for(let i=0;i<fringe.length;i++){
    const [x,y,u,v,q,r]=fringe[i],sign=Math.sign(q)
    const w=i===1||i===6||i===3?.009:.016
    const yy=r+(short?.023:0)
    lock(hair,path([[x,y,-.062],[x*.52+u*.48,(y+v)*.5,-.099],[u,v,-.115+Math.abs(u)*.36],
      [u*.37+q*.63,v*.58+yy*.42,-.13+Math.abs(q)*.53],[q,yy,-.123+Math.abs(q)*.57]]),w,.009,root,high,[sign*.32,0,-1],.014,10)
  }
  if(old) {
    for(let j=-6;j<=6;j++){
      const x=j*.0076,weight=Math.abs(j/6)
      lock(hair,path([[x,.028+weight*.023,-.094+weight*.025],[x*.97,-.026,-.129],[x*.77,-.104,-.148],[x*.41,-.3+weight*.136,-.162-.018*rand()]]),.013,.012,root,high,[0,0,-1])
    }
    for(const s of sides)lock(hair,path([[0,.067,-.105],[s*.028,.058,-.106],[s*.043,.018,-.11],[s*.053,-.095,-.159]]),.012,.012,root,high)
  }
  hair.orb(at(0,.271,.087),.066,.059,.062,root,18,9)
  hair.fixed(rig.head)
  ornament.beam(at(0,.221,.084),at(0,.285,.096),.061,.067,p.gold,14)
  ornament.beam(at(0,.235,.084),at(0,.268,.094),.065,.071,p.dark,14)
  ornament.beam(at(-.119,.27,.104),at(.112,.27,.087),.006,.008,p.gold,8)
  ornament.orb(at(.117,.27,.087),.012,.014,.012,p.gem,9,5)
  for(const s of sides) {

    ornament.quad(at(s*.065,.252,.046),at(s*.052,.315,.079),at(s*.081,.34,.106),at(s*.053,.272,.138),p.gold)
    ornament.quad(at(s*.034,.257,.04),at(0,.313,.042),at(s*.014,.306,.074),at(s*.052,.281,.078),p.gold)
    ornament.beam(at(s*.059,.268,.068),at(s*.065,.316,.083),.006,.002,p.gem,6)
    if(healer){
      for(let i=0;i<6;i++)ornament.orb(at(s*.091,.175+.022*Math.sin(i*TAU/6),-.031+.02*Math.cos(i*TAU/6)),.014,.017,.017,tint(p.cord,1.35))
      ornament.orb(at(s*.101,.175,-.031),.017,.014,.014,p.gold)
    }
  }
  ornament.orb(at(0,.286,.032),.016,.022,.008,p.gem)
  ornament.fixed(rig.head)
  if(!short) {
    for(let j=-6;j<=6;j++) {
      const u=j/6,s=Math.abs(u),k=rand(),w=.021+.014*(1-s)
      const tail=old?.35:healer?.81:.58
      const length=tail*(1-.31*s-.19*k)
      lock(hair,[
        [u*.014,1.858,.059],[u*.046,1.889,.14+k*.038],[u*.063,1.799,.198+k*.037],
        [u*.076,1.832-length*.47,.224+k*.025],[u*.063-.009,1.815-length*.76,.237+.061*k],
        [u*.071+.022*(k-.5),1.793-length,.247+.12*k]
      ],w,.014+rand()*.012,root,high,[0,0,1],.014,14)
    }
    hair.along(rig.pony,.071)
    for(const limb of rig.limbs){
      const s=limb.side
      ornament.grid(3,16,(u,v)=>{
        const x=s*(.052+.109*v+.039*Math.sin(v*4+s*2)+.027*(u-.5))
        const y=1.844-v*(s===1?.557:.475)+Math.abs(u-.5)*v**8*.056
        const z=.091+.23*v+.043*Math.sin(v*5+s*.44)
        return [x,y,z]
      },(u,v)=>u===0||u===1||v>.9?p.gold:p.cord)
      ornament.along(limb.ribbon,.051)
    }
  }
  return {hair,ornament}
}
