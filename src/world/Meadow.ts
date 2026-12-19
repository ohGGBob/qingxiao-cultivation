import * as T from 'three'
import { Geo, Point, tint } from '../utils/Geometry'
import { clamp, rng, TAU } from '../utils/math'
import { HeightField } from './HeightField'
import { Quality } from '../core/Renderer'
import { Air, atmospheric } from './Surface'
import { noise } from './Noise'
import { WATER_Y } from '../data/places'
import { nearVista } from '../data/vistas'

const patchSize=10, rings=4, columns=rings*2+1, capacity=330
interface Plot {
  i:number
  j:number
  grass:T.InstancedMesh
  flowers:T.InstancedMesh
}

function tuft() {
  const g=new Geo(),random=rng(757)
  const shade=0x6a9348,mid=0x97c676,tip=0xd4e79d
  for(let i=0;i<7;i++) {
    const a=i*2.41,r=Math.sqrt(random())*.217,c=Math.cos(a),s=Math.sin(a)
    const x=c*r,z=s*r
    const h=.14+random()*.23,w=.012+random()*.016,lean=.064+random()*.176
    const k=g.n
    g.point([x+w*s,-.065,z-w*c],shade,0,0)
    g.point([x-w*s,-.065,z+w*c],shade,1,0)
    g.point([x+w*.67*s+c*lean*.36,h*.62,z-w*.67*c+s*lean*.36],mid,0,.62)
    g.point([x-w*.67*s+c*lean*.36,h*.62,z+w*.67*c+s*lean*.36],mid,1,.62)
    g.point([x+lean*c,h,z+lean*s],tip,.5,1)
    g.indices.push(k,k+1,k+2,k+1,k+3,k+2,k+2,k+3,k+4)
  }
  return g.build()
}
function bloom() {
  const g=new Geo(),rand=rng(225)
  for(let j=0;j<3;j++) {
    const x=rand()*.47-.24,z=rand()*.47-.24,h=.29+rand()*.26
    const top:Point=[x+.045,h,z-.02]
    g.beam([x,-.02,z],top,.009,.005,0x84b746,3,false)
    const seed=g.n
    for(let i=0;i<5;i++){
      const a=i*TAU/5+rand()*.1,c=Math.cos(a),s=Math.sin(a)
      const tx=top[0],tz=top[2]
      const y=h+.035+rand()*.015
      g.quad(top,[tx+.04*c-.028*s,y-.013,tz+.04*s+.028*c],[tx+.067*c,y,tz+.067*s],[tx+.038*c+.028*s,y-.012,tz+.038*s-.028*c],0xec9766,0xfffeec)
    }
    g.triangle([top[0]-.023,h+.018,top[2]],[top[0]+.022,h+.017,top[2]+.018],[top[0]+.006,h+.02,top[2]-.022],tint(0xffdb55,1.6))
    for(let i=seed;i<g.n;i++) g.uv[i*2+1]=1
  }
  return g.build()
}
function growing(air:Air) {
  return atmospheric(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),'meadow',s=>{
    s.uniforms.uTime=air.time
    s.uniforms.focus=air.focus
    s.vertexShader='uniform float uTime;uniform vec3 focus;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 org=instanceMatrix[3].xyz;
      float h=uv.y;
      float phase=sin(org.x*.75+org.z*.43+uTime*1.8);
      float wave=.048*phase+.034*sin(org.x*1.96+org.z*1.37+uTime*3.76);
      float shrink=1.0-smoothstep(23.,39.,length(org-focus));
      transformed.y*=shrink;
      transformed.y-=.16*(1.-shrink);
      transformed.xz+=vec2(wave+.029,wave*.57)*h*h;
      vec2 away=org.xz-focus.xz;
      transformed.xz+=away*h*.35*(1.-smoothstep(.21,.97,length(away)));
    `)
    s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',`
      #include <normal_fragment_begin>
      normal=normalize(mix(normal,mat3(viewMatrix)*vec3(0.,1.,0.),.91));
    `)
  })
}

function paved(x:number,z:number) {
  if(nearVista(x,z,-9.7))return true
  const a=Math.abs(x)
  if(Math.abs(x+182)<10.3 && Math.abs(z-30)<4.3 || Math.abs(x-148)<4.71 && Math.abs(z+183)<11.4)return true
  return (a<4.45 && z>85 && z<145) ||
    (a<17 && z>118 && z<137) || (a<15 && z>=139 && z<165) ||
    (a<34 && z>120 && z<125) || (a>22 && a<38 && ((z>102 && z<117)||(z>128 && z<146))) ||
    (a>39 && a<64 && z>117 && z<125) ||
    Math.hypot(x-87,z+187)<22 || (Math.abs(x-87)<6 && z<-147 && z>-170) ||
    Math.hypot(x-196,z-2)<9 || (Math.abs(x+132)<2 && Math.abs(z+5)<16)
}

/** Fixed-size ring of deterministic plots. Crossing a cell rebuilds only the incoming strip. */
export class Meadow {
  readonly group=new T.Group()
  private plots:Plot[]=[]
  private lastI=Infinity
  private lastJ=Infinity
  private lastQuality:Quality='high'
  private dummy=new T.Object3D()
  private color=new T.Color()
  constructor(private field:HeightField,air:Air) {
    const blades=tuft(),flowers=bloom(),material=growing(air)
    const mesh=(geo:T.BufferGeometry,n:number)=>{
      const m=new T.InstancedMesh(geo,material,n)
      m.instanceMatrix.setUsage(T.DynamicDrawUsage)
      m.receiveShadow=true
      m.matrixAutoUpdate=false
      m.count=0
      this.group.add(m)
      return m
    }
    for(let i=0;i<columns*columns;i++) this.plots.push({i:Infinity,j:Infinity,grass:mesh(blades,capacity),flowers:mesh(flowers,24)})
    this.group.name='细草与山花'
  }
  private plant(plot:Plot,i:number,j:number,quality:Quality) {
    const random=rng(i*37331+j*4567+3)
    const f=this.field,o=this.dummy
    const g=plot.grass,b=plot.flowers
    plot.i=i;plot.j=j
    g.count=0;b.count=0
    const n=quality==='high'?capacity:quality==='medium'?223:128
    for(let k=0;k<n;k++){
      const x=(i+random())*patchSize,z=(j+random())*patchSize
      if(paved(x,z) || f.path(x,z)>.72) continue
      const y=f.height(x,z)
      if(y<WATER_Y-.04 || f.slope(x,z)>.85) continue
      const val=noise(x*.15,z*.15),light=noise(x*.047,z*.047)
      const density=clamp(.23+val*1.05+light*.24,.32,1)
      if(random()>density) continue
      const s=(.53+random()*.8)*(.58+val*.59+light*.32)*(1-f.path(x,z)*.52)
      o.position.set(x,y-.014,z)
      o.scale.set(s,s,s);o.rotation.y=random()*TAU
      o.updateMatrix()
      g.setMatrixAt(g.count,o.matrix)
      this.color.setRGB(.54+light*.51,.72+val*.25,.59+light*.5).multiplyScalar(.8+random()*.29)
      g.setColorAt(g.count++,this.color)
      const petals=noise(x*.24+10,z*.24+40)
      if(b.count<24 && petals>.64 && random()<.27) {
        b.setMatrixAt(b.count,o.matrix)
        const tint=light<.39?0xa1acff:light<.61?0xfffbe8:val<.49?0xf497b0:0xffc44a
        b.setColorAt(b.count++,this.color.setHex(tint).multiplyScalar(1.55))
      }
    }
    for(const m of [g,b]){
      m.instanceMatrix.needsUpdate=true
      if(m.instanceColor)m.instanceColor.needsUpdate=true
      m.computeBoundingSphere()
      if(m.boundingSphere)m.boundingSphere.radius+=.5
    }
  }
  update(p:T.Vector3,quality:Quality) {
    this.group.visible=p.y-this.field.height(p.x,p.z)<42
    if(!this.group.visible)return
    const x=Math.floor(p.x/patchSize),z=Math.floor(p.z/patchSize)
    if(x===this.lastI && z===this.lastJ && this.lastQuality===quality)return
    this.lastI=x;this.lastJ=z
    const radius=quality==='low'?2.94:quality==='medium'?3.67:4.47
    for(let dz=-rings;dz<=rings;dz++)for(let dx=-rings;dx<=rings;dx++){
      const i=x+dx,j=z+dz,k=(i%columns+columns)%columns+((j%columns+columns)%columns)*columns
      const plot=this.plots[k],enabled=dx*dx+dz*dz<radius*radius
      if(enabled && (plot.i!==i || plot.j!==j || this.lastQuality!==quality)) this.plant(plot,i,j,quality)
      plot.grass.visible=enabled&&plot.grass.count>0
      plot.flowers.visible=enabled&&plot.flowers.count>0
    }
    this.lastQuality=quality
  }
}
