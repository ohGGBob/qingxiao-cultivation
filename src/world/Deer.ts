import * as T from 'three'
import { Geo, mix, Point } from '../utils/Geometry'
import { lerp, smooth, TAU } from '../utils/math'

const russet=0xb76937, sable=0x734029, cream=0xffebbd, hoof=0x372933
type TorsoRow=[number,number,number,number]
const ribs:TorsoRow[]=[
  [-.493,.026,.052,.04],[-.431,.121,.179,.026],[-.33,.173,.225,.014],
  [-.251,.187,.235,.006],[-.088,.198,.234,-.002],[.099,.19,.204,.015],
  [.213,.168,.175,.042],[.322,.191,.196,.046],[.413,.152,.169,.045],
  [.482,.066,.097,.042],[.494,.005,.006,.04]
]
function torso() {
  const g=new Geo()
  g.grid(18,ribs.length-1,(u,_v,_i,j)=>{
    const [z,w,h,y]=ribs[j]
    return [w*Math.sin(u*TAU),y+h*Math.cos(u*TAU),z]
  },(u,_v,_i,j)=>{
    const height=Math.cos(u*TAU)
    if(j>=8&&height<.41)return cream
    const fur=mix(russet,sable,.73*smooth(.69,1,height))
    return mix(fur,cream,smooth(-.48,-.86,height))
  },true)
  g.beam([0,.139,.392],[0,.171,.547],.067,.035,russet,8,true,cream)
  g.orb([0,.163,.536],.048,.057,.064,cream,9,5)
  for(const s of [-1,1]){
    for(let j=0;j<15;j++){
      const z=j*.044-.278,y=.121-(j%2)*.064+Math.cos(j*.96)*.025
      const k=ribs.findIndex(a=>a[0]>=z),a=ribs[k-1],b=ribs[k]
      const t=(z-a[0])/(b[0]-a[0])
      const x=lerp(a[1],b[1],t)*Math.sqrt(1-((y-lerp(a[3],b[3],t))/lerp(a[2],b[2],t))**2)
      const r=.013+Math.cos(j*13)*.004
      g.orb([s*(x-.005),y,z],.009,r,r*1.4,cream,6,4)
    }
  }
  return g
}
function headMesh(antlers:boolean) {
  const g=new Geo()
  g.rings([[-.138,.078,.067,0,-.116],[-.083,.089,.129,0,-.055],[-.023,.106,.159,0,-.026],
    [.056,.104,.121,0,-.006],[.117,.081,.081],[.134,.019,.047]],(u,v)=>mix(russet,sable,smooth(.57,1,v)*.41+smooth(.83,1,-Math.cos(u*TAU))*.18),12)
  g.beam([0,-.047,-.123],[0,-.145,-.255],.084,.049,russet,10,true,0x8f533c)
  g.orb([0,-.14,-.211],.058,.052,.082,cream,9,5)
  g.orb([0,-.15,-.266],.054,.036,.048,hoof,10,6)
  for(const s of [-1,1]){
    g.orb([s*.026,-.137,-.293],.012,.008,.014,0x180f13,5,4)
    g.orb([s*.09,.014,-.084],.019,.032,.04,cream,9,6)
    g.orb([s*.1,.016,-.09],.018,.025,.032,0x2c1c23,9,5)
    g.orb([s*.108,.024,-.106],.009,.01,.01,0xfffeef,6,4)
    g.beam([s*.09,.045,-.057],[s*.081,.029,-.146],.013,.005,sable,6)
    const ear=(t:number,u:number,inner:boolean):Point=>{
      const w=t*.217,bulge=Math.sin(t*Math.PI)**.75
      return [s*(.065+w-.024*u*bulge),.067+t*.17+bulge*u*.047,
        .031+.132*t+bulge*(.014-.025*u*u)-(inner?.008:0)]
    }
    g.grid(4,7,(u,t)=>ear(t,u*2-1,false),(_u,t)=>mix(russet,sable,t))
    g.grid(4,6,(u,t)=>ear(.064+t*.82,(u*2-1)*.67,true),(_u,t)=>mix(cream,0xc68c79,t))
    if(!antlers)continue
    const r:Point[]=[[s*.057,.102,.013],[s*.097,.258,.086],[s*.171,.374,.193],[s*.196,.478,.151],[s*.223,.553,.061]]
    for(let i=0;i<4;i++)g.beam(r[i],r[i+1],.031-.006*i,i===3?.001:.025-i*.006,mix(0x644226,0xd3aa7d,i*.25),7,true,mix(0x644226,0xf6d39f,(i+1)*.25))
    g.beam(r[1],[s*.136,.348,-.1],.018,.002,0x95623e,6,true,0xf8d7a4)
    g.beam(r[2],[s*.274,.548,.28],.017,.001,0xba875e,6,true,0xffdaab)
    g.beam(r[3],[s*.145,.606,.172],.012,.001,0xd3a479,6,true,0xffdbb2)
  }
  return g
}

