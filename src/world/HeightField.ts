import { CLIFF_Y, RUINS_Y, SECT_Y, WATER_Y, streamZ, trails } from '../data/places'
import { clamp, lerp, smooth, sq } from '../utils/math'
import { fbm, noise } from './Noise'
import { vistas } from '../data/vistas'

export const TILE=64, HALF=448, COUNT=HALF*2+1
const gaussian=(x:number,z:number,ax:number,az:number,w:number,d:number)=>Math.exp(-sq((x-ax)/w)-sq((z-az)/d))
const terrace=(x:number,z:number,ax:number,az:number,r:number,d:number,fade:number)=>smooth(fade,0,Math.max(Math.abs(x-ax)-r, Math.abs(z-az)-d))
const peaks=[
  [-279,104,97,53,87],[-274,-117,149,53,72],[-215,-282,138,54,70],[-106,-244,71,54,36],
  [-30,-297,94,48,69],[63,-337,121,36,57],[176,-339,116,64,66],[197,-181,64,45,72],
  [307,-180,105,39,74],[326,-61,163,41,47],[282,72,56,39,49],[235,194,86,55,35],
  [115,228,119,36,60],[-2,239,69,44,65],[-129,186,79,58,42],[-175,310,124,67,49],
  [-303,289,132,51,75],[93,335,92,71,58],[325,306,99,41,77],[-358,-322,105,55,51]
]
const routes=trails.flatMap(line=>line.slice(1).map(([x,z,h],i)=>{
  const [ax,az,ah]=line[i],dx=x-ax,dz=z-az,dh=h-ah
  return {ax,az,ah,dx,dz,dh, minX:Math.min(x,ax)-15,maxX:Math.max(x,ax)+15,minZ:Math.min(z,az)-15,maxZ:Math.max(z,az)+15,len:1/(dx*dx+dz*dz)}
}))

