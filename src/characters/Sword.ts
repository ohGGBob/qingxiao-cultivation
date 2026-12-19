import { Geo, paint, tint } from '../utils/Geometry'

/** 霁月. The grip is at the origin, blade points along local +Y. */
export function swordGeometry(flying=false) {
  const g=new Geo()
  const steel=0xd7eeef,edge=0xffffff,teal=0x176676,dark=0x122b42,gold=0xe5bc69
  const m=flying?1.6:1
  const rows=[[.16,.052],[.255,.058],[.32,.043],[.95,.035],[1.1,.028],[1.27,.0001]]
  for (const sign of [-1,1]) {
    for(let i=0;i<rows.length-1;i++) {
      const [y,w]=rows[i],[yy,ww]=rows[i+1],t=i===rows.length-2?0:.015
      for(const k of [-1,1]) {
        const x=sign*w*m,nx=sign*ww*m
        g.quad([0,y,.015*k],[x*.76,y,.007*k],[nx*.76,yy,t*.5*k],[0,yy,t*k],k*sign===1?steel:0x88b6ce)
        g.quad([x*.76,y,.007*k],[x,y,0],[nx,yy,0],[nx*.76,yy,t*.5*k],edge)
      }
    }
    for (const k of [-1,1]) {
      const dz=.0165*k
      g.triangle([-.008,.2,dz],[.008,.2,dz],[0,1.06,dz],tint(0x37ffeb,1.65))
      g.triangle([0,.154,dz*1.45],[sign*.123,.226,dz],[0,.199,dz*1.45],gold)
    }
    g.beam([0,.13,0],[sign*.125*m,.174,0],.036,.014,gold)
    g.beam([sign*.125*m,.174,0],[sign*.145*m,.219,0],.014,.002,0xfee8a6)
  }
  g.beam([0,-.17,0],[0,.14,0],.023,.023,dark,10)
  for(let i=0;i<12;i++) g.beam([0,-.137+i*.022,0],[0,-.126+i*.022,0],.024,.024,i%5?teal:gold,10)
  g.orb([0,-.175,0],.034,.052,.034,gold)
  g.orb([0,.157,0],.057,.071,.034,gold)
  g.orb([0,.163,0],.028,.045,.04,tint(0x22ffe5,1.6))
  return g
}
export function sword(flying=false) {
  const blade=swordGeometry(flying).mesh(paint({side:2,metalness:.3,roughness:.28})) as import('three').Mesh<import('three').BufferGeometry,import('three').MeshStandardMaterial>
  blade.name='霁月'
  return blade
}
