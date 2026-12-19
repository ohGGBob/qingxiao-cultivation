import * as T from 'three'
import { Renderer } from '../core/Renderer'
import { smooth, TAU } from '../utils/math'
import { makeNoiseTexture } from './Noise'
import { Air } from './Surface'

type Palette=[number,number,number,number,number,number,number,number,number,number,number,number]
// Hour, zenith, haze, cloud, sun, sky bounce, ground bounce, key, fill, haze coefficient, exposure, sun altitude.
const keys:Palette[]=[
  [0,0x081532,0x36537c,0x6881ac,0xcadfff,0x92bbff,0x74629f,.73,.7,.0038,1.11,.58],
  [4.75,0x111e48,0x475783,0x7d83ad,0xb7d3ff,0x96bcff,0x745293,.65,.72,.0037,1.14,.36],
  [5.85,0x465d92,0xf8bba0,0xf6bac2,0xffb089,0xffe6ef,0xe591aa,.94,1.23,.0038,1.13,.13],
  [7,0x377bc1,0xffdfb8,0xffeee1,0xffcf96,0xcce8ff,0xf4c6b3,2.05,1.47,.0035,1.05,.32],
  [9,0x2379c4,0xb5deeb,0xfffff3,0xffe1ab,0xcaeaff,0xffd7ab,2.28,1.56,.003,1.04,.65],
  [12.5,0x217bd3,0xabe1f1,0xffffff,0xffefd1,0xc5e5ff,0xffddb4,2.42,1.45,.00285,1.0,.92],
  [16,0x2f7ec4,0xc8e4e5,0xfff9ef,0xffdfab,0xcce6ff,0xf9d9af,2.2,1.5,.003,1.05,.58],
  [17.8,0x4f74b7,0xffcca5,0xffddc5,0xffbb80,0xe3d6ff,0xf6b699,1.97,1.25,.0033,1.12,.27],
  [18.8,0x423f81,0xef958c,0xffadab,0xff9564,0xe7c4ff,0xb285a3,1.19,1.16,.00365,1.1,.115],
  [20,0x172653,0x666596,0xb09aca,0xadcfff,0x9fcaff,0x654d8f,.64,.88,.0037,1.12,.38],
  [24,0x081532,0x36537c,0x6881ac,0xcadfff,0x92bbff,0x74629f,.73,.7,.0038,1.11,.58]
]
const colors=keys.map(k=>k.slice(1,7).map(hex=>new T.Color(hex)))

export class DayNight {
  readonly air:Air
  private sky:T.Mesh
  hour=9.4
  rate=1
  constructor(private render:Renderer) {
    this.air={
      focus:{value:new T.Vector3()},
      time:{value:0},sun:{value:render.sunDir},light:{value:render.sun.color},fog:{value:render.fog.color},
      haze:{value:.003},sky:{value:new T.Color()},cloud:{value:new T.Color()},noise:{value:makeNoiseTexture()},daylight:{value:1}
    }
    const material=new T.ShaderMaterial({
      uniforms:{...this.air},side:T.BackSide,depthWrite:false,fog:false,
      vertexShader:`
        varying vec3 vRay;
        void main(){
          vRay=position;
          vec4 screen=projectionMatrix*modelViewMatrix*vec4(position,1.0);
          gl_Position=screen.xyww;
        }`,
      fragmentShader:skyFragment
    })
    this.sky=new T.Mesh(new T.SphereGeometry(1300,42,24),material)
    this.sky.renderOrder=10000
    this.sky.frustumCulled=false
    this.sky.name='九霄'
    render.scene.add(this.sky)
    this.tick(0)
  }
  tick(dt:number) {
    const {air,render}=this
    this.hour=(this.hour+dt*this.rate/66+24)%24
    const t=this.hour
    const index=keys.findIndex(a=>a[0]>t)-1
    const a=keys[index],b=keys[index+1],blend=smooth(a[0],b[0],t)
    const val=(i:number)=>a[i]+(b[i]-a[i])*blend
    const color=(out:T.Color,i:number)=>out.copy(colors[index][i]).lerp(colors[index+1][i],blend)
    color(air.sky.value,0);color(air.fog.value,1);color(air.cloud.value,2)
    color(air.light.value,3);color(render.ambient.color,4);color(render.ambient.groundColor,5)
    const day=smooth(5,6.12,t)*(1-smooth(18.75,19.85,t))
    air.daylight.value=day
    render.sun.intensity=val(7)
    render.ambient.intensity=val(8)
    air.haze.value=render.fog.density=val(9)*.74
    render.gl.toneMappingExposure=val(10)
    const angle=(t-12)*TAU/26
    const h=val(11),r=Math.sqrt(1-h*h)
    render.sunDir.set(r*Math.sin(angle),h,-r*Math.cos(angle))
    air.time.value+=dt
    this.sky.position.copy(render.camera.position)
  }
  dispose() { this.air.noise.value.dispose() }
}

const skyFragment=/* glsl */`
uniform vec3 sky, cloud, fog, sun, light;
uniform float time, daylight;
uniform sampler2D noise;
varying vec3 vRay;

float density(vec2 p) {
  vec4 a=texture2D(noise,p);
  vec4 b=texture2D(noise,p*2.79+vec2(.213,time*.00027));
  return a.r*.69+b.r*.22+a.g*.09;
}
void main() {
  vec3 dir=normalize(vRay);
  float y=max(0.,dir.y);
  vec3 col=mix(fog*1.04,sky,smoothstep(.0,.96,pow(y,.34)));
  float s=max(dot(sun,dir),0.);
  float night=1.-daylight;
  col+=light*(pow(s,8.)*.105+pow(s,84.)*.24+pow(s,460.)*.38+pow(s,1800.)*.72);
  col+=vec3(5.6,4.4,2.5)*smoothstep(.99962,.99979,s)*daylight;
  float moon=smoothstep(.99932,.99947,s);
  float cut=smoothstep(.99931,.99948,dot(normalize(sun+vec3(.024,.012,.0)),dir));
  col+=vec3(2.,2.4,2.9)*moon*(1.-cut*.86)*night;
  vec2 uv=dir.xz/(max(.0,dir.y)+.094);
  vec2 stars=uv*66.;
  vec2 st=floor(stars);
  vec2 jitter=texture2D(noise,(st+.5)/256.).ba;
  float star=1.-smoothstep(.018,.095,length(fract(stars)-jitter*.67-.16));
  col+=vec3(.92,.97,1.)*night*star*step(.89,jitter.x)*(.74+.25*sin(time*1.8+st.y))*smoothstep(.06,.42,y);
  vec2 world=uv*.117+cameraPosition.xz*.00023+vec2(time*.00086,time*.00023);
  float wisp=texture2D(noise,world*vec2(.53,1.71)+.12).r;
  col=mix(col,cloud,.2*smoothstep(.54,.84,wisp)*smoothstep(.02,.36,y));
  float field=density(world);
  float sunward=density(world+sun.xz*.009);
  float soft=smoothstep(.495,.584,field);
  float edges=smoothstep(.515,.552,field)*(1.-smoothstep(.552,.59,field));
  float lit=clamp((field-sunward)*3.8+.46,0.,1.);
  vec3 cloudCol=mix(mix(sky,fog,.69)*.93,cloud*1.3,smoothstep(.06,.86,lit));
  cloudCol+=cloud*(.22*edges+pow(s,12.)*.33);
  col=mix(col,cloudCol,soft*smoothstep(.008,.12,y)*.87);
  col=mix(col,fog,1.-smoothstep(-.055,.038,dir.y));
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`
