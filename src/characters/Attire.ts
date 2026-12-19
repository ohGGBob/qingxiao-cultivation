import { Geo, mix, paint, Point, tint } from '../utils/Geometry'
import { Palette } from './Palette'
import { Rig, Limb, Role, Skin, sides } from './Rig'
import { TAU, lerp } from '../utils/math'
import { braided, curlicue, petals, thread } from './Trim'
import { lock } from './Hair'

export function longSleeve(cloth:Skin,metal:Skin,l:Limb,p:Palette,isHealer:boolean) {
  const s=l.side
  const surface=(u:number,v:number,d=0):Point=>{
    const a=u*TAU,fold=.006*Math.cos(a*8+v*3)
    const cuff=.026*v+.026*v**3
    const r=(isHealer?.079:.087)+cuff+fold+d
    const hang=(.069+.061*Math.sin(a))*v*v
    const z=.012-.011*v+.026*v*v
    return [s*(.239+.016*v+Math.cos(a)*r),1.33-.343*v-hang,z+Math.sin(a)*r]
  }
  const begin=cloth.n
  cloth.grid(26,21,(u,v)=>surface(u,v),(u,v)=>mix(p.cloth,isHealer?0x8ec7b1:0xb9bac8,v*.63+.21*Math.cos(TAU*9*u+v)**2))
  cloth.weld(begin,26,22)
  for(const [upper,lower,col] of [[.781,.814,p.mid],[.884,1,p.mid],[.939,.984,p.dark]] as const){
    cloth.grid(26,2,(u,t)=>surface(u,lerp(upper,lower,t),.0041),col)
  }
  for(const t of [.787,.858,.918,.986])metal.grid(26,1,(u,v)=>surface(u,t+v*.012,.0071),p.gold)
  curlicue(metal,surface,.859,.677,.079,.098,p.gold,-1)
  if(isHealer)curlicue(cloth,surface,.478,.703,.071,.087,p.mid,-1)
  const inner=(u:number,v:number):Point=>{
    const [x,y,z]=surface(u,1)
    return [lerp(x,s*(.254+Math.cos(u*TAU)*.06),v),y+.092*v,lerp(z,-.012+Math.sin(u*TAU)*.06,v)]
  }
  cloth.grid(26,1,inner,p.lining)
  cloth.along([l.upper,l.forearm],.081);metal.along([l.upper,l.forearm],.081)
}

