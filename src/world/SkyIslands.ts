import * as T from 'three'
import { Physics } from '../core/Physics'
import { island, upperIsland } from '../data/places'
import { Geo, mix, Point, tint } from '../utils/Geometry'
import { rng, TAU } from '../utils/math'
import { balustrade, compass, stoneLight } from './Courtyard'
import { bronze, granite, marble, slate } from './Architecture'
import { Boulders } from './Boulders'
import { Halls } from './Halls'
import { Vegetation } from './Vegetation'
import { Air } from './Surface'
import { noise } from './Noise'

type Island={x:number,y:number,z:number,r:number}
export class SkyIslands {
  readonly group=new T.Group()
  private streams:T.Mesh[]=[]
  constructor(private physics:Physics,private halls:Halls,private rocks:Boulders,private trees:Vegetation,private material:T.Material,private air:Air) {
    this.group.name='浮山云阙'
    this.create(island,1)
    this.create(upperIsland,2)
    for(const [x,y,z,r] of [[45,68,-54,4.1],[56,82,-76,3.6],[70,87,-99,2.93],[110,121,-79,5.4],[116,105,-39,3.78],
      [-100,119,-212,5],[-162,133,-197,4.61],[-123,94,-189,3.4],[-151,84,-153,2.3],[332,153,232,10.7],[309,139,217,5.5],
      [-337,162,176,15.7],[-310,145,165,4.7],[-369,179,153,7.9]]) {
      this.form({x,y,z,r},Math.floor(x*z))
      if(r>3.9)trees.place(trees.pine,x+.76,z-.91,Math.min(.88,r*.141),x,y)
      if(r>10)halls.pavilion('星槎阁',x-3,y,z+2,7.4,3)
    }
  }
  private form({x,y,z,r}:Island,seed:number) {
    const rand=rng(seed)
    const g=new Geo(),n=r>9?45:18
    const profile=[[.033,-1.85],[.22,-1.16],[.38,-.89],[.64,-.56],[.81,-.31],[.99,-.16],[1,-.04],[.943,0]]
    const width=Array.from({length:n},()=>.981+rand()*.084)
    for(let j=0;j<profile.length-1;j++) {
      const at=(i:number,k:number):Point=>{
        const a=i*TAU/n
        const [rad,h]=profile[k]
        const bias=noise(Math.sin(a)*3.8+seed,Math.cos(a)*3.8+k*.26)
        const w=rad*r*width[i%n]*(1+(bias-.5)*.17*Math.min(1,7-k))
        return [w*Math.sin(a)+h*r*.11,h*r*(.71+bias*.49),w*Math.cos(a)+h*r*.06]
      }
      for(let i=0;i<n;i++) {
        const c=mix(0x385065,0x859598,j/8)
        g.quad(at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1),tint(c,.82+rand()*.28),j===6?0x779247:tint(c,1.12))
        if(j===6)g.triangle(at(i,7),at(i+1,7),[0,0,0],mix(0x6ca351,0x97b658,rand()*.46))
      }
    }
    for(let i=0;i<18;i++) {
      const a=i*TAU/18,d=(.51+rand()*.34)*r
      const x=Math.sin(a)*d,z=Math.cos(a)*d,len=(.34+rand()*.39)*r
      const base:Point=[x,-r*.124,z],tip:Point=[x-r*.04,-r*.17-len,z+r*.08]
      g.beam(base,tip,.194*r,.016*r,mix(0x5c6f78,0x93a097,rand()*.74),6,true,0x3f5165)
    }
    const m=g.mesh(this.rocks.stone)
    m.position.set(x,y,z)
    this.group.add(m)
    this.physics.disc(x,z,r*.934,y-r*.22,y,true)
    this.physics.disc(x,z,r*.71,y-r*.54,y-r*.215,true)
    this.physics.disc(x-r*.08,z-r*.045,r*.43,y-r*.94,y-r*.52,true)
    this.physics.disc(x-r*.16,z-r*.09,r*.187,y-r*1.42,y-r*.9,true)
  }
  private create(site:Island,seed:number) {
    const {x,y,z,r}=site,rand=rng(978*seed)
    this.form(site,seed)
    const g=new Geo()
    this.halls.pavilion(seed===1?'云上仙阙':'望月台',x,y,z-3.6,seed===1?8.6:6.5,seed===1?4:2)
    for(let i=0;i<8;i++){
      const dz=1.31+i*1.15
      if(dz>r*.86)break
      g.block([0,.02,dz],3.37,.115,1.123,i%2?granite:marble,.03)
    }
    compass(g,0,.115,r*.44,1.47,bronze,slate)
    for (const s of [-1,1]) {
      this.trees.place(s===1?this.trees.cherry:this.trees.pine,x+s*r*.61,z+1.8,.93,s,y)
      this.trees.place(this.trees.pine,x+s*r*.47,z-r*.58,.67,r,y)
      for(let i=0;i<8;i++)this.trees.place(this.trees.bush,x+s*(r*.49+rand()*2.9),z+rand()*6,.75,i,y)
      for(let i=0;i<4;i++){
        const a=(.35+i*.31)*s,b=a+s*.31
        const p=(t:number):Point=>[Math.sin(t)*r*.821,.012,Math.cos(t)*r*.821]
        balustrade(g,p(a),p(b),2)
        const pa=p(a),pb=p(b)
        this.physics.add(x+(pa[0]+pb[0])*.5,z+(pa[2]+pb[2])*.5,r*.127,.097,y,y+.89,(a+b)*.5,false,false)
      }
      stoneLight(g,s*2.55,.01,r*.55,.81)
      this.physics.disc(x+s*2.55,z+r*.55,.24,y,y+1.72)
    }
    const detail=g.mesh(this.material)
    detail.position.set(x,y,z);this.group.add(detail)
    if(seed===1) this.cascade(site)
  }
  private cascade({x,y,z,r}:Island) {
    const ribbon=new Geo()
    ribbon.grid(8,27,(u,v)=>{
      const q=v*v
      return [x+(u-.5)*(2.78+q*3.71)+q*Math.sin(v*8)*1.33,y-.02-q*57,z+r*.89+v*9.3]
    },0x86d6cd)
    const material=new T.ShaderMaterial({
      uniforms:{...this.air},transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
      vertexShader:`varying vec2 vUv;varying float d;
        void main(){vUv=uv;d=length(position-cameraPosition);gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
      fragmentShader:`
      varying vec2 vUv;varying float d;
      uniform vec3 cloud,fog;
      uniform float time,haze;
      uniform sampler2D noise;
      void main(){
        vec4 f=texture2D(noise,vec2(vUv.x*.64,vUv.y*.7-time*.21));
        float a=smoothstep(.02,.19,min(vUv.x,1.-vUv.x))*(1.-smoothstep(.3,1.,vUv.y));
        a*=smoothstep(.11,.52,f.r)*.84;
        vec3 col=mix(cloud*vec3(.76,1.14,1.27),fog,smoothstep(.3,1.1,d*haze));
        gl_FragColor=vec4(col,a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
    })
    const m=new T.Mesh(ribbon.build(),material)
    this.group.add(m);this.streams.push(m)
  }
}
