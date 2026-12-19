import * as T from 'three'
import { Geo, mix, Point, tint, paint } from '../utils/Geometry'
import { TAU } from '../utils/math'
import { Herb } from '../data/discoveries'
import { lock } from '../characters/Hair'
import { medal } from '../characters/Jacket'
import { bronze, gold, ink, jade, timber } from '../world/Architecture'

export const herbTones={dew:0x53ffcd,lotus:0x8edfff,orchid:0xc49dff}
export function herbModel(type:Herb) {
  const g=new Geo(),lotus=type==='lotus'
  const glow=tint(herbTones[type],2.13)
  for(let i=0;i<8;i++){
    const a=i*2.4,c=Math.cos(a),s=Math.sin(a),h=lotus?.09:.26+.111*Math.sin(i*.53)
    const point=(t:number,q:number):Point=>{
      const k=Math.sin(Math.PI*t)
      const d=t*(lotus?.465:.316)
      return [c*d+s*q*k,h*t+.097*k-.031*Math.abs(q)*k-.017,s*d-c*q*k*t]
    }
    g.grid(4,8,(u,v)=>point(v,(u-.5)*(lotus?.328:.134)),(u,v)=>mix(0x146a4e,0x82e48b,v*.68+Math.cos(u*6)*.21))
    g.grid(1,8,(u,v)=>{const p=point(v,(u-.5)*.008);p[1]+=.003;return p},0xadf88c)
  }
  const y=lotus?.27:.576
  g.beam([0,-.097,0],[0,y,0],.017,.01,0x387b54,6)
  for(let i=0;i<9;i++){
    const a=i*TAU/9,r=i%2?.111:.138,h=y+(i%2?.18:.097)
    const x=Math.sin(a)*r,z=Math.cos(a)*r
    lock(g,[[0,y-.04,0],[x*.48,y+.02,z*.47],[x*.92,h-.037,z*.91],[x,h,z]],.042,.019,i%2?0xfbeeb5:0xe4faf0,glow,[Math.sin(a),-.21,Math.cos(a)],.031,6)
  }
  g.rings([[y,.016],[y+.077,.044],[y+.137,.035],[y+.217,0]],glow,8)
  const mesh=g.mesh(paint({side:T.DoubleSide,emissive:herbTones[type],emissiveIntensity:.126}))
  mesh.name=type
  return mesh
}
export function cacheModel() {
  const root=new T.Group()
  const base=new Geo(),lid=new Geo()
  const enamel=0x245462
  base.block([0,.256,0],1.14,.451,.679,timber,.069)
  base.block([0,.277,0],1.178,.294,.693,enamel,.035)
  base.block([0,.127,0],1.209,.092,.744,bronze,.029)
  base.block([0,.476,0],1.21,.074,.771,gold,.017)
  base.block([0,.516,0],1.123,.035,.698,ink)
  for(let i=0;i<11;i++){
    const a=i*TAU/11
    base.orb([Math.cos(a)*.363,.541,Math.sin(a)*.171],.095,.083,.067,tint(i%3?gold:jade,1.61),7,4)
  }
  for(const sign of [-1,1]){
    for(const k of [-1,1]){
      base.block([sign*.469,.274,k*.343],.087,.42,.041,gold,.01)
      base.block([sign*.481,.067,k*.27],.181,.134,.155,bronze,.024)
      base.block([sign*.322,.278,k*.347],.023,.331,.028,bronze)
    }
    medal(base,sign*.266,.297,.365,.076,gold,jade)
  }
  for(let j=0;j<11;j++){
    const at=(x:number,t:number,r=.374):Point=>[x,Math.sin(Math.PI*t)*r*.71+.038,.372-Math.cos(Math.PI*t)*r]
    const a=j/11,b=(j+1)/11
    lid.quad(at(-.581,a),at(.581,a),at(.581,b),at(-.581,b),j%2?0x267077:enamel)
    for(const s of [-1,1]){
      lid.triangle(at(s*.58,a),at(s*.58,b),[s*.58,.034,.373],enamel)
      lid.quad(at(s*.41,a,.385),at(s*.52,a,.385),at(s*.52,b,.385),at(s*.41,b,.385),gold)
    }
  }
  lid.block([0,.017,.374],1.197,.072,.761,bronze,.015)
  lid.block([0,-.011,.757],.236,.212,.034,ink,.015)
  medal(lid,0,-.033,.783,.102,gold,tint(jade,2.11))
  const mat=paint({side:T.DoubleSide,metalness:.19,roughness:.55})
  root.add(base.mesh(mat))
  const cap=lid.mesh(mat);cap.name='lid';cap.position.set(0,.509,-.372)
  root.add(cap)
  return root
}
