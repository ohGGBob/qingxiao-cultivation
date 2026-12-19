import * as T from 'three'
import { TAU, rng } from '../utils/math'

interface Particle {
  t:number
  life:number
  x:number
  y:number
  z:number
  dx:number
  dy:number
  dz:number
  size:number
  gravity:number
  color:T.Color
}
/** Preallocated, additive motes with velocity and gravity in world units. */
export class ParticleSystem {
  readonly mesh:T.Points<T.BufferGeometry,T.ShaderMaterial>
  private data:Particle[]=[]
  private cursor=0
  private rng=rng(627819)
  constructor(private capacity=1440) {
    const g=new T.BufferGeometry()
    for(const [key,n] of [['position',3],['color',3],['glow',2]] as const) {
      g.setAttribute(key,new T.BufferAttribute(new Float32Array(n*capacity),n).setUsage(T.DynamicDrawUsage))
    }
    for(let j=0;j<capacity;j++)this.data.push({t:0,life:0,x:0,y:0,z:0,dx:0,dy:0,dz:0,gravity:0,size:0,color:new T.Color()})
    this.mesh=new T.Points(g,new T.ShaderMaterial({
      transparent:true,blending:T.AdditiveBlending,depthWrite:false,
      vertexShader:`
        attribute vec3 color;
        attribute vec2 glow;
        varying vec4 tint;
        void main() {
          vec4 mv=viewMatrix*vec4(position,1.);
          tint=vec4(color,glow.y);
          gl_Position=projectionMatrix*mv;
          gl_PointSize=clamp(glow.x*840./max(1.,-mv.z),1.,91.);
        }`,
      fragmentShader:`
        varying vec4 tint;
        void main(){
          vec2 p=2.*abs(gl_PointCoord-.5);
          float d=length(p);
          float spark=pow(max(0.,1.-p.x),9.)*(1.-p.y)+pow(max(0.,1.-p.y),9.)*(1.-p.x);
          float strength=pow(max(0.,1.-d),2.)+.5*spark;
          gl_FragColor=vec4(tint.rgb,strength*tint.a);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    }))
    this.mesh.frustumCulled=false
    this.mesh.renderOrder=10
    this.mesh.visible=false
  }
  add(p:T.Vector3,hex:number,size:number,life:number,dx:number,dy:number,dz:number,gravity=4,brightness=2.26) {
    const particle=this.data[this.cursor++%this.capacity]
    particle.t=0;particle.life=life
    particle.x=p.x;particle.y=p.y;particle.z=p.z
    particle.dx=dx;particle.dy=dy;particle.dz=dz
    particle.color.setHex(hex).multiplyScalar(brightness)
    particle.size=size;particle.gravity=gravity
  }
  burst(p:T.Vector3,hex:number,count=22,speed=4.6,size=.11,life=.49,lift=.28) {
    const random=this.rng
    for(let j=0;j<count;j++) {
      const a=random()*TAU,r=speed*(.23+random()*.77)
      this.add(p,random()<.115?0xffefc1:hex,size*(.57+random()),life*(.62+.53*random()),
        Math.cos(a)*r,(lift+random()-.34)*r,Math.sin(a)*r,6.8+random()*5.3)
    }
  }
  clear(){for(const p of this.data)p.life=0}
  update(dt:number) {
    const g=this.mesh.geometry
    const pos=g.getAttribute('position'),col=g.getAttribute('color'),glow=g.getAttribute('glow')
    let k=0
    for(const p of this.data) {
      if(p.life<=0)continue
      p.t+=dt
      if(p.t>p.life){p.life=0;continue}
      p.dy-=p.gravity*dt;p.x+=p.dx*dt;p.y+=p.dy*dt;p.z+=p.dz*dt
      const q=p.t/p.life
      pos.setXYZ(k,p.x,p.y,p.z)
      col.setXYZ(k,p.color.r,p.color.g,p.color.b)
      glow.setXY(k,p.size*(1-.62*q),1-q*q)
      k++
    }
    this.mesh.visible=!!k
    if(k>0){
      g.setDrawRange(0,k)
      pos.needsUpdate=col.needsUpdate=glow.needsUpdate=true
    }
  }
}
