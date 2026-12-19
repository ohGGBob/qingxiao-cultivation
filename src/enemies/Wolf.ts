import { Geo, Point, tint } from '../utils/Geometry'
import * as T from 'three'
import { lock } from '../characters/Hair'
import { sides } from '../characters/Rig'
import { Enemy } from './Enemy'
import { smooth } from '../utils/math'
import { part } from './Anatomy'

const fur=0x33495a,deep=0x142735,crest=0x3f8c9b,belly=0xa5c6c5,mark=tint(0x37eff5,1.64)
export function wolfModel(root:T.Group,mat:T.Material) {
  const g=new Geo()
  g.orb([0,.066,-.181],.268,.306,.421,fur,13,8)
  g.orb([0,.054,.178],.227,.216,.394,fur,12,8)
  g.orb([0,-.007,-.198],.211,.287,.314,belly)
  g.orb([0,.119,-.021],.203,.219,.568,deep,10,6)
  g.beam([0,.072,-.313],[0,.314,-.603],.263,.189,fur,12,true,crest)
  for(let i=0;i<9;i++){
    const d=i/8
    const z=-.55+d*.94,y=.452-d*.214
    lock(g,[[0,y-.138,z],[0,y+.06,z+.051],[0,y+.169-d*.13,z+.224]],.092,.071,deep,i%2?crest:fur,[1,0,0],.019,5)
  }
  for(const s of sides){
    for(let j=0;j<7;j++) {
      const z=-.59+j*.053,y=.234-j*.046
      const w=.171+Math.sin((j/7)*Math.PI)*.097
      lock(g,[[s*.132,y,z],[s*w,y+.067,z+.062],[s*(w+.084),y-.025,z+.21]],
        .071,.058,j>4?belly:fur,j>4?0xd4e5cd:crest,[s,0,0],.023,5)
    }
    for(let j=0;j<3;j++){
      const z=-.57+j*.097
      g.triangle([s*.173,.387-j*.04,z],[s*.267,.291-j*.03,z+.065],[s*.31,.219-j*.033,z+.172],mark)
      g.triangle([s*.236,.19,.006+j*.108],[s*.228,.067,.047+j*.1],[s*.211,.134,.127+j*.095],crest)
    }
  }
  const body=part(root,g,mat,'body',[0,.66,0])
  const skull=new Geo()
  skull.rings([[-.156,.071,.124,0,-.049],[-.102,.159,.197,0,-.023],[.003,.184,.225],[.133,.164,.181,0,.037],[.195,.085,.097,0,.044],[.207,.022,.022,0,.044]],fur,14)
  skull.beam([0,-.039,-.141],[0,-.096,-.394],.13,.079,0x779998,9)
  skull.orb([0,-.073,-.394],.079,.053,.056,deep,9,6)
  skull.triangle([0,.16,-.117],[-.039,.052,-.207],[0,-.041,-.26],mark)
  skull.triangle([0,.16,-.117],[.039,.052,-.207],[0,-.041,-.26],mark)
  for(const s of sides){
    const ear:Point=[s*.193,.375,.106]
    skull.triangle([s*.029,.099,-.073],[s*.178,.043,-.031],ear,fur)
    skull.triangle([s*.067,.114,-.076],[s*.153,.085,-.044],[s*.182,.315,.062],crest)
    skull.triangle([s*.129,.051,.156],[s*.178,.043,-.031],ear,deep)
    skull.triangle([s*.029,.099,-.073],[s*.129,.051,.156],ear,fur)
    skull.orb([s*.113,.019,-.167],.044,.029,.042,mark,9,5)
    skull.beam([s*.037,.037,-.194],[s*.167,.093,-.128],.038,.039,deep)
    skull.triangle([s*.114,.015,-.162],[s*.178,.011,-.016],[s*.237,-.073,.067],belly)
    skull.beam([s*.078,-.129,-.336],[s*.079,-.217,-.343],.023,.003,0xfcf1d8,6)
  }
  const head=part(body,skull,mat,'head',[0,.335,-.596])
  const jaw=new Geo()
  jaw.beam([0,0,0],[0,-.031,-.256],.086,.052,0xd0dbc7,8)
  jaw.orb([0,.037,-.16],.068,.013,.121,0x763339)
  part(head,jaw,mat,'jaw',[0,-.139,-.108])
  for(let j=0;j<4;j++){
    const front=j<2,s=j%2?-1:1,leg=new Geo(),paw=new Geo()
    const bend=front?.049:-.118
    leg.orb([0,.003,0],front?.097:.143,.207,.157,fur)
    leg.beam([0,.027,0],[0,-.307,bend],front?.119:.128,.057,fur,8)
    leg.beam([0,-.211,bend*.75],[0,-.248,bend*.9],.076,.071,crest,8)
    const bone=part(body,leg,mat,'leg'+j,[s*(front?.192:.154),-.012,front?-.265:.328])
    const ankle=front?-.021:.102
    paw.beam([0,.039,0],[0,-.278,ankle],.062,.041,deep)
    paw.beam([0,-.1,ankle*.38],[0,-.126,ankle*.45],.063,.061,mark,7)
    paw.orb([0,-.283,ankle-.054],.079,.061,.138,deep,10,5)
    for(let i=-1;i<=1;i++)paw.beam([i*.041,-.287,ankle-.101],[i*.047,-.318,ankle-.198],.027,.004,0xabbdbd,5)
    part(bone,paw,mat,'paw'+j,[0,-.307,bend])
  }
  const tail=new Geo()
  for(let j=-2;j<=2;j++){
    const x=j*.044
    lock(tail,[[0,0,0],[x,.091,.242],[x*.7,.01,.481],[x*.5,.066+j*.044,.747-Math.abs(x)*1.88]],.12,.078,fur,j===0?mark:crest,[1,0,0])
  }
  part(body,tail,mat,'tail',[0,.141,.472])
}
export function animateWolf(e:Enemy,m:Record<string,T.Object3D>,t:number,a:number,strike:number) {
  const running=smooth(.01,4.1,e.speed)
  m.body.position.y=.659+Math.sin(t*3)*.013+Math.cos(e.stride*2)*running*.041-a*.174+strike*.17
  m.body.rotation.x=-.132*a+.143*strike+.081*running*Math.cos(e.stride)
  m.head.rotation.x=.044*Math.sin(t*3.41)-a*.23-strike*.21
  m.head.rotation.y=e.state==='idle'?Math.sin(t*1.2)*.42:0
  m.jaw.rotation.x=-.064-a*.73-.137*running
  m.tail.rotation.y=Math.sin(t*4.14)*.344
  m.tail.rotation.x=.147+.21*Math.sin(t*2.41)-running*.28
  for(let j=0;j<4;j++){
    const sign=j===0||j===3?1:-1
    const phase=e.stride*sign+(j>1?1.54:0)
    m['leg'+j].rotation.x=Math.sin(phase)*running*.78+(j>1?-.36:.46)*a+(j>1?-.69:.9)*strike
    m['paw'+j].rotation.x=-(j>1?-.61:.82)*a-.769*running*Math.max(0,Math.cos(phase))
  }
}
