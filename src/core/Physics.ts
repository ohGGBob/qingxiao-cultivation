import { Vector3 } from 'three'
import { clamp } from '../utils/math'

export type Height = (x:number,z:number)=>number
/** Local coordinates use Three's positive Y rotation. */
interface Volume {
  x:number, z:number, a:number, b:number, c:number, s:number,
  bottom:number, top:number, round:boolean, floor:boolean, camera:boolean,profile?:Height
}

const cell = (x:number,z:number) => (Math.floor(x/12)+128)*256+Math.floor(z/12)
export class Physics {
  private bins = new Map<number,Volume[]>()
  private scratch = new Vector3()
  constructor(readonly terrain:Height, readonly limit=399) {}
  add(x:number,z:number,a:number,b:number,bottom:number,top:number,angle=0,round=false,floor=true,camera=true,profile?:Height) {
    const v = {x,z,a,b,c:Math.cos(angle),s:Math.sin(angle),bottom,top,round,floor,camera,profile}
    const r = Math.hypot(a,b)+2
    for(let i=Math.floor((x-r)/12);i<=Math.floor((x+r)/12);i++) {
      for(let j=Math.floor((z-r)/12);j<=Math.floor((z+r)/12);j++) {
        const key=(i+128)*256+j
        let bin=this.bins.get(key)
        if (!bin) this.bins.set(key,bin=[])
        bin.push(v)
      }
    }
  }
  disc(x:number,z:number,r:number,base:number,top:number,floor=false,camera=true) {
    this.add(x,z,r,r,base,top,0,true,floor,camera)
  }
  private inside(v:Volume,x:number,z:number,r=0) {
    const dx=x-v.x, dz=z-v.z
    if (v.round) return dx*dx+dz*dz < (v.a+r)**2
    return Math.abs(dx*v.c-dz*v.s)<v.a+r && Math.abs(dx*v.s+dz*v.c)<v.b+r
  }
  private topAt(v:Volume,x:number,z:number) {
    if(!v.profile)return v.top
    const dx=x-v.x,dz=z-v.z
    return v.profile(dx*v.c-dz*v.s,dx*v.s+dz*v.c)
  }
  ground(x:number,z:number,ceiling=Infinity) {
    let h=this.terrain(x,z)
    const bin = this.bins.get(cell(x,z))
    if (bin) for(const v of bin) {
      if (!v.floor || v.top<=h || v.bottom>ceiling || !this.inside(v,x,z,.06))continue
      const top=this.topAt(v,x,z)
      if(top>h && top<=ceiling)h=top
    }
    return h
  }
  /** Highest obstruction under the sky, including non-walkable tree trunks. */
  skyline(x:number,z:number) {
    let h=this.terrain(x,z)
    const bin=this.bins.get(cell(x,z))
    if(bin)for(const v of bin)if(v.top>h&&this.inside(v,x,z,1.35))h=v.top
    return h
  }
  solid(x:number,y:number,z:number,r=.12,camera=false) {
    if (this.terrain(x,z)>y-r) return true
    const bin = this.bins.get(cell(x,z))
    if (bin) for(const v of bin) {
      if ((!camera || v.camera) && y+r>v.bottom && y-r<v.top && this.inside(v,x,z,r) && y-r<this.topAt(v,x,z)) return true
    }
    return false
  }
  roof(x:number,y:number,z:number,height:number,r:number) {
    let maxY=Infinity
    const bin=this.bins.get(cell(x,z))
    if (bin) for(const v of bin) {
      if (v.bottom>=y+height-.05 && this.inside(v,x,z,r)) maxY=Math.min(maxY,v.bottom-height)
    }
    return maxY
  }
  /** Sweep in short strides and slide against steep slopes and convex solids. */
  move(p:Vector3,dx:number,dz:number,r=.32,height=1.72,grounded=true) {
    const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.24))
    dx/=steps; dz/=steps
    // A terrain grade is a rise over horizontal distance, independent of
    // speed. The separate step allowance is for built stairs and planks.
    const terrainRise=Math.min(grounded?.46:.065,Math.hypot(dx,dz)*1.18+.002)
    for(let i=0;i<steps;i++) {
      const x=p.x,z=p.z
      const step=grounded ? .46 : .065
      const next=this.scratch.set(clamp(x+dx,-this.limit,this.limit),p.y,clamp(z+dz,-this.limit,this.limit))
      const max = p.y+step
      if (this.terrain(next.x,next.z)>p.y+terrainRise) {
        if (this.terrain(next.x,z)<=p.y+Math.min(terrainRise,Math.abs(dx)*1.18+.002)) next.z=z
        else if (this.terrain(x,next.z)<=p.y+Math.min(terrainRise,Math.abs(dz)*1.18+.002)) next.x=x
        else continue
      }
      const bin=this.bins.get(cell(next.x,next.z))
      if (bin) for(const v of bin) {
        if(p.y+height<=v.bottom+.005 || p.y>=v.top-.005 || (v.floor && max>=v.top)) continue
        if(v.profile) {
          if(!this.inside(v,next.x,next.z,r))continue
          if(max>=this.topAt(v,next.x,next.z))continue
          if(this.inside(v,x,z,.06)&&p.y>=this.topAt(v,x,z)-.04){
            next.x=x;next.z=z;continue
          }
        }
        const rx=next.x-v.x,rz=next.z-v.z
        if (v.round) {
          const d2=rx*rx+rz*rz
          if (d2>=(v.a+r)**2) continue
          const d=Math.sqrt(d2)
          next.x=v.x+(d?rx/d:1)*(v.a+r)
          next.z=v.z+(d?rz/d:0)*(v.a+r)
        } else {
          const lx=rx*v.c-rz*v.s,lz=rx*v.s+rz*v.c
          const ox=v.a+r-Math.abs(lx),oz=v.b+r-Math.abs(lz)
          if (ox<=0 || oz<=0) continue
          if (ox<oz) { const push=lx<0?-ox:ox; next.x+=v.c*push; next.z-=v.s*push }
          else { const push=lz<0?-oz:oz; next.x+=v.s*push; next.z+=v.c*push }
        }
      }
      // A boulder or railing can push a capsule beyond the world rectangle
      // after the initial sweep has clamped it. Keep the last legal point.
      if (Math.abs(next.x)>this.limit || Math.abs(next.z)>this.limit) {
        const u=clamp(next.x,-this.limit,this.limit),v=clamp(next.z,-this.limit,this.limit)
        if(bin?.some(shape=>p.y+height>shape.bottom+.005&&p.y<shape.top-.005
          && !(shape.floor&&max>=shape.top)&&this.inside(shape,u,v,r-.001)))continue
        next.x=u;next.z=v
      }
      if(this.terrain(next.x,next.z)>p.y+terrainRise+.001)continue
      const h=this.ground(next.x,next.z,max)
      if (h<=max+.001) {
        p.x=next.x; p.z=next.z
        if (h>p.y || (grounded && p.y-h<.57)) p.y=h
      }
    }
  }
}
