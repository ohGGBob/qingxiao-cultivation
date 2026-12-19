import { Geo, mix, Point, Tint, tint } from '../utils/Geometry'
import { clamp, lerp, smooth, TAU } from '../utils/math'
import { Palette } from './Palette'
import { Role, Rig, sides, Skin } from './Rig'
import { hands } from './Hands'
import { lock } from './Hair'
import { fightingCollar, layeredShoulder, longSleeve, scholarMantle } from './Attire'
import { braided, petals, thread } from './Trim'

const body=[
  [.883,.168,.123,.011],[.936,.179,.131,.007],[1.002,.157,.121,.004],
  [1.066,.147,.113,0],[1.124,.15,.115,-.001],[1.199,.166,.123,-.004],
  [1.278,.186,.137,-.004],[1.356,.207,.151,-.004],[1.401,.216,.139,-.001],
  [1.442,.222,.119,.001],[1.474,.184,.101,.001],[1.494,.11,.086,-.005],
  [1.501,.087,.074,-.008]
]
function torso(y:number,feminine:boolean) {
  let j=0
  while (j<body.length-2 && body[j+1][0]<y)j++
  const lo=body[j],hi=body[j+1],k=clamp((y-lo[0])/(hi[0]-lo[0]))
  const rx=lerp(lo[1],hi[1],k)*(feminine?.91:1)
  const rz=lerp(lo[2],hi[2],k)*(feminine?.954:1)
  return [rx,rz,lerp(lo[3],hi[3],k)]
}
function fasten(g:Skin,rig:Rig) {
  return g.along([rig.chest,rig.waist,rig.pelvis],.115)
}
function front(x:number,y:number,fem:boolean,offset=.003):Point {
  const [rx,rz,z]=torso(y,fem)
  return [x,y,z-rz*Math.sqrt(clamp(1-(x/rx)**2))-offset]
}

export function medal(g:Geo,x:number,y:number,z:number,size:number,base:Tint,jewel:Tint,sign=-1) {
  const at=(u:number,v:number,k=0):Point=>[x+u*size,y+v*size,z+sign*k*size]
  g.quad(at(0,1.31),at(1,0),at(0,-1.31),at(-1,0),base)
  for(const s of sides){
    g.triangle(at(s*.8,.12,.11),at(0,1.11,.13),at(0,-.97,.13),tint(base,s===1?1.23:.81))
    g.triangle(at(0,.91,.21),at(s*.54,0,.21),at(0,-.91,.21),tint(jewel,s===1?1.56:.88))
  }
}
function chain(g:Geo,a:Point,b:Point,drop:number,width:number,tone:Tint,n=13) {
  const p=(t:number):Point=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t)-Math.sin(t*Math.PI)*drop,lerp(a[2],b[2],t)]
  for(let i=0;i<n;i++)g.beam(p(i/n),p((i+1)/n),width,width,tone,5,false)
}

