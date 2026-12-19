import * as T from 'three'
import { rng } from '../utils/math'
import { Air } from '../world/Surface'
import type { Quality } from '../core/Renderer'

const orchards=[
  [-9.4,35,112],[12.5,35,106],[-15,36,95],[18.4,34,128],[-17.5,35,138],[14,35,151],[-15,34,155],
  [34,34,94],[-35,35,93],[184,70,14],[207,71,14],[92,103,-66],[-130,148,-207]
]
export class Atmosphere {
  readonly group=new T.Group()
  private petal:T.InstancedMesh
  private fireflies:T.Points
  private mist:T.Mesh
  private breeze:T.Mesh
  private airColor={value:new T.Color(0x92ffea)}
  private cinematic={value:0}
  private focus={value:new T.Vector3()}
  constructor(private air:Air) {
    this.group.name='流岚与落英'
    this.petal=this.blossoms()
    this.fireflies=this.sparks()
    this.mist=this.stratus()
    this.breeze=this.wind()
    this.group.add(this.petal,this.fireflies,this.mist,this.breeze)
  }
  private blossoms() {
    const seed=rng(431),shape=new T.Shape()
    shape.moveTo(0,0)
    shape.bezierCurveTo(-.19,.17,-.62,.57,-.27,.99)
    shape.lineTo(-.04,.88);shape.lineTo(.12,1)
    shape.bezierCurveTo(.43,.78,.54,.31,0,0)
    const geometry=new T.ShapeGeometry(shape,5)
    const count=orchards.length*99+122
    const params=new Float32Array(count*4)
    for(let i=0;i<count;i++) {
      params.set([seed(),seed(),seed(),seed()],i*4)
    }
    geometry.setAttribute('seed',new T.InstancedBufferAttribute(params,4))
    const material=new T.ShaderMaterial({
      uniforms:{...this.air,cinematic:this.cinematic},side:T.DoubleSide,depthWrite:false,transparent:true,forceSinglePass:true,
      vertexShader:`
        uniform float time,daylight,cinematic;
        attribute vec4 seed;
        varying float fade;
        varying vec3 paint;
        void main(){
          vec3 anchor=instanceMatrix[3].xyz;
          float movie=step(98.,anchor.y)*step(500.,anchor.y);
          if(movie>.01)anchor=vec3(1.29,32.,120.6);
          float speed=.072+seed.b*.083;
          float a=fract(seed.y+time*speed);
          float curl=6.283185*(a+seed.w);
          vec3 p=position;
          float tiny=mix(.043,.089,seed.w)*mix(1.,.84,movie);
          p.y-=.51;
          p.z+=.4*p.x*p.x;
          float roll=time*(2.+seed.r*2.66)+seed.y*6.28;
          p.xy=mat2(cos(curl),sin(curl),-sin(curl),cos(curl))*p.xy;
          p.xz=mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*p.xz;
          p*=tiny;
          vec3 drift=vec3((seed.r-.5)*13.+sin(curl)*1.76+a*4.,2.-a*8.36,(seed.b-.5)*14.5+cos(curl)*2.47);
          drift=mix(drift,vec3((seed.r-.5)*7.3+sin(curl)*.82,(.27-a)*3.86,(seed.b-.53)*4.3+cos(curl)*.33),movie);
          p+=anchor+drift;
          float d=length(cameraPosition-p);
          fade=(1.-smoothstep(26.,69.,d))*smoothstep(.0,.14,a)*(1.-smoothstep(.82,1.,a))*mix(1.,cinematic,movie);
          paint=mix(vec3(.86,.24,.298),vec3(1.46,.91,.886),seed.w)*(.33+.67*daylight);
          gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
          if(fade<.01)gl_Position=vec4(2.,2.,2.,1.);
        }`,
      fragmentShader:`
        varying float fade;varying vec3 paint;
        void main(){
          gl_FragColor=vec4(paint,fade*.94);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    })
    const m=new T.InstancedMesh(geometry,material,count)
    const matrix=new T.Matrix4()
    for(let j=0;j<count;j++) {
      const [x,y,z]=orchards[Math.floor(j/99)]??[0,510,0]
      m.setMatrixAt(j,matrix.makeTranslation(x,y,z))
    }
    m.frustumCulled=false;m.renderOrder=5
    return m
  }
  private sparks() {
    const random=rng(335),geo=new T.BufferGeometry(),n=660
    const data=new Float32Array(n*3)
    for(let j=0;j<n;j++)data.set([random(),random(),random()],j*3)
    geo.setAttribute('position',new T.BufferAttribute(data,3))
    const m=new T.Points(geo,new T.ShaderMaterial({
      uniforms:{...this.air,center:this.focus,spirit:this.airColor,cinematic:this.cinematic},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      vertexShader:`
        uniform vec3 center,spirit;
        uniform float time,daylight,cinematic;
        varying vec3 col;varying float fade;
        void main(){
          vec3 r=position;
          float t=time*.58+r.x*32.;
          float fire=step(.2,r.z);
          float energy=mix(.78*(1.-fire),1.,1.-daylight);
          vec3 p=vec3((r.x-.5)*47.,r.y*4.37-.2,(r.z-.5)*48.);
          p+=vec3(sin(t+r.y*18.)*.74,sin(t*1.33)*.56,cos(t)*.58);
          p+=center;
          float glow=pow(.5+.5*sin(t*3.+r.z*12.),2.);
          col=mix(spirit,vec3(1.17,1.49,.25),fire)*(1.4+glow*1.37);
          vec4 mv=viewMatrix*vec4(p,1.);
          gl_Position=projectionMatrix*mv;
          gl_PointSize=clamp((91.+37.*glow)/max(-mv.z,.1),1.,24.);
          fade=energy*(.18+.71*glow)*(1.-smoothstep(9.,25.,length(center-p)));
        }`,
      fragmentShader:`
        varying vec3 col;varying float fade;
        void main(){
          float d=length(gl_PointCoord-.5)*2.;
          gl_FragColor=vec4(col,fade*(pow(max(0.,1.-d),3.)+.55*(1.-smoothstep(.0,.19,d))));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    }))
    m.frustumCulled=false;m.renderOrder=6
    return m
  }
  /** World-space cloud banks, facing the eye but constrained to horizontal drift. */
  private stratus(){
    const g=new T.InstancedBufferGeometry(),base=new T.PlaneGeometry(1,1)
    g.index=base.index;g.setAttribute('position',base.attributes.position);g.setAttribute('uv',base.attributes.uv)
    const anchors=[],params=[],seed=rng(7216)
    for(let j=0;j<86;j++) {
      const a=j*2.399,r=173+seed()*238
      anchors.push(Math.sin(a)*r,19+seed()**1.2*73,Math.cos(a)*r)
      params.push(67+seed()*152,7+seed()*18,seed())
    }
    g.setAttribute('anchor',new T.InstancedBufferAttribute(new Float32Array(anchors),3))
    g.setAttribute('props',new T.InstancedBufferAttribute(new Float32Array(params),3))
    g.instanceCount=86
    const material=new T.ShaderMaterial({
      uniforms:{...this.air},transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
      vertexShader:`
        uniform float time;attribute vec3 anchor,props;
        varying vec3 tex;varying float fade;
        void main(){
          vec3 p=anchor;
          p.x+=19.*sin(time*.012+props.z*23.);
          vec4 mv=viewMatrix*vec4(p,1.);
          mv.xy+=position.xy*props.xy;
          gl_Position=projectionMatrix*mv;
          tex=vec3(uv,props.z);
          fade=smoothstep(45.,115.,-mv.z)*(1.-smoothstep(320.,570.,-mv.z));
        }`,
      fragmentShader:`
        uniform sampler2D noise;uniform vec3 fog,cloud;uniform float time;
        varying vec3 tex;varying float fade;
        void main(){
          vec2 q=tex.xy*2.-1.;
          vec4 n=texture2D(noise,tex.xy*vec2(.67,.36)+vec2(tex.z+time*.0031,tex.z));
          float k=1.-smoothstep(.02,.99,length(q+vec2(0.,(n.g-.5)*.28)));
          float alpha=fade*k*smoothstep(.262,.687,n.r)*.39;
          gl_FragColor=vec4(mix(fog,cloud,.48)*1.06,alpha);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    })
    const m=new T.Mesh(g,material)
    m.frustumCulled=false;m.renderOrder=1
    return m
  }
  private wind() {
    const b=new T.PlaneGeometry(1,1,35,1)
    const g=new T.InstancedBufferGeometry()
    g.index=b.index;g.setAttribute('position',b.attributes.position);g.setAttribute('uv',b.attributes.uv)
    const r=rng(2315),v=[]
    for(let j=0;j<28;j++)v.push(r(),r(),r())
    g.setAttribute('phase',new T.InstancedBufferAttribute(new Float32Array(v),3));g.instanceCount=28
    const mat=new T.ShaderMaterial({
      uniforms:{...this.air,center:this.focus},transparent:true,side:T.DoubleSide,forceSinglePass:true,depthWrite:false,
      vertexShader:`
        uniform vec3 center;uniform float time;
        attribute vec3 phase;varying float fade;
        void main(){
          float s=fract((time*.059+phase.y));
          float q=s*9.+uv.x*2.6;
          vec3 p=center+vec3((s-.5)*99.+uv.x*11.,phase.z*4.8+sin(q)*.36,(phase.x-.5)*80.+cos(q)*1.68);
          p.y+=(uv.y-.5)*.043;
          fade=sin(uv.x*3.14)*sin(s*3.14)*.18;
          gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
        }`,
      fragmentShader:`
        uniform vec3 cloud;varying float fade;
        void main(){
          gl_FragColor=vec4(cloud,fade);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    })
    const m=new T.Mesh(g,mat);m.frustumCulled=false;m.renderOrder=3;return m
  }
  update(dt:number,p:T.Vector3,quality:Quality,movie:boolean) {
    if(this.focus.value.distanceToSquared(p)>35*35)this.focus.value.copy(p)
    else this.focus.value.lerp(p,1-Math.exp(-dt*3.41))
    this.cinematic.value=movie?1:0
    this.mist.visible=quality!=='low'
    this.breeze.visible=quality==='high'
    this.fireflies.visible=quality!=='low'||this.air.daylight.value<.53
    this.petal.visible=movie||Math.hypot(p.x,p.z-121)<125||Math.hypot(p.x-196,p.z-2)<74||p.y>80
  }
}
