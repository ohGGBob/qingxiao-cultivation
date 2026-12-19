import { rng, lerp, smooth } from '../utils/math'
import * as T from 'three'

const table=new Float32Array(256*256)
const random=rng(739028)
for(let i=0;i<table.length;i++) table[i]=random()
/** Compact, repeatable value noise with periodic boundary. */
export function noise(x:number,z:number,mask=255) {
  const i=Math.floor(x),j=Math.floor(z)
  const u=x-i,w=z-j
  const cx=u*u*(3-2*u),cz=w*w*(3-2*w)
  const a=i&mask,b=(i+1)&mask,c=(j&mask)<<8,d=((j+1)&mask)<<8
  return lerp(lerp(table[a+c],table[b+c],cx),lerp(table[a+d],table[b+d],cx),cz)
}
export function fbm(x:number,z:number,octaves=4) {
  let h=0,a=.55
  for(let i=0;i<octaves;i++) {
    h+=a*(noise(x,z)-.5)
    const q=x*1.77-z*1.03
    z=x*1.03+z*1.77+5.67;x=q+21.87
    a*=.48
  }
  return h
}
/** RGBA stores four tileable painted noise fields in a single GPU read. */
export function makeNoiseTexture(size=256) {
  const data=new Uint8Array(size*size*4)
  const f=(u:number,v:number,n:number)=>noise(u*n,v*n,n-1)
  for(let j=0;j<size;j++)for(let i=0;i<size;i++) {
    const idx=(j*size+i)*4,x=i/size,z=j/size
    const low=f(x,z,8),mid=f(x,z,16),hi=f(x,z,64)
    data[idx]=255*(.47*low+.26*mid+.16*f(x,z,32)+.075*hi+.035*f(x,z,128))
    data[idx+1]=255*(.5*f(z,x,32)+.3*f(z,x,64)+.2*f(z,x,128))
    data[idx+2]=255*smooth(.23,.83,.7*mid+.3*hi)
    data[idx+3]=255*table[((j&255)<<8)+(i&255)]
  }
  const t=new T.DataTexture(data,size,size,T.RGBAFormat)
  t.wrapS=t.wrapT=T.RepeatWrapping
  t.magFilter=T.LinearFilter
  t.minFilter=T.LinearMipmapLinearFilter
  t.generateMipmaps=true
  t.needsUpdate=true
  return t
}
