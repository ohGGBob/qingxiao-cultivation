import * as T from 'three'
import { TAU, lerp } from './math'

export type Point = [number,number,number]
export type Tint = number|T.Color
const v = (a:Point)=>new T.Vector3(...a)
const buffer = new T.Color()
export function tint(c:Tint,s=1) { return new T.Color(c).multiplyScalar(s) }
export const mix = (a:Tint,b:Tint,t:number) => new T.Color(a).lerp(new T.Color(b),t)

/** Indexed procedural mesh. Smooth surfaces share ring vertices. Creases get their own normals. */
export class Geo {
  positions:number[]=[]
  colors:number[]=[]
  uv:number[]=[]
  indices:number[]=[]
  get n() { return this.positions.length/3 }
  point([x,y,z]:Point,color:Tint,u=0,w=0) {
    const i=this.n
    const c=typeof color==='number'?buffer.setHex(color):color
    this.positions.push(x,y,z)
    this.colors.push(c.r,c.g,c.b)
    this.uv.push(u,w)
    return i
  }
  triangle(a:Point,b:Point,c:Point,color:Tint) {
    this.indices.push(this.point(a,color,0,0),this.point(b,color,1,0),this.point(c,color,.5,1))
    return this
  }
  quad(a:Point,b:Point,c:Point,d:Point,color:Tint,other:Tint=color) {
    const i=this.n
    this.point(a,color,0,0); this.point(b,color,1,0); this.point(c,other,1,1); this.point(d,other,0,1)
    this.indices.push(i,i+1,i+2,i,i+2,i+3)
    return this
  }
  grid(nx:number,ny:number,fn:(u:number,v:number,i:number,j:number)=>Point,color:Tint|((u:number,v:number,i:number,j:number)=>Tint),flip=false) {
    const base=this.n
    for(let j=0;j<=ny;j++) for(let i=0;i<=nx;i++) {
      const u=i/nx,w=j/ny
      this.point(fn(u,w,i,j),typeof color==='function'?color(u,w,i,j):color,u,w)
      if(i<nx && j<ny) {
        const a=base+j*(nx+1)+i,b=a+1,c=b+nx+1,d=c-1
        if(flip) this.indices.push(a,d,b,b,d,c)
        else this.indices.push(a,b,d,b,c,d)
      }
    }
    return this
  }
  /** Rows are [height, width radius, depth radius, x offset, z offset]. */
  rings(rows: [number,number,number?,number?,number?][], color:Tint|((u:number,v:number,i:number,j:number)=>Tint),sides=12,phase=0) {
    const n=this.n
    this.grid(sides,rows.length-1,(u,_w,_i,j)=>{
      const [y,rx,rz=rx,x=0,z=0]=rows[j]
      const a=phase+u*TAU
      return [x+rx*Math.sin(a),y,z+rz*Math.cos(a)]
    },color)
    this.weld(n,sides,rows.length)
    return this
  }
  weld(start:number,sides:number,rows:number) {
    // Map the angular seam to a shared normal without altering the UVs of other surfaces.
    const from=this.indices.length-(rows-1)*sides*6
    for(let i=from;i<this.indices.length;i++) {
      if((this.indices[i]-start)%(sides+1)===sides) this.indices[i]-=sides
    }
  }
  orb([x,y,z]:Point,rx:number,ry:number,rz:number,color:Tint,sides=10,steps=6) {
    const rows:[number,number,number,number,number][]=[]
    for(let j=0;j<=steps;j++){
      const a=(j/steps-.5)*Math.PI
      rows.push([y+ry*Math.sin(a),Math.cos(a)*rx,Math.cos(a)*rz,x,z])
    }
    return this.rings(rows,color,sides)
  }
  /** Tapered beam with an arbitrarily oriented cross section. */
  beam(a:Point,b:Point,r1:number,r2:number,color:Tint,sides=8,cap=true,endColor:Tint=color) {
    const av=v(a),bv=v(b),axis=bv.clone().sub(av).normalize()
    if(axis.lengthSq()<.1) return this
    const side=new T.Vector3().crossVectors(Math.abs(axis.y)>.975?new T.Vector3(0,0,1):new T.Vector3(0,1,0),axis).normalize()
    const front=new T.Vector3().crossVectors(axis,side)
    const base=this.n
    for(let j=0;j<2;j++) for(let i=0;i<sides;i++) {
      const ang=TAU*i/sides,rad=j?r2:r1
      const pt=(j?bv:av).clone().addScaledVector(side,Math.cos(ang)*rad).addScaledVector(front,Math.sin(ang)*rad)
      this.point(pt.toArray(),j?endColor:color,i/sides,j)
    }
    for(let i=0;i<sides;i++) {
      const l=base+i,r=base+(i+1)%sides
      this.indices.push(l,r,l+sides,r,r+sides,l+sides)
      if(cap && i>0 && i<sides-1) this.indices.push(base,r,l,base+sides,l+sides,r+sides)
    }
    return this
  }
  /** Chamfered masonry, lintels and dressed wood. */
  block([x,y,z]:Point,w:number,h:number,d:number,color:Tint,bevel=0) {
    const a=w/2,b=h/2,c=d/2,k=Math.min(a*.8,b*.8,c*.8,bevel)
    const loop=(yy:number,shrink:number):Point[]=>[
      [x-a+shrink,yy,z+c-shrink],[x+a-shrink,yy,z+c-shrink],
      [x+a-shrink,yy,z-c+shrink],[x-a+shrink,yy,z-c+shrink]]
    const bot=loop(y-b,k),mid1=loop(y-b+k,0),mid2=loop(y+b-k,0),top=loop(y+b,k)
    this.quad(top[0],top[1],top[2],top[3],color)
    this.quad(bot[3],bot[2],bot[1],bot[0],color)
    for(let i=0;i<4;i++) {
      const j=(i+1)%4
      this.quad(mid1[i],mid1[j],mid2[j],mid2[i],color)
      if (k) {
        this.quad(bot[i],bot[j],mid1[j],mid1[i],color)
        this.quad(mid2[i],mid2[j],top[j],top[i],color)
      }
    }
    return this
  }
  append(g:Geo,x=0,y=0,z=0,angle=0,scale=1,brightness=1) {
    const start=this.n,c=Math.cos(angle),s=Math.sin(angle)
    for(let i=0;i<g.positions.length;i+=3) {
      const px=g.positions[i],py=g.positions[i+1],pz=g.positions[i+2]
      this.positions.push(x+(c*px+s*pz)*scale,y+py*scale,z+(-s*px+c*pz)*scale)
      this.colors.push(g.colors[i]*brightness,g.colors[i+1]*brightness,g.colors[i+2]*brightness)
    }
    for(const uv of g.uv) this.uv.push(uv)
    for(const i of g.indices) this.indices.push(start+i)
    return this
  }
  build(flat=false) {
    let g = new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.positions,3))
    g.setAttribute('color',new T.Float32BufferAttribute(this.colors,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
    g.setIndex(this.indices)
    if (flat) g=g.toNonIndexed()
    g.computeVertexNormals()
    g.computeBoundingSphere()
    return g
  }
  mesh(material:T.Material=paint(),cast=true,receive=true) {
    const mesh=new T.Mesh(this.build(),material)
    mesh.castShadow=cast;mesh.receiveShadow=receive
    return mesh
  }
}

export function paint(options:T.MeshStandardMaterialParameters={}) {
  return new T.MeshStandardMaterial({vertexColors:true,roughness:.78,metalness:.02,...options})
}
export const pLerp = (a:Point,b:Point,t:number):Point=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)]