/** Prebaked at 1 m spacing. Physics interpolates the very same mesh triangles. */
export class HeightField {
  readonly data=new Float32Array(COUNT*COUNT)
  readonly road=new Uint8Array(COUNT*COUNT)
  readonly clearance=new Uint8Array(COUNT*COUNT)
  constructor() {
    for(let j=0;j<COUNT;j++) {
      const z=j-HALF
      const rowPeaks=peaks.filter(p=>Math.abs(z-p[1])<p[4]*2.75+14)
      const segments=routes.filter(s=>s.minZ<z && s.maxZ>z)
      const vista=vistas.find(s=>Math.abs(s.z-z)<40)
      for(let i=0;i<COUNT;i++) {
        const x=i-HALF,index=j*COUNT+i
        const broad=fbm(x*.012+16,z*.012-31)
        const detail=fbm(x*.071,z*.071,3)
        const edge=smooth(250,419,Math.max(Math.abs(x),Math.abs(z)))
        const warp=noise(x*.017+42,z*.017)*2-1
        const xx=x+warp*10+detail*3,zz=z+broad*14
        let m=0
        for(const [px,pz,ph,w,d] of rowPeaks) {
          if(Math.abs(x-px)>w*2.8+16) continue
          m+=ph*gaussian(xx,zz,px,pz,w,d)
        }
        const ridge=1-Math.abs(noise(xx*.027,zz*.027)*2-1)
        let h=11.5+broad*24+detail*4+ridge*3+(m+edge*65)*(.87+detail*.24+ridge*.25+warp*.1)
        h=Math.max(4.35+detail*.5,h)
        // Shelves and the steep, split eastern massif.
        const shelf=Math.hypot((x-197+warp*5)/58,(z-1+detail*10)/64)
        h+=smooth(1.15,.73,shelf)*(53+broad*20+ridge*7)
        h+=gaussian(x,z,220,-37,21,26)*26
        h=lerp(h,CLIFF_Y+.4*detail,smooth(.82,.48,shelf))
        h=lerp(h,CLIFF_Y,terrace(x,z,196,2,13,13,10))
        // The ruins, a sunken vault and its access ramp.
        h=lerp(h,RUINS_Y,terrace(x,z,87,-182,30,39,19))
        h=lerp(h,5,terrace(x,z,148,-182,7,7,6))
        h=lerp(h,7.5,terrace(x,z,-179,30,12,6,6))
        // River, lake and a rock lip behind the waterfall.
        const channel=Math.abs(z-streamZ(x)),lake=Math.hypot((x-3)/94,(z+34)/62)
        const wet=lake+warp*.048+detail*.052
        const bed=lerp(-4.5,WATER_Y+1.65,smooth(.42,1.07,wet))
        h=lerp(h,bed+detail*.8,smooth(1.32,1.01,wet))
        if(x<=-51 && x>=-226 && channel<52) {
          const delta=channel+detail*1.5
          const stream=lerp(1.44,5.65,smooth(2,10,delta))
          const weight=smooth(-221,-204,x)*smooth(-51,-79,x)*smooth(42,10,channel)
          h=lerp(h,stream+detail+.05*Math.max(0,channel-10),weight)
          h=lerp(h,36.4+detail*6,smooth(-203,-212,x)*smooth(33,9,delta)*smooth(-227,-220,x))
        }
        // The sect sits above the lake. Keep its paved precinct exactly level.
        h=lerp(h,SECT_Y,terrace(x,z,0,125,39,35,28))
        h=lerp(h,SECT_Y,terrace(x,z,0,102,10,16,12))
        h=lerp(h,SECT_Y,terrace(x,z,0,152,19,13,13))
        // Blend path heights before writing the packed travel mask.
        let best=225,hPath=0
        for (const s of segments) {
          if(x<s.minX || x>s.maxX) continue
          const t=clamp(((x-s.ax)*s.dx+(z-s.az)*s.dz)*s.len)
          const d=sq(x-s.ax-t*s.dx)+sq(z-s.az-t*s.dz)
          if(d<best) {best=d; hPath=s.ah+s.dh*t}
        }
        this.clearance[index]=Math.round(16*Math.sqrt(best))
        if(best<225) {
          const d=Math.sqrt(best)
          const blend=smooth(13,2.4,d)
          h=lerp(h,hPath+detail*.18*smooth(6,14,d),blend)
          this.road[index]=Math.round(255*smooth(3.1,1.2,d+detail*.8))
        }
        h=lerp(h,SECT_Y,terrace(x,z,0,91,5,5,4))
        h=lerp(h,CLIFF_Y,terrace(x,z,196,2,10,11,8))
        h=lerp(h,5,terrace(x,z,148,-182,7,10,7))
        h=lerp(h,6.35,terrace(x,z,148,-168,4,1,4))
        h=lerp(h,7.5,terrace(x,z,-182,30,11,6,4))
        h=lerp(h,RUINS_Y,terrace(x,z,87,-182,8,36,5))
        if(vista&&Math.abs(x-vista.x)<40) {
          const r=Math.hypot(x-vista.x,z-vista.z)
          h=lerp(h,vista.y,smooth(38+warp*1.81,16.38,r))
        }
        this.data[index]=h
      }
    }
  }
  height=(x:number,z:number)=>{
    const u=clamp(x+HALF,0,COUNT-1.001),w=clamp(z+HALF,0,COUNT-1.001)
    const i=Math.floor(u),j=Math.floor(w),a=u-i,b=w-j,k=i+j*COUNT,f=this.data
    if(a>=b) return f[k]*(1-a)+f[k+1]*(a-b)+f[k+COUNT+1]*b
    return f[k]*(1-b)+f[k+COUNT]*(b-a)+f[k+COUNT+1]*a
  }
  path(x:number,z:number) {
    return (this.road[Math.round(x+HALF)+Math.round(z+HALF)*COUNT]??0)/255
  }
  roadDistance(x:number,z:number) {
    return (this.clearance[Math.round(x+HALF)+Math.round(z+HALF)*COUNT]??240)/16
  }
  slope(x:number,z:number) {
    return Math.hypot(this.height(x+.55,z)-this.height(x-.55,z),this.height(x,z+.55)-this.height(x,z-.55))/1.1
  }
}
