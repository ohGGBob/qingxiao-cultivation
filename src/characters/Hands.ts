import * as T from 'three'
import { Geo, Point, mix, tint } from '../utils/Geometry'
import { Limb, Skin } from './Rig'
import { Palette } from './Palette'

function segment(g:Geo,from:Point,to:Point,r:number,tip:number,c:number){
  const a=new T.Vector3(...from),b=new T.Vector3(...to),axis=b.clone().sub(a).normalize()
  const n=new T.Vector3(0,0,1).cross(axis).normalize(),other=axis.clone().cross(n)
  const start=g.n,k=7
  const profile=[[0,.93],[.16,1],[.68,.95],[.93,.85],[1,.68]]
  for(let j=0;j<profile.length;j++) {
    const [t,m]=profile[j],center=a.clone().lerp(b,t)
    const rad=(r+(tip-r)*t)*m
    for(let i=0;i<k;i++){
      const angle=i*Math.PI*2/k
      const pt=center.clone().addScaledVector(n,Math.cos(angle)*rad).addScaledVector(other,Math.sin(angle)*rad)
      g.point(pt.toArray(),tint(c,.86+.14*Math.sin(t*Math.PI)))
      if(j>0){
        const l=start+(j-1)*k+i,h=start+(j-1)*k+(i+1)%k
        g.indices.push(l,h,l+k,h,h+k,l+k)
      }
    }
  }
  const center=g.point(to,c)
  for(let i=0;i<k;i++)g.indices.push(center,center-k+i,center-k+(i+1)%k)
}
export function hands(g:Skin,glove:Skin,l:Limb,p:Palette) {
  const {side:s,hand,digits}=l
  g.rings([
    [.781,.014,.035,s*.251,-.011],[.793,.018,.046,s*.252,-.012],
    [.817,.023,.047,s*.252,-.013],[.841,.026,.041,s*.253,-.019],
    [.869,.026,.031,s*.254,-.018],[.91,.032,.035,s*.253,-.015]
  ],p.skin,14)
  g.blend(l.forearm,hand,.901,.852)
  glove.rings([
    [.813,.023,.049,s*.252,-.013],[.824,.026,.049,s*.252,-.014],
    [.845,.028,.044,s*.253,-.019],[.869,.029,.035,s*.254,-.018],[.89,.032,.037,s*.253,-.016]
  ],(_u,v)=>v<.07?p.gold:p.dark,14)
  glove.blend(l.forearm,hand,.901,.855)
  for(let k=0;k<5;k++) {
    const finger=digits[k],base=finger[0].bind,distal=finger[2].bind
    const r=k===0?.0115:k===4?.0088:.0097
    const end:Point=k===0?[s*.207,.773,-.064]:[s*.245,distal[1]-(k===4?.016:.021),distal[2]]
    for(let j=0;j<3;j++) {
      const joint=finger[j],next=j<2?finger[j+1].bind:end
      const v=joint.bind,scale=1-j*.096
      segment(g,v,next,r*scale,r*(scale-.04),p.skin)
      g.orb(v,r*scale,.0092,r*scale,p.skin,7,4)
      if(j===2) {
        g.orb(end,r*.69,r*.45,r*.71,p.skin,7,4)
        g.orb([s*(Math.abs(end[0])+.005),end[1]+.0068,end[2]],.0021,.0061,.0047,mix(p.skin,0xffede0,.63),7,4)
      }
      g.fixed(joint)
    }
    if(k===2){
      glove.beam([base[0],base[1]-.001,base[2]],[base[0],base[1]-.007,base[2]],r*1.16,r*1.16,p.gold,10,false)
      glove.fixed(finger[0])
    }
  }
}
