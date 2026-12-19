import { Geo, Point, Tint, mix, tint } from '../utils/Geometry'
import { lerp, TAU } from '../utils/math'

export type Surface=(u:number,t:number,extrusion?:number)=>Point
/** Narrow ribbons laid against a curved garment, measured in its UV frame. */
export function thread(g:Geo,surface:Surface,at:(t:number)=>[number,number],width:number,color:Tint,segments=24,height=.004) {
  g.grid(segments,1,(t,v)=>{
    const [x,y]=at(t),[xa,ya]=at(t-.0005),[xb,yb]=at(t+.0005)
    const d=Math.hypot(xb-xa,yb-ya)||1
    const r=width*(v-.5)*(.51+.49*Math.sin(t*Math.PI))
    return surface(x+(ya-yb)*r/d,y+(xb-xa)*r/d,height)
  },color)
}
export function curlicue(g:Geo,surface:Surface,x:number,y:number,w:number,h:number,color:Tint,flip=1){
  const curl=(t:number):[number,number]=>{
    const a=TAU*(t*1.16+.088),r=1-.87*t
    return [x+w*Math.sin(a)*r*flip,y+h*Math.cos(a)*r]
  }
  thread(g,surface,curl,.014,color,28)
  const [px,py]=curl(0)
  thread(g,surface,t=>[px+t*w*1.64*flip,py-.068*Math.sin(t*2.31)],.011,color,16)
  for(let i=0;i<3;i++){
    const cy=y-h*(.27+.39*i),u=x+(1.11+i*.189)*w*flip
    g.triangle(surface(u,cy,.003),surface(u+w*.15*flip,cy-.05,.005),surface(u-w*.07*flip,cy-.021,.005),color)
  }
}

export function petals(g:Geo,[x,y,z]:Point,r:number,color:Tint,gold:Tint,n=5) {
  for(let j=0;j<n;j++){
    const a=j*TAU/n
    g.grid(4,4,(u,t)=>{
      const d=r*t,w=(u-.5)*Math.sin(Math.PI*t)**.62*r*.943
      return [x+Math.cos(a)*d+Math.sin(a)*w,y+Math.sin(a)*d-Math.cos(a)*w,z-.18*d+.94*w*w/r]
    },(_u,t)=>mix(tint(color,.64),color,.39+.61*t))
  }
  g.orb([x,y,z-r*.156],r*.218,r*.218,r*.116,gold,8,5)
}
export function braided(g:Geo,a:Point,b:Point,depth:number,r:number,c:Tint,c2:Tint,steps=14){
  const at=(t:number,k:number):Point=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t)-depth*Math.sin(Math.PI*t)+r*.41*Math.sin(9*Math.PI*t+k),
    lerp(a[2],b[2],t)+r*.41*Math.cos(9*Math.PI*t+k)]
  for(let j=0;j<steps;j++) {
    g.beam(at(j/steps,0),at((j+1)/steps,0),r,r,j%2?c:c2,5,false)
  }
}