export function jacket(rig:Rig,role:Role,p:Palette) {
  const skin=new Skin(),cloth=new Skin(),metal=new Skin()
  const feminine=role==='apothecary'
  const scholar=feminine||role==='elder',veteran=role==='instructor'
  skin.rings([[1.441,.084,.072,0,-.005],[1.516,.065,.06,0,-.009],[1.575,.058,.058,0,-.015],
    [1.637,.059,.059,0,-.02],[1.716,.059,.058,0,-.02]],p.skin,20)
  skin.blend(rig.neck,rig.head,1.56,1.61)
  for(const s of sides) {
    skin.orb([s*.09,1.68,-.014],.016,.035,.021,p.skin,11,7)
    skin.orb([s*.098,1.677,-.02],.011,.026,.012,mix(p.skin,0xcb866e,.32),10,6)
    skin.fixed(rig.head)
    if(s<0||feminine) {
      metal.beam([s*.098,1.657,-.017],[s*.099,1.615,-.022],.003,.002,p.gold,6)
      medal(metal,s*.099,1.607,-.023,.009,p.gold,p.gem)
      metal.fixed(rig.head)
    }
  }
  const begin=cloth.n
  cloth.grid(44,30,(u,t)=>{
    const y=lerp(.883,1.501,t),[rx,rz,z]=torso(y,feminine)
    const a=u*TAU
    const folds=.0051*Math.sin(13*a+12*y)*(.22+.78*smooth(1.41,1.08,y))
    return [Math.sin(a)*(rx+folds),y,Math.cos(a)*(rz+folds)+z]
  },(u,v)=>mix(p.dark,p.mid,.116+.173*Math.sin(TAU*u*8+v*7)**2+.25*v))
  cloth.weld(begin,44,31)
  fasten(cloth,rig)

  // Crossing lapels follow the surface of the chest and taper into the belt.
  for(const s of sides) {
    const lapel=(u:number,t:number,extra=0):Point=>{
      const y=1.496-t*(s===1?.397:.182)
      const x=(s===1?lerp(.074,-.106,t):lerp(-.077,-.007,t))+(u-.5)*.079*(s>0?1:1-.463*t)
      return front(x,y,feminine,.014+extra+(s===1?.008:0))
    }
    cloth.grid(9,21,(u,v)=>lapel(u,v),(u,v)=>mix(p.cloth,p.lining,Math.abs(u-.5)*.56+v*.26))
    cloth.grid(2,21,(u,v)=>lapel(s===1?.06+u*.088:.86+u*.091,v,.0017),p.mid)
    metal.grid(1,19,(u,v)=>lapel(s===1?.16+u*.035:.79+u*.042,v,.002),p.gold)
    cloth.grid(2,20,(u,v)=>lapel(s===1?.87+u*.13:u*.13,v,.002),p.dark)
    if(s>0&&!scholar) {
      thread(metal,lapel,t=>[.71+.079*Math.sin(10*TAU*t),.04+.92*t],.016,p.gold,70,.003)
      for(let j=0;j<7;j++){
        const v=.186+j*.117
        metal.quad(lapel(.414,v-.026,.004),lapel(.532,v,.004),lapel(.414,v+.026,.004),lapel(.308,v,.004),p.gold)
      }
    }
  }
  // Raised collar with embroidered borders on the rear and sides.
  for(const [a,b,y,c] of [[.78,.70,1.467,p.mid],[.78,.76,1.523,p.gold],[.69,.67,1.536,p.cloth]] as const) {
    cloth.grid(32,2,(u,v)=>{
      const t=lerp(-a,a,u)*Math.PI,r=.105-v*(a-b)*.15+(y>1.53?-.018:0)
      return [Math.sin(t)*r,y+v*(y<1.5?.059:.013)-.058*(Math.abs(t)/Math.PI)**3,Math.cos(t)*(r*.86)-.011]
    },c)
  }
  fasten(cloth,rig);fasten(metal,rig)
  if(scholar)scholarMantle(cloth,metal,rig,p,role)
  else fightingCollar(cloth,metal,rig,p,veteran)
  for(const s of sides) {
    // Sleeveless outer coat, front pleats, and flowing brocade strips.
    const robe=(u:number,t:number,add=0):Point=>{
      const y=1.482-.48*t
      const a=s*(.51+t*.53+u*(1.47-.27*t))
      const [rx,rz,oz]=torso(y,feminine),folds=.005*Math.cos(u*4*TAU+t*5)+add
      return [Math.sin(a)*(rx+.012+folds),y+Math.sin(u*Math.PI)*.017*(1-t),oz-Math.cos(a)*(rz+.017+folds)]
    }
    cloth.grid(17,19,(u,v)=>robe(u,v),(u,v)=>mix(p.cloth,p.lining,.12+.33*v+.26*Math.sin(u*TAU*3+v*8)**2))
    cloth.grid(4,18,(u,v)=>robe(u*.151,v,.004),p.mid)
    metal.grid(1,18,(u,v)=>robe(.135+.026*u,v,.007),p.gold)
    cloth.grid(1,15,(u,v)=>robe(.17+.018*u,v,.004),p.dark)
    const vine=(u:number,v:number)=>robe(.21+u*.013+.21*v+.058*Math.sin(v*7.1),.31+.51*v,.007)
    metal.grid(1,14,vine,p.gold)
    for(let i=1;i<=4;i++){
      const v=i/5
      const a=vine(1,v),b=vine(1,v+.089)
      metal.triangle(a,b,robe(.35+.18*v,.31+.51*v,.007),p.gold)
    }
  }
  fasten(cloth,rig);fasten(metal,rig)
  // Obi, leather support and gold clasps.
  cloth.rings([[.982,.181,.139],[.991,.191,.15],[1.03,.178,.144],[1.084,.176,.139],[1.106,.179,.14]],p.dark,36)
  cloth.rings([[1.017,.189,.151],[1.071,.184,.146]],p.mid,36)
  for(const [y,rx,rz,h] of [[.987,.192,.152,.012],[1.012,.191,.153,.007],[1.074,.187,.147,.005],[1.096,.184,.147,.011]]) {
    metal.rings([[y,rx,rz],[y+h,rx-.001,rz-.001]],p.gold,36)
  }
  for(let i=0;i<20;i++){
    const a=TAU*i/20
    const x=Math.sin(a)*.187,z=Math.cos(a)*.15
    metal.orb([x,1.045,z],.008,.009,.008,i%2?p.gold:p.trim,6,4)
  }
  metal.block([0,1.046,-.156],.119,.079,.017,p.gold,.007)
  metal.block([0,1.046,-.165],.095,.062,.011,p.dark,.004)
  medal(metal,0,1.046,-.177,.042,p.gold,p.gem)
  medal(metal,0,1.046,.156,.041,p.gold,p.gem,1)
  chain(metal,[.035,1.056,-.169],[.159,1.036,-.096],.068,.003,p.gold)
  chain(metal,[.061,1.051,-.162],[.164,1.024,-.095],.082,.0022,p.gold)
  medal(metal,.147,.976,-.155,.027,p.gold,p.gem)
  for(const s of sides){
    braided(metal,[s*.049,1.019,-.157],[s*.162,.998,-.117],.036,.0038,p.gold,p.mid)
    if(feminine)petals(metal,[s*.124,1.046,-.126],.033,p.cord,p.gold)
  }
  cloth.fixed(rig.pelvis);metal.fixed(rig.pelvis)
  for(let i=0;i<5;i++){
    const x=-.142-i*.004
    lock(cloth,[[x,1.018,-.128],[x,.923,-.169],[x+.012,.819,-.178],[x-.01,.665-i*.012,-.194]],.0053,.003,p.cord,0xf16e45)
  }
  cloth.along(rig.sash,.063)
  metal.orb([-.145,.957,-.153],.022,.023,.022,p.gold)
  metal.orb([-.145,.918,-.17],.019,.024,.02,p.gem)
  metal.fixed(rig.sash[0])
  for(const l of rig.limbs) {
    const s=l.side
    // Textile expansion at the elbow, wind cuffs taper into a hard forearm guard.
    const rows:[number,number,number,number,number][]=[
      [.858,.031,.033,s*.254,-.018],[.906,.04,.042,s*.254,-.017],[.995,.05,.052,s*.251,-.009],
      [1.046,.059,.059,s*.248,-.006],[1.068,.08,.08,s*.247,.002],[1.122,.083,.089,s*.246,.013],
      [1.162,.086,.087,s*.244,.014],[1.218,.083,.085,s*.239,.008],[1.281,.08,.079,s*.235,.002],
      [1.354,.082,.086,s*.228,0],[1.427,.086,.088,s*.219,.002],[1.465,.077,.076,s*.213,0],
      [1.485,.049,.05,s*.205,0],[1.492,.006,.008,s*.201,0]
    ]
    if(scholar)for(const row of rows) {row[1]*=.89;row[2]*=.91}
    cloth.rings(rows,(u,v,_i,j)=>j<4?p.dark:veteran&&j<9?mix(p.skin,0xbb6738,.27):mix(p.cloth,p.lining,.15+.27*Math.cos(u*TAU*6.5+v*8)**2+.21*(1-v)),18)
    cloth.along([l.upper,l.forearm,l.hand],.065)
    if(scholar){
      longSleeve(cloth,metal,l,p,feminine)
      hands(skin,cloth,l,p)
      continue
    }
    const bands:[number,number,number,Tint][]=[
      [.869,.042,.012,p.gold],[.889,.045,.021,p.mid],[.927,.052,.009,p.gold],[.941,.055,.041,p.mid],
      [1.006,.062,.017,p.gold],[1.025,.067,.013,p.trim],[1.043,.076,.023,p.dark],[1.065,.089,.011,p.gold],
      [1.248,.093,.042,p.dark],[1.277,.094,.009,p.gold],[1.304,.091,.014,p.mid]
    ]
    for(const [y,r,h,c] of bands){
      const x=s*(y>1.15?.234:lerp(.254,.247,(y-.86)/.2)),z=y>1.15?.002:lerp(-.018,0,(y-.86)/.2)
      const a=r+.004
      cloth.rings([[y,a,a,x,z],[y+h,a+.001,a+.001,x,z]],c,22)
    }
    cloth.along([l.upper,l.forearm,l.hand],.065)
    // Seamed glove plates face outwards.
    const band=(u:number,v:number,d=0):Point=>{
      const angle=(u-.5)*1.46,r=.055+.024*v+d
      return [s*(.25+Math.cos(angle)*r),.909+.119*v-.029*Math.sin(u*Math.PI)*(1-v),Math.sin(angle)*r-.013+.01*v]
    }
    metal.grid(8,7,(u,v)=>band(u,v),(u,v)=>u<.08||u>.92||v<.09||v>.94?p.gold:p.mid)
    metal.quad(band(.5,.126,.01),band(.27,.549,.006),band(.5,.891,.008),band(.73,.549,.006),p.gold)
    metal.triangle(band(.5,.247,.011),band(.394,.548,.013),band(.5,.781,.013),p.trim)
    metal.along([l.upper,l.forearm,l.hand],.065)
    if(!veteran||s===1)layeredShoulder(cloth,metal,l,p,veteran)
    if(!veteran) {
      medal(metal,s*.174,1.418,-.118,.038,p.gold,p.gem)
      if(s===-1){
        braided(metal,[-.17,1.402,-.116],[-.072,1.308,-.162],.034,.003,p.gold,p.cloth)
        braided(metal,[-.183,1.408,-.115],[-.073,1.293,-.161],.044,.0027,p.gold,p.cloth)
      }
    }
    metal.fixed(l.clavicle)
    hands(skin,cloth,l,p)
  }
  return {cloth,metal,skin}
}