function build(material:T.Material,antlers:boolean){
  const root=new T.Group(),spine=new T.Group()
  root.name=antlers?'梅花鹿 · 雄':'梅花鹿 · 雌'
  const body=torso(),neck=new Geo()
  spine.position.y=.821;root.add(spine)
  spine.add(body.mesh(material))
  neck.rings([[-.098,.138,.133],[.066,.155,.176,0,-.023],[.208,.133,.142,0,-.066],
    [.413,.099,.113,0,-.151],[.545,.074,.088,0,-.213],[.631,.081,.08,0,-.247]],
    (u,v)=>mix(mix(russet,sable,.33*smooth(.71,1,Math.cos(u*TAU))),cream,smooth(.71,1,-Math.cos(u*TAU))*v),12)
  const pivot=neck.mesh(material),head=headMesh(antlers).mesh(material)
  pivot.position.set(0,.052,-.301)
  head.position.set(0,.621,-.239)
  spine.add(pivot);pivot.add(head)
  for(const side of [-1,1])for(const pair of [-1,1]){
    const upper=new Geo(),lower=new Geo(),rear=pair===1
    upper.rings([[-.398,.031,.04,0,pair*.066],[-.329,.036,.042,0,pair*.047],
      [-.201,rear?.061:.051,rear?.083:.063,0,-.016],[-.114,rear?.079:.063,rear?.132:.081,0,-.018],
      [.011,.078,rear?.134:.101],[.13,.066,.085,0,.008],[.201,.025,.025]],(u,t)=>mix(russet,sable,(1-t)*.27+.09*Math.cos(u*TAU)),9)
    const knee=upper.mesh(material)
    knee.position.set(side*.114,-.043,pair*.305)
    spine.add(knee)
    lower.rings([[-.33,.031,.039,0,-pair*.066],[-.277,.019,.026,0,-pair*.069],
      [-.213,.02,.024,0,-pair*.052],[-.057,.026,.034,0,-pair*.007],
      [.003,.032,.041],[.044,.022,.027]],(u,t)=>mix(t<.17?cream:russet,sable,.19+.16*Math.cos(u*TAU)),8)
    lower.rings([[-.38,.038,.061,0,-pair*.066-.024],[-.354,.037,.051,0,-pair*.066-.013],
      [-.322,.031,.033,0,-pair*.066]],hoof,8)
    const leg=lower.mesh(material)
    leg.position.set(0,-.397,pair*.066)
    knee.add(leg)
  }
  return root
}

// Reuse the two sets of mesh buffers, keeping each animal's joints independent.
export function deerFactory(material:T.Material){
  const bodies=[build(material,false),build(material,true)]
  return (antlers:boolean)=>{
    const root=bodies[Number(antlers)].clone(),spine=root.children[0],neck=spine.children[1],head=neck.children[0]
    const legs=spine.children.slice(2).map((knee,i)=>({knee,hoof:knee.children[0],side:i<2?-1:1,pair:i%2?1:-1}))
    return {root,spine,neck,head,legs}
  }
}
