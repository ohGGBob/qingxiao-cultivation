import * as T from 'three'
import { WATER_Y, fall } from '../data/places'
import { Renderer } from '../core/Renderer'
import { Geo } from '../utils/Geometry'
import { clamp, rng, TAU } from '../utils/math'
import { HeightField } from './HeightField'
import { Air } from './Surface'

/** A small planar mirror and a refracted lookup into the real riverbed. */
export class Water {
  readonly group=new T.Group()
  private surface:T.Mesh<T.BufferGeometry,T.ShaderMaterial>
  private reflection=new T.WebGLRenderTarget(512,288,{depthBuffer:true})
  private mirrorCamera=new T.PerspectiveCamera()
  private plane=new T.Plane()
  private clip=new T.Vector4()
  private farPoint=new T.Vector4()
  private mirrorProjection=new T.Matrix4()
  private dir=new T.Vector3()
  private bounds=new T.Box3(new T.Vector3(-211,WATER_Y-1,-109),new T.Vector3(114,WATER_Y+1,38))
  private matrix=new T.Matrix4()
  private frustum=new T.Frustum()
  private bed:T.DataTexture
  private age=100
  private normal=new T.Vector3(0,1,0)
  private lastCamera=new T.Vector3(1e4,0,0)
  private lastRotation=new T.Quaternion()
  constructor(field:HeightField,air:Air) {
    this.group.name='照心湖与流云瀑'
    const data=new Uint8Array(768*384)
    for(let i=0;i<768;i++)for(let j=0;j<384;j++){
      const x=(i+.5)*.5-232,z=(j+.5)*.5-128
      data[j*768+i]=Math.round(255*clamp((field.height(x,z)+6)/14))
    }
    this.bed=new T.DataTexture(data,768,384,T.RedFormat)
    this.bed.minFilter=this.bed.magFilter=T.LinearFilter
    this.bed.needsUpdate=true
    const surface=new Geo()
    const w=4
    for(let z=-112;z<44;z+=w) for(let x=-216;x<120;x+=w) {
      if (Math.min(field.height(x,z),field.height(x+w,z),field.height(x,z+w),field.height(x+w,z+w),field.height(x+w/2,z+w/2))>WATER_Y+1.35) continue
      surface.quad([x,WATER_Y,z],[x,WATER_Y,z+w],[x+w,WATER_Y,z+w],[x+w,WATER_Y,z],0xffffff)
    }
    const material=new T.ShaderMaterial({
      uniforms:{...air,mirror:{value:this.reflection.texture},bed:{value:this.bed},mirrorProjection:{value:this.mirrorProjection},reflectivity:{value:0}},
      transparent:true,side:T.DoubleSide,forceSinglePass:true,depthWrite:true,
      vertexShader:waterVertex,fragmentShader:waterFragment
    })
    this.surface=new T.Mesh(surface.build(),material)
    this.surface.renderOrder=-4
    this.group.add(this.surface)
    this.addFalls(air)
  }
  private addFalls(air:Air) {
    const {x,z,top}=fall
    const g=new Geo(),random=rng(73)
    for(let j=0;j<10;j++){
      const side=j===0?0:(j-5)*1.34+random()*.64
      const spread=j===0?10.8:1.05+random()*1.38
      const k=random()*2,base=x-6.9+(j===0?0:.7+k*.65)
      g.grid(18,32,(u,v)=>{
        const q=Math.max(0,v-.14)/.86
        const slope=q*q
        const cross=side+(u-.5)*spread*(1.+slope*.25)
        return [base+q*(11.4+.45*k)+Math.min(0,v-.14)*86+Math.sin(q*8+k+cross)*.29,top-.67-(top-WATER_Y+1)*slope+Math.sin(cross*2+k)*.16,
          z+cross+Math.cos(v*5+k)*.28+q*Math.sin(cross*1.35)*.4]
      },0xd8faff)
    }
    const mat=new T.ShaderMaterial({
      uniforms:{...air},transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true,
      vertexShader:`varying vec2 tex;
      varying vec3 p;
      void main(){tex=uv;p=position;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader:/* glsl */`
        varying vec2 tex;
        varying vec3 p;
        uniform sampler2D noise;
        uniform vec3 fog;
        uniform float time,daylight,haze;
        void main() {
          vec2 ribbon=vec2(p.z*.122+p.x*.004,tex.y*1.9-time*.74);
          vec4 streak=texture2D(noise,ribbon*vec2(1.,.27));
          float pearl=texture2D(noise,ribbon*.55+vec2(.1,time*.11)).g;
          vec3 col=mix(vec3(.057,.35,.45),vec3(.99,1.27,1.22),smoothstep(.41,.88,streak.r+pearl*.25));
          col*=mix(vec3(.23,.32,.58),vec3(1.),daylight);
          float opacity=smoothstep(.15,.57,streak.g+.31*pearl);
          opacity*=smoothstep(.0,.15,min(tex.x,1.-tex.x))*(.51+streak.r*.34);
          opacity*=1.-smoothstep(.927,1.,tex.y);
          col=mix(col,fog,1.-exp(-pow(length(p-cameraPosition)*haze,2.)));
          gl_FragColor=vec4(col,opacity);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    })
    const veil=new T.Mesh(g.build(),mat)
    veil.renderOrder=2
    this.group.add(veil)
    const spray=new T.BufferGeometry()
    const pos:number[]=[],phase:number[]=[]
    for(let i=0;i<380;i++) {
      const a=random()*TAU,r=random()
      pos.push(x+5+Math.sin(a)*r*2,WATER_Y,z+Math.cos(a)*r*6)
      phase.push(random(),random(),random())
    }
    spray.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    spray.setAttribute('phase',new T.Float32BufferAttribute(phase,3))
    const mist=new T.Points(spray,new T.ShaderMaterial({
      uniforms:{...air},transparent:true,depthWrite:false,
      vertexShader:`attribute vec3 phase; uniform float time;
      varying float alpha;
      void main(){
        float t=fract(time*(.42+phase.y*.53)+phase.x);
        vec3 p=position+vec3(t*phase.z*5.,4.2*phase.y*sin(t*2.9),3.*t*(phase.z-.5));
        vec4 mv=viewMatrix*vec4(p,1.);
        alpha=sin(t*3.14159)*.28;
        gl_PointSize=clamp((260.+phase.z*520.)/(-mv.z),1.,128.);
        gl_Position=projectionMatrix*mv;
      }`,
      fragmentShader:`varying float alpha;uniform float daylight;
        void main(){
          gl_FragColor=vec4(vec3(.83,1.,1.1)*(.22+daylight*.78),alpha*(1.-smoothstep(.0,.5,length(gl_PointCoord-.5))));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    }))
    mist.renderOrder=3
    this.group.add(mist)
  }
  /** Oblique near plane clips everything below the lake. Reuse on alternate frames. */
  update(r:Renderer,dt:number) {
    const {camera,gl,scene}=r
    const p=camera.position,m=this.mirrorCamera
    const uniform=this.surface.material.uniforms.reflectivity
    this.age+=dt
    const d=this.bounds.distanceToPoint(p)
    if(r.quality==='low'||d>100||p.y<WATER_Y+.12) {
      uniform.value=0
      return
    }
    this.frustum.setFromProjectionMatrix(this.matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    if(!this.frustum.intersectsBox(this.bounds)) { uniform.value=0;return }
    uniform.value=clamp((100-d)/44)
    if(this.age<(r.quality==='high'?1/28:1/16) && this.lastCamera.distanceToSquared(p)<.29 && this.lastRotation.angleTo(camera.quaternion)<.06) return
    this.lastCamera.copy(p);this.lastRotation.copy(camera.quaternion)
    this.age=0
    m.position.set(p.x,WATER_Y*2-p.y,p.z)
    m.up.set(0,1,0).applyQuaternion(camera.quaternion).reflect(this.normal)
    camera.getWorldDirection(this.dir).reflect(this.normal).add(m.position)
    m.lookAt(this.dir)
    m.near=camera.near;m.far=camera.far
    m.updateMatrixWorld()
    m.projectionMatrix.copy(camera.projectionMatrix)
    this.mirrorProjection.multiplyMatrices(m.projectionMatrix,m.matrixWorldInverse)
    this.plane.set(this.normal,-WATER_Y+.04).applyMatrix4(m.matrixWorldInverse)
    this.clip.set(this.plane.normal.x,this.plane.normal.y,this.plane.normal.z,this.plane.constant)
    const e=m.projectionMatrix.elements
    this.farPoint.set((Math.sign(this.clip.x)+e[8])/e[0],(Math.sign(this.clip.y)+e[9])/e[5],-1,(1+e[10])/e[14])
    this.clip.multiplyScalar(2/this.clip.dot(this.farPoint))
    e[2]=this.clip.x;e[6]=this.clip.y;e[10]=this.clip.z+1-.002;e[14]=this.clip.w
    m.projectionMatrixInverse.copy(m.projectionMatrix).invert()
    const previous=gl.getRenderTarget(),update=gl.shadowMap.autoUpdate
    this.surface.visible=false
    gl.shadowMap.autoUpdate=false
    try {
      gl.setRenderTarget(this.reflection)
      gl.render(scene,m)
    } finally {
      gl.setRenderTarget(previous)
      gl.shadowMap.autoUpdate=update
      this.surface.visible=true
    }
  }
  dispose(){ this.reflection.dispose();this.bed.dispose() }
}

const waterVertex=/* glsl */`
varying vec3 vWorld;
varying vec4 vReflect;
uniform float time;
uniform mat4 mirrorProjection;
void main(){
  vec3 p=position;
  p.y+=.03*sin(.68*p.z+.31*p.x+time*1.65)+.012*cos(p.x*1.55-time*1.8);
  vWorld=p;
  vReflect=mirrorProjection*vec4(p,1.);
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`
const waterFragment=/* glsl */`
varying vec3 vWorld;
varying vec4 vReflect;
uniform float time,daylight,haze,reflectivity;
uniform sampler2D noise,mirror,bed;
uniform vec3 sun,sky,cloud,light,fog;
float bottomHeight(vec2 xz){return texture2D(bed,(xz+vec2(232.,128.))/vec2(384.,192.)).r*14.-6.;}
void main() {
  vec3 p=vWorld;
  vec3 eye=cameraPosition-p;
  float d=length(eye);
  vec3 v=eye/d;
  float flow=1.-smoothstep(-118.,-62.,p.x);
  vec2 uv=p.xz*vec2(.044,.109);
  vec2 wind=vec2(time*(.011+.034*flow),time*.006);
  vec4 a=texture2D(noise,uv-wind);
  vec4 b=texture2D(noise,uv*.64+vec2(-.011*time,.013*time)+a.rg*.042);
  vec2 wave=vec2(a.r+b.g,a.g+b.r)-1.;
  wave*=.46+.54*(1.-smoothstep(5.,72.,d));
  vec3 n=normalize(vec3(wave.x*.13,1.,wave.y*.18));
  float depth=max(.0,p.y-bottomHeight(p.xz));
  vec3 ray=refract(-v,n,.751);
  vec2 refractAt=p.xz+ray.xz*min(6.,depth)/max(.37,-ray.y)+wave*.3;
  float submerged=max(.0,p.y-bottomHeight(refractAt));
  vec4 caustic=texture2D(noise,refractAt*.12+b.rg*.11+wind*.2);
  vec3 sand=mix(vec3(.27,.49,.38),vec3(.58,.79,.6),caustic.g);
  sand+=.21*smoothstep(.86,.96,1.-abs(caustic.r-.52)*3.7);
  vec3 water=mix(vec3(.036,.461,.44),vec3(.007,.151,.245),smoothstep(.42,6.2,submerged));
  water=mix(sand,water,1.-exp(-submerged*1.28));
  water*=mix(vec3(.11,.21,.39),vec3(1.),daylight);
  float fresnel=.13+.68*pow(1.-clamp(dot(n,v),0.,1.),3.);
  vec3 refDir=reflect(-v,n);
  vec3 reflection=mix(fog,sky,smoothstep(.09,.91,refDir.y));
  vec2 refUv=vReflect.xy/max(vReflect.w,.1)*.5+.5+wave*vec2(.024,.057);
  float valid=smoothstep(0.,.06,min(min(refUv.x,refUv.y),min(1.-refUv.x,1.-refUv.y)));
  reflection=mix(reflection,texture2D(mirror,clamp(refUv,.001,.999)).rgb,valid*reflectivity);
  vec3 color=mix(water,reflection,fresnel);
  float glimmer=pow(max(dot(refDir,sun),0.),290.);
  color+=light*(glimmer*2.55+.38*pow(max(dot(refDir,sun),0.),38.));
  float shoreline=1.-smoothstep(.02,.28,depth+.16*a.r);
  float foam=(1.-smoothstep(.035,.105,abs(depth*.89-.32-.13*sin(time*2.+a.r*6.))))*a.g;
  float whitecap=smoothstep(.71,.86,a.r*.52+b.g*.48)*(.42+flow*.62);
  color=mix(color,cloud*1.3,clamp(shoreline+foam*.8+whitecap,0.,1.));
  color=mix(color,fog,1.-exp(-pow(d*haze*1.07,2.)-.16*d*haze));
  gl_FragColor=vec4(color,clamp(.45+depth*.56+fresnel*.29,.0,1.));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`
