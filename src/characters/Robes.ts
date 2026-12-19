import { mix, Point } from '../utils/Geometry'
import { lerp, smooth, TAU } from '../utils/math'
import { Rig, Role, Skin } from './Rig'
import { medal } from './Jacket'
import { Palette } from './Palette'
import { curlicue, petals, thread } from './Trim'

export function robes(rig:Rig,role:Role,p:Palette,cloth:Skin,metal:Skin) {
  const elder=role==='elder',fem=role==='apothecary',fighter=role==='instructor'
  for(const l of rig.limbs) {
    const s=l.side
    // Trouser legs taper beneath wrapped riding boots.
    cloth.rings([
      [.255,.047,.049,s*.103,.006],[.37,.056,.063,s*.103,-.002],[.44,.071,.074,s*.101,-.009],
      [.502,.078,.082,s*.099,-.02],[.544,.079,.086,s*.099,-.015],[.592,.073,.075,s*.099,-.009],
      [.679,.087,.097,s*.098,-.004],[.79,.096,.104,s*.097,.001],[.878,.094,.115,s*.091,.005],
      [.957,.092,.121,s*.087,.009],[.999,.068,.101,s*.083,.008]
    ],(u,t)=>mix(0x151c30,p.dark,.21+.33*t+.17*Math.cos(u*7*TAU+t*6)**2),18)
    cloth.along([l.thigh,l.shin,l.foot],.09)
    // Toecaps, heel and raised sole have separate contours.
    const boot:[number,number,number,number,number][]=[
      [.007,.05,.124,s*.104,-.047],[.013,.059,.145,s*.104,-.056],
      [.032,.06,.148,s*.104,-.059],[.046,.059,.146,s*.104,-.061],
      [.058,.06,.145,s*.104,-.063],[.074,.059,.141,s*.104,-.059],
      [.092,.055,.109,s*.104,-.026],[.128,.049,.065,s*.104,.006],
      [.168,.05,.057,s*.104,.011],[.187,.047,.055,s*.104,.01]
    ]
    cloth.rings(boot,(_u,_v,_i,j)=>j<=1?0x121829:j===2?p.gold:j===4?p.mid:p.dark,18)
    cloth.blend(l.foot,l.toe,-.083,-.173,2)
    cloth.rings([
      [.095,.05,.064,s*.104,.006],[.156,.054,.063,s*.104,.011],[.188,.057,.057,s*.104,.011],
      [.25,.055,.065,s*.103,.009],[.353,.07,.078,s*.103,0],[.406,.074,.078,s*.101,-.005],
      [.45,.079,.087,s*.101,-.009],[.459,.072,.075,s*.101,-.011]
    ],(u,v)=>mix(p.dark,p.mid,.3*v+.17*Math.abs(Math.cos(u*TAU*4))),16)
    cloth.blend(l.shin,l.foot,.18,.095)
    for(const [y,r,d] of [[.17,.06,.067],[.196,.058,.062],[.399,.078,.083],[.436,.081,.09],[.45,.082,.091]]) {
      const z=lerp(.023,-.012,y/.45)
      metal.rings([[y,r,d,s*.103,z],[y+.009,r+.002,d+.001,s*.103,z]],p.gold,16)
    }
    metal.grid(6,9,(u,v)=>{
      const a=(u-.5)*1.76
      return [s*.103+Math.sin(a)*(.062+.02*v),.184+v*.274-.043*Math.abs(u-.5),.01-.02*v-Math.cos(a)*(.073+.023*v)]
    },(u,_v)=>u<.08||u>.92?p.gold:p.mid)
    medal(metal,s*.103,.384,-.105,.026,p.gold,p.gem)
    metal.fixed(l.shin)

    // Separate trailed panels on each hip. A wandering hemline prevents a rigid bell silhouette.
    const length=elder?.878:fem?.816:fighter?.526:.731
    const panel=(u:number,t:number,layer:number,offset=0):Point=>{
      const a=lerp(layer===0?.084:.29,layer===0?Math.PI-.03:Math.PI-.257,u)+t*(.035+.24*(1-u))
      const flared=smooth(0,1,t)
      const split=.076*t*t
      const ripple=.012*Math.sin(19*u+4.1*t)*(.27+.73*t)+.007*Math.cos(41*u+6*t)*t
      const r=offset+layer*.033+ripple*.78
      const rx=.181+.057*t+.034*flared+r,rz=.139+.051*t+.081*flared+r
      const hem=.025*Math.cos(2.8*u+1.4)+.066*Math.sin(6*u)+.052*(1-u)
      const minY=1.015-length+(layer===1?.121:0)+hem
      return [s*(Math.sin(a)*rx+split),lerp(1.016,minY,t),-Math.cos(a)*rz+.024*t+.044*t*t]
    }
    for(const k of [0,1]) {
      const d=(u:number,v:number,off=0)=>panel(u,v,k,off)
      cloth.grid(27,18,(u,v)=>d(u,v),(u,v)=>{
        const shadow=.182+.134*Math.sin(24*u+4*v)+.18*v
        if(k===0)return mix(p.dark,p.mid,shadow)
        return mix(p.cloth,p.lining,.08+.25*shadow+.65*smooth(.4,1,v))
      })
      cloth.grid(27,3,(u,v)=>d(u,.902+v*.099,.0021),k===1?p.mid:p.dark)
      metal.grid(27,1,(u,v)=>d(u,.963+v*.017,.0032),p.gold)
      metal.grid(27,1,(u,v)=>d(u,.887+v*.012,.0034),k===1?p.gold:p.trim)
      for(const start of [0,.966]) {
        cloth.grid(1,20,(u,v)=>d(start+u*.034,v,.0028),p.dark)
        metal.grid(1,20,(u,v)=>d(start+.011+u*.011,v,.0038),p.gold)
      }
      if(k) {
        curlicue(metal,d,.371,.62,.091,.105,p.gold,1)
        curlicue(metal,d,.718,.532,.082,.076,p.gold,-1)
        thread(metal,d,t=>[.21+.54*t,.691+.043*Math.cos(t*5.21)],.009,p.gold,22)
        if(fem){
          petals(cloth,d(.21,.601,.014),.037,0xff99a3,p.gold)
          petals(cloth,d(.34,.46,.016),.023,0xf4789b,p.gold)
        }
        for(let i=0;i<8;i++) {
          const u=.089+i*.114,h=.09+.077*Math.cos(i*1.27)
          metal.quad(d(u,.901,.004),d(u+.013,.861,.004),d(u,.85-h,.004),d(u-.015,.864,.004),p.gold)
        }
        cloth.grid(24,2,(u,v)=>d(.09+.82*u,.821+.021*v+Math.sin(14*u)*.033,.0035),p.mid)
      }
    }
    const weight=(_x:number,y:number,z:number):[typeof rig.pelvis,typeof rig.pelvis,number,typeof rig.pelvis,number]=>{
      const a=smooth(1.014,.832,y),bend=smooth(.766,.37,y)
      const forward=smooth(.122,-.124,z)
      const track=(.31+.56*forward)*a
      return [rig.pelvis,l.thigh,track,bend>.48?l.skirt[2]:l.skirt[1],a-track]
    }
    cloth.tailor(weight);metal.tailor(weight)

    // Two panels open from a single shoulder yoke and ripple independently in motion.
    const cape=(u:number,v:number,d=0):Point=>{
      const width=lerp(.195,.148,v)+.071*Math.sin(v*Math.PI)
      const gap=(fem?.011:.014)+.079*v*v
      const x=s*(width*u+gap*v+.002)
      const h=1.45+.031*(1-u)-v*(fighter?.67:fem?.801:elder?1.29:1.08)+Math.abs(u-.63)*v**4*.253
      const z=.148+.033*Math.sin(v*Math.PI)+.233*v*v-.039*u*u
        +(.007+.01*v)*Math.cos(u*TAU*2+v*3)+d
      return [x,h,z]
    }
    cloth.grid(18,28,(u,v)=>cape(u,v),(u,v)=>mix(p.dark,p.mid,.16+.69*smooth(.43,1,v)+.11*Math.sin(u*TAU*2+v*3)))
    cloth.grid(18,4,(u,v)=>cape(u,.91+v*.09,.002),p.dark)
    for(const start of [0,.952]) {
      cloth.grid(2,24,(u,v)=>cape(start+u*.048,v,.0018),p.lining)
      metal.grid(1,24,(u,v)=>cape(start+.017+u*.019,v,.0027),p.gold)
    }
    metal.grid(16,1,(u,v)=>cape(u,.945+v*.013,.003),p.gold)
    curlicue(metal,cape,.55,.546,.121,.059,p.gold,-1)
    thread(metal,cape,t=>[.592+.163*Math.sin(4.67*t),.422+.325*t],.011,p.trim,24)
    for(let i=0;i<6;i++) {
      const u=.137+i*.141
      metal.quad(cape(u,.921,.003),cape(u+.033,.86,.003),cape(u,.71-.091*Math.sin(i*1.4),.003),cape(u-.035,.86,.003),i%2?p.gold:p.trim)
    }
    // Brocade wing sewn into the shoulder mantle.
    for(let j=0;j<7;j++) {
      const start=.12+.083*j,finish=.862-j*.028
      cloth.grid(3,13,(u,t)=>{
        const x=lerp(.073,finish,t**.86)
        const y=lerp(.113+.012*j,start*.58,t)+.032*Math.sin(t*Math.PI)+.018*Math.sin(u*Math.PI/2)*Math.sin(t*Math.PI)
        return cape(x,y,.006)
      },j%2?p.trim:p.gold)
    }
    cloth.along(l.mantle,.103);metal.along(l.mantle,.103)
  }
  const apron=(u:number,v:number,d=0):Point=>[
    (u-.5)*(.118+.058*v),.996-.512*v+Math.abs(u-.5)*.124*v**6,
    -.159-.069*v-.016*Math.sin(Math.PI*u)+.003*Math.cos(4*TAU*u+v)-d
  ]
  cloth.grid(12,18,(u,v)=>apron(u,v),(_u,v)=>mix(p.dark,p.mid,.27+.52*v))
  for(const k of [.046,.914])metal.grid(2,16,(u,v)=>apron(k+u*.031,v,.002),p.gold)
  metal.grid(12,1,(u,v)=>apron(u,.935+v*.016,.003),p.gold)
  for(let j=0;j<3;j++) {
    const t=.67+j*.078
    metal.triangle(apron(.25,t,.014),apron(.75,t,.014),apron(.5,t+.081,.009),j===2?p.gold:p.trim)
  }
  cloth.along(rig.apron,.086);metal.along(rig.apron,.086)
  // Shoulder yoke covers the central seam above the waist.
  cloth.grid(30,13,(u,v)=>{
    const x=(u-.5)*.445
    const z=.174-.043*Math.pow(Math.abs(u-.5)*2,2)+v*.03
    return [x,1.467+.031*Math.sin(u*Math.PI)-v*(.038+.18*Math.sin(u*Math.PI)),z]
  },(u,v)=>v>.91?p.gold:mix(p.dark,p.mid,.18+.27*Math.sin(u*Math.PI)))
  cloth.fixed(rig.chest)
  medal(metal,0,1.381,.209,.055,p.gold,p.gem,1)
  metal.fixed(rig.chest)
}
