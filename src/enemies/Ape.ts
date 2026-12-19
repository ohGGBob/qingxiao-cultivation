import * as T from 'three'
import { Geo, Point, mix, tint } from '../utils/Geometry'
import { TAU, smooth } from '../utils/math'
import { sides } from '../characters/Rig'
import { lock } from '../characters/Hair'
import { Enemy } from './Enemy'
import { part } from './Anatomy'
import { medal } from '../characters/Jacket'

/** The shrine guardian has a low centre of mass, long forearms and broken gilded shackles. */
export function apeModel(root:T.Group,mat:T.Material,boss:boolean) {
  const pelt=boss?0x332d42:0x704435,fur=boss?0x534257:0x9d7454,skin=boss?0x634051:0xa74230
  const dark=boss?0x211f34:0x392c32,stone=boss?0x3d485e:0x525d5f,gold=boss?0xeab867:0xbd8f48
  const fang=0xfae3bf,fire=tint(boss?0xff6332:0xffcc4d,2.6)
  const g=new Geo()
  g.rings([[-.33,.33,.236,0,.067],[-.11,.344,.254,0,.034],[.069,.39,.289],[.24,.47,.316,0,-.028],
    [.43,.597,.353,0,-.068],[.61,.629,.341,0,-.063],[.767,.418,.25,0,-.021],[.827,.25,.188]],pelt,14)
  for(const s of sides){
    g.orb([s*.208,.46,-.299],.252,.197,.146,skin,10,6)
    for(let i=0;i<3;i++)g.orb([s*.098,.084+.097*i,-.29],.109,.067,.069,skin,9,5)
    for(let j=0;j<6;j++){
      const v=j/5
      lock(g,[[s*.31,.74-v*.39,.092],[s*.502,.81-v*.467,.134],[s*.777,.849-v*.537,.119],[s*(.752+.146*(1-v)),.626-v*.464,.056]],.118,.093,pelt,fur,[0,0,-1],.017,6)
    }
    for(let j=0;j<4;j++){

      lock(g,[[s*.214,.646,.128],[s*.271,.703,.263],[s*.315,.46-.12*j,.379+j*.052]],.122,.098,pelt,fur,[s,0,0],.02,6)
    }
  }
  for(let j=0;j<16;j++) {
    const a=j*TAU/16
    const point=(r:number,y:number,t:number):Point=>[Math.sin(a+t)*r,y,Math.cos(a+t)*r*.775+.039]
    g.quad(point(.36,-.113,-.186),point(.36,-.113,.186),point(.437,-.427,.192),point(.412,-.461,-.112),dark,j%2?pelt:stone)
    g.triangle(point(.415,-.37,-.146),point(.437,-.418,.182),point(.442,-.6+Math.sin(j*19)*.083,.027),j%2?fur:pelt)
  }
  for(const [h,r,c] of [[-.147,.421,gold],[-.106,.436,dark],[-.056,.428,gold]] as const)
    g.rings([[h,r,r*.78,0,.026],[h+.047,r,r*.78,0,.026]],c,16)
  medal(g,0,-.113,-.332,.134,gold,fire)
  if(boss){
    for(let k=-4;k<=4;k++){
      const x=k*.103,z=-.423+.19*x*x
      g.orb([x,.311+x*x*1.26,z],.058,.056,.053,k%3?stone:gold,7,5)
    }
    medal(g,0,.268,-.472,.079,gold,fire)
    for(let j=0;j<4;j++) {
      const x=j*.157,y=.118+j*.113
      g.triangle([x,y,-.351],[x+.154,y+.106,-.456],[x+.049,y+.107,-.447],fire)
    }
  }
  const body=part(root,g,mat,'body',[0,.967,0])
  const skull=new Geo()
  skull.orb([0,.087,.048],.299,.334,.279,pelt,13,10)
  skull.orb([0,.093,-.119],.242,.249,.18,skin,13,9)
  skull.orb([0,-.034,-.246],.19,.106,.124,boss?0x815551:0xc96541,12,8)
  skull.orb([0,.011,-.299],.103,.078,.087,dark)
  skull.orb([0,-.093,-.238],.168,.058,.119,0x2f131f)
  for (const s of sides) {
    skull.orb([s*.105,.107,-.266],.069,.036,.047,fire,9,5)
    skull.orb([s*.119,.112,-.293],.012,.022,.022,0xffe896,6,4)
    skull.beam([s*.012,.134,-.307],[s*.234,.199,-.198],.046,.066,dark)
    skull.beam([s*.031,.148,-.336],[s*.197,.217,-.234],.017,.036,gold,6)
    skull.orb([s*.279,.048,.005],.081,.106,.056,skin)
    skull.orb([s*.049,-.008,-.372],.021,.019,.023,0x171320,6,4)
    skull.beam([s*.127,-.073,-.308],[s*.149,-.176,-.361],.039,.003,fang)
    for (let j=0;j<7;j++){
      const v=j/6
      lock(skull,[[s*.104,.27-v*.32,.036],[s*(.253+.063*Math.sin(Math.PI*v)),.311-v*.27,-.062],[s*(.402-.056*v),.326-v*.406,-.094],[s*(.445-.084*v),.314-v*.606,-.148]],
        .083,.081,pelt,j%2?fur:mix(fur,boss?0xc05a34:0xc29572,.45),[0,0,-1],.027,6)
    }
    if (boss) {
      const coords:Point[]=[[s*.166,.313,.019],[s*.288,.399,.036],[s*.463,.482,.039],[s*.549,.629,.008],[s*.544,.738,-.134]]
      for(let i=0;i<4;i++)skull.beam(coords[i],coords[i+1],.115-i*.026,.094-i*.031,i===0?gold:0xe5c69c,9,false)
    }
  }
  for(let j=-2;j<=2;j++){
    const x=j*.071
    lock(skull,[[x,.229,-.071],[x,.39,.021],[x*1.59,.536,.193]],.08,.071,fur,boss?0xba5230:0xdb9947,[0,0,-1],.04,6)
  }
  skull.rings([[.211,.257,.218,0,-.041],[.277,.271,.222,0,-.047]],gold,14)
  medal(skull,0,.253,-.284,.068,gold,fire)
  const head=part(body,skull,mat,'head',[0,.741,-.364])
  const jaw=new Geo()
  jaw.orb([0,-.031,-.1],.168,.081,.126,skin)
  for(const s of sides)jaw.beam([s*.116,-.017,-.211],[s*.136,.098,-.237],.031,.001,fang,7)
  lock(jaw,[[0,-.049,-.078],[0,-.101,-.154],[0,-.267,-.105]],.124,.077,dark,fur)
  part(head,jaw,mat,'jaw',[0,-.119,-.154])
  for(let j=0;j<2;j++){
    const s=sides[j],arm=new Geo(),fore=new Geo(),hand=new Geo()
    arm.orb([s*.092,-.112,.009],.226,.327,.234,fur)
    arm.beam([s*.166,-.22,0],[s*.32,-.596,.036],.195,.153,pelt,11)
    for(let i=0;i<4;i++){
      const z=(i-1.5)*.099
      arm.triangle([s*.209,.033,z],[s*.421,-.296,z+.033],[s*.324,-.42,z+.163],i%2?fur:pelt)
    }
    if(boss){
      arm.rings([[-.197,.312,.31,s*.147,.009],[-.066,.337,.329,s*.116,0],[.07,.319,.29,s*.069,0],[.189,.246,.217,s*.064,0],[.236,.086,.071,s*.054,0]],stone,11)
      arm.rings([[-.186,.327,.315,s*.147,0],[-.143,.351,.328,s*.132,0]],gold,11)
      for(let k=0;k<3;k++){
        const z=(k-1)*.147
        arm.beam([s*.241,.089,z],[s*(.514+.116*(k%2)),.45+.08*(k%2),z*1.36],.129,.007,k===1?gold:stone,6)
      }
      medal(arm,s*.172,-.016,-.343,.094,gold,fire)
    }
    const elbow=part(body,arm,mat,'arm'+j,[s*.474,.527,-.011])
    fore.rings([[-.613,.172,.159,0,-.088],[-.536,.221,.201,0,-.071],[-.32,.239,.219,0,-.057],
      [-.15,.218,.203,0,-.036],[.016,.167,.179],[.096,.12,.106]],pelt,11)
    for(const [h,r,c] of [[-.579,.224,gold],[-.506,.246,stone],[-.406,.259,gold],[-.234,.253,stone],[-.163,.24,gold]] as const) {
      fore.rings([[h,r,r,-.001,h*.14],[h+.078,r,r,-.001,h*.14+.016]],c,9)
    }
    if(boss) {
      for(let i=0;i<6;i++){
        const a=i*TAU/6
        fore.beam([.217*Math.sin(a),-.31,.217*Math.cos(a)-.042],[.357*Math.sin(a),-.179,.357*Math.cos(a)-.039],.075,.004,stone,6)
      }
    }
    const forearm=part(elbow,fore,mat,'fore'+j,[s*.313,-.534,.023])
    hand.orb([0,-.148,-.029],.209,.216,.179,skin)
    for(let i=0;i<4;i++){
      hand.orb([s*(.072+i*.013),-.249,-.15+.082*i],.112,.143,.064,dark,8,6)
      hand.orb([s*(.068+i*.012),-.326,-.15+.082*i],.083,.068,.054,0x786254,7,5)
    }
    hand.orb([-s*.109,-.205,-.101],.112,.122,.094,skin)
    if(j===1&&!boss) {
      hand.beam([0,-.16,.284],[0,-.216,-1.051],.059,.075,0x714831)
      hand.beam([0,-.188,-.564],[0,-.23,-1.31],.126,.193,stone)
      for(let k=0;k<6;k++)hand.beam([0,-.183,-.902],[.31*Math.cos(k),-.22+.31*Math.sin(k),-1.18],.089,.003,gold,6)
    }
    part(forearm,hand,mat,'fist'+j,[0,-.586,-.107])
    const leg=new Geo(),paw=new Geo()
    leg.orb([0,-.126,-.054],.178,.274,.196,pelt)
    leg.beam([0,-.157,-.076],[0,-.411,-.16],.153,.13,fur)
    leg.orb([0,-.402,-.172],.145,.15,.162,stone)
    const thigh=part(body,leg,mat,'leg'+j,[s*.221,-.147,.076])
    paw.beam([0,.034,0],[0,-.313,.113],.139,.11,pelt)
    paw.beam([0,-.087,.043],[0,-.183,.069],.149,.144,gold,9)
    paw.orb([0,-.307,-.011],.161,.107,.271,dark)
    for(let k=-1;k<=1;k++)paw.beam([k*.076,-.32,-.12],[k*.095,-.389,-.324],.067,.012,fang,7)
    part(thigh,paw,mat,'paw'+j,[0,-.413,-.163])
  }
  root.scale.setScalar(boss?1.838:.994)
}