export function scholarMantle(cloth:Skin,metal:Skin,rig:Rig,p:Palette,role:Role) {
  const healer=role==='apothecary'
  for(const s of sides){
    const surface=(u:number,v:number,d=0):Point=>{
      const a=(.081+u*1.005)*Math.PI
      const r=.107+.231*(1-(1-v)**1.63)+d
      const z=.104+.091*(1-(1-v)**2)+d
      const shape=Math.sin(Math.min(1,u)*3.14)
      const scallop=Math.sin(u*TAU*5.5+.36)**2
      const y=1.55-.116*v-.021*v**6*scallop-.12*v*(1-shape)+.029*shape*Math.sin(v*Math.PI)
      return [s*r*Math.sin(a),y,-z*Math.cos(a)]
    }
    cloth.grid(36,12,(u,v)=>surface(u,v),(u,v)=>mix(healer?0x8dd5b2:0x455576,healer?0x317667:0x14293d,v*.76+.173*Math.sin(u*TAU*5.5)**2))
    for(const [t,c] of [[.057,p.lining],[.762,p.trim],[.894,p.gold],[.958,p.gold]] as const){
      metal.grid(36,1,(u,v)=>{
        const pt=surface(u,t+.027*v,.002)
        pt[1]+=.0026
        return pt
      },c)
    }
    for(let i=0;i<8;i++) {
      const u=.09+i*.106
      const pt=(du:number,t:number)=>{
        const k=surface(u+du,t,.005);k[1]+=.004;return k
      }
      metal.quad(pt(0,.253),pt(.012,.56),pt(0,.736),pt(-.012,.561),i%2===0?p.gold:p.trim)
    }
    const strap=(u:number,t:number,d=0):Point=>{
      const x=.095+u*.043-.078*t+.009*Math.sin(t*3.31)
      const y=1.482-.368*t
      return [s*x,y,-.151-.02*Math.sin(t*3.142)+.04*(1-t)**4-.009*u-d]
    }
    cloth.grid(6,18,(u,v)=>strap(u,v),(u,v)=>mix(p.mid,p.lining,v*.24+Math.cos(u*4)*.12))
    for(const k of [.083,.881])metal.grid(1,16,(u,v)=>strap(k+.053*u,v,.003),p.gold)
    if(healer) {
      petals(metal,[s*.151,1.386,-.181],.045,0xffabb0,p.gold)
      braided(metal,[s*.148,1.374,-.184],[s*.019,1.314,-.209],.043,.0029,p.gold,p.cloth)
      braided(metal,[s*.153,1.368,-.181],[s*.015,1.298,-.203],.063,.0024,p.cloth,p.gold)
    } else {
      for(let k=0;k<13;k++){
        const t=k/12
        metal.orb([s*lerp(.153,.013,t),1.432-.242*Math.sin(t*1.56),-.169-.031*t],.0135,.014,.015,k%4===1?p.gold:0x653b24,8,5)
      }
    }
  }
  if(healer)petals(metal,[0,1.29,-.209],.031,0xffd3bf,p.gold)
  else {
    metal.orb([0,1.163,-.208],.025,.029,.021,p.gold)
    metal.beam([0,1.149,-.209],[0,1.021,-.187],.006,.02,0x873725)
  }
  cloth.along([rig.chest,rig.waist],.103)
  metal.along([rig.chest,rig.waist],.103)
}
export function fightingCollar(cloth:Skin,metal:Skin,rig:Rig,p:Palette,red:boolean) {
  const shade=red?0x892b25:0x234956
  const surface=(u:number,v:number,d=0):Point=>{
    const a=u*TAU,r=d+.089+.026*v+.005*Math.sin(8*v+4*a),front=Math.pow(Math.max(0,-Math.cos(a)),3)
    return [r*Math.sin(a),1.565-v*(.104+front*.086)+.012*Math.sin(3*a+v*2),-.015+Math.cos(a)*(r+.035*front*v)]
  }
  cloth.grid(32,8,(u,v)=>surface(u,v),(u,v)=>mix(shade,red?0xdb5130:p.dark,.4+.251*Math.sin(v*13+u*TAU*2.73)))
  metal.grid(34,1,(u,v)=>surface(u,.034+.056*v,.002),p.gold)
  if(red){
    for(const s of sides){
      lock(cloth,[[s*.043,1.51,.066],[s*.079,1.48,.182],[s*.197,1.371,.183],[s*.248,1.253,.278]],.045,.014,0xb12e29,0xf1683c,[0,0,1])
    }
    let last:Point|undefined
    for(let i=0;i<11;i++){
      const t=i/10,x=lerp(-.135,.135,t)
      const point:Point=[x,1.388-Math.sin(t*Math.PI)*.107,-.132-.039*Math.sin(t*Math.PI)]
      if(last)metal.beam(last,point,.0045,.0045,0x754e34,6,false)
      metal.orb(point,.015,.015,.015,i===5?p.gold:0x3a2727,8,5)
      last=point
    }
  }
  cloth.fixed(rig.chest);metal.fixed(rig.chest)
}
export function layeredShoulder(cloth:Skin,metal:Skin,l:Limb,p:Palette,heavy:boolean){
  const s=l.side
  const n=heavy?3:2
  const tint0=heavy?0x253344:p.dark,tint1=heavy?0x48586a:p.mid
  for(let layer=0;layer<n;layer++){
    const surface=(u:number,v:number,d=0):Point=>{
      const a=(u-.5)*Math.PI*1.41
      const radius=.104-.005*layer+.012*v
      const dome=layer===0?Math.sin(.13+v*1.47):1
      const shape=Math.pow(Math.abs(Math.cos(a)),1.64)
      const r=radius*dome+d
      const y=layer===0?1.409+.097*Math.cos(.13+v*1.47)-.014*v*shape:1.458-.041*layer-.071*v-.017*shape*v
      return [s*(.212+Math.cos(a)*r),y,Math.sin(a)*(r+.009)]
    }
    cloth.grid(22,8,(u,v)=>surface(u,v),(u,v)=>mix(tint0,tint1,.4+.57*Math.sin(v*3.14)**2-.16*Math.sin(u*TAU*2)))
    for(const [t,c] of [[.861,p.gold],[.946,heavy?0x968269:p.trim]] as const)
      metal.grid(22,2,(u,v)=>surface(u,t+.052*v,.0026),c)
    if(layer===0) {
      for(let i=0;i<6;i++){
        const t=.139+i*.143
        metal.orb(surface(t,.821,.003),.0062,.0062,.0062,p.gold,6,4)
      }
      thread(metal,surface,t=>[.12+.76*t,.72-.183*Math.sin(3.14*t)**2],.028,p.gold,18)
      for(let j=0;j<4;j++) {
        const u=.201+j*.158
        metal.quad(surface(u,.42,.004),surface(u+.026,.536,.005),surface(u+.07,.711,.004),surface(u,.6,.005),p.gold)
      }
    }
  }
  cloth.fixed(l.upper);metal.fixed(l.upper)
}
export function accessories(role:Role,p:Palette,rig:Rig) {
  if(role==='swordsman')return
  const g=new Geo()
  if(role==='elder'){
    g.beam([0,-.905,0],[0,.711,0],.019,.019,0x52352a,10)
    g.beam([0,-.919,0],[0,-.847,0],.024,.021,p.gold,9)
    for(const sign of sides) {
      const point=(t:number):Point=>[sign*.065*Math.sin(t*Math.PI),.637+.248*t,-.006]
      for(let i=0;i<14;i++)g.beam(point(i/14),point((i+1)/14),.012,.012,p.gold,6,false)
    }
    g.orb([0,.758,-.011],.037,.057,.032,tint(0x5efced,1.23),12,7)
    g.beam([.052,.744,0],[.089,.56,.011],.004,.004,p.gold)
    g.beam([.089,.56,.011],[.097,.411,.043],.01,.019,0xa8302a)
    const m=g.mesh(paint({side:2}))
    m.name='松鹤杖'
    rig.right.hand.add(m)
    m.position.set(-.029,-.078,-.014)
  } else if(role==='apothecary') {
    // A lidded celadon flask, copper handle and gathered herbs.
    g.rings([[-.13,.033],[-.107,.072],[-.048,.092],[.016,.079],[.047,.045],[.091,.035],[.1,.042]],(_u,v)=>mix(0x2c765e,0x8fcaa3,v),16)
    for(const [y,r] of [[-.109,.071],[.027,.068],[.089,.044]])g.rings([[y,r],[y+.009,r]],p.gold,16)
    g.beam([0,.092,0],[0,.136,0],.029,.034,0x84502e,9)
    for(let i=0;i<6;i++){
      const a=i*TAU/6
      const end:Point=[.127*Math.cos(a),.195+i*.019,.098*Math.sin(a)]
      g.beam([0,.087,0],end,.003,.0015,0x4e994a,6)
      petals(g,end,.0253,i%2?p.cord:p.cloth,p.gold)
    }
    const m=g.mesh(paint({side:2,roughness:.35}))
    m.name='青瓷药瓶'
    rig.left.hand.add(m)
    m.scale.setScalar(.703)
    m.position.set(.066,-.069,-.098)
  } else {
    g.grid(26,5,(u,v)=>{
      const a=u*TAU,r=.12+.002*Math.sin(v*11)
      return [Math.sin(a)*r,.161+v*.027,.011+Math.cos(a)*r]
    },(_u,v)=>v>.94?p.gold:p.cord)
    g.orb([0,.171,-.113],.014,.017,.009,p.gold)
    const m=g.mesh(paint({side:2}))
    m.name='赤霞抹额'
    rig.head.add(m)
  }
}