export function animateApe(e:Enemy,m:Record<string,T.Object3D>,t:number,wind:number,hit:number) {
  const run=smooth(.12,3.34,e.speed),breath=Math.sin(t*2.431)
  const high=e.move==='enrage'||e.move==='smash'||e.move==='quake'||e.move==='swing'||e.move==='leap'
  const leap=e.airborne*.065
  m.body.rotation.x=-.096-run*.133+wind*(high?.26:.079)-hit*(high?.553:.327)
  m.body.rotation.y=run*.153*Math.cos(e.stride)+(!high?-.641*wind+.864*hit:0)
  m.body.position.y=.971+breath*.019+run*.085*Math.abs(Math.cos(e.stride))-hit*.166-leap*.32
  m.head.rotation.x=.034+wind*.33+breath*.062
  m.head.rotation.y=-m.body.rotation.y*.41
  m.jaw.rotation.x=-.076-.65*wind-.21*hit
  for(let j=0;j<2;j++){
    const side=sides[j],step=Math.sin(e.stride)*side*run
    const active=high || (e.boss?j===e.index%2:j===1)
    m['arm'+j].rotation.set(-.04-step*.68+(active?(high?2.67:.43)*wind+.732*hit:.414*wind),
      -side*(active?.268*hit:.173*wind),side*(.093+wind*(high?.32:active?1.12:.31)+leap*.416))
    m['fore'+j].rotation.x=.268+.285*run+(active?wind*(high?.44:1.14)+hit*.22:.639*wind)
    m['fist'+j].rotation.x=-.166+.16*wind
    m['leg'+j].rotation.x=step*.591+leap*1.73+.41*hit
    m['paw'+j].rotation.x=-.096*run-.387*Math.abs(step)-leap*1.83-.772*hit
  }
}
