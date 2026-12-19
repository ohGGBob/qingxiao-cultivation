import * as T from 'three'
import { CharacterController } from '../characters/CharacterController'
import { CharacterModel } from '../characters/CharacterModel'
import { rng, TAU } from '../utils/math'
import { Ribbon } from './Ribbon'
import { Geo, tint } from '../utils/Geometry'
import { sides } from '../characters/Rig'

export class FlightEffects {
  readonly group=new T.Group()
  private left=new Ribbon(0x32f4dc,38,.389,1.59)
  private right=new Ribbon(0x32f4dc,38,.389,1.59)
  private heart=new Ribbon(0x62fff8,35,.33,1.85)
  private a=new T.Vector3()
  private b=new T.Vector3()
  private glint:T.Points
  private wind:T.LineSegments
  private time={value:0}
  private speed={value:0}
  private origin={value:new T.Vector3()}
  private stream={value:new T.Vector3()}
  constructor(private model:CharacterModel) {
    this.group.name='御风'
    const {mount}=model
    const glow=new Geo()
    for(const s of sides){
      glow.grid(2,21,(u,t)=>{
        const width=.078*(1-t**7)+.015+.023*Math.sin(t*3)
        return [s*width*(1+u*.78),.142+1.122*t,.001]
      },(u,_v)=>tint(0x45fffa,1-u*.63))
      glow.grid(2,9,(u,t)=>[s*(.095+.011*u+.14*(1-t)**2),.181+.445*t+.056*u,.004],tint(0x8deeff,1.77))
    }
    mount.add(glow.mesh(new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.6,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}),false,false))
    const random=rng(8821)
    const pos:number[]=[],wind:number[]=[]
    for(let i=0;i<138;i++){
      pos.push(random(),random(),random())
      if(i<52){
        const t=random(),angle=random()*TAU,dist=1.38+random()*3.81
        wind.push(t,angle,dist,t+1,angle,dist)
      }
    }
    const motes=new T.BufferGeometry(),streaks=new T.BufferGeometry()
    motes.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    streaks.setAttribute('position',new T.Float32BufferAttribute(wind,3))
    const uniforms={uTime:this.time,thrust:this.speed,origin:this.origin,velocity:this.stream}
    this.glint=new T.Points(motes,new T.ShaderMaterial({
      uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      vertexShader:`
        uniform float uTime,thrust;
        uniform vec3 origin,velocity;
        varying float fade;
        varying float hue;
        void main(){
          float t=fract(position.x+uTime*(.89+position.y*.61));
          float angle=position.z*6.28318+t*1.85;
          vec3 spread=vec3(sin(angle),cos(angle)*.7,cos(angle*1.3));
          vec3 p=origin-velocity*t*(.17+.17*position.y)+spread*(.09+t*(.44+position.z));
          p.y+=t*(1.-thrust)*.66;
          vec4 mv=viewMatrix*vec4(p,1.);
          fade=sin(t*3.14159)*(.44+thrust*.5);
          hue=position.z;
          gl_Position=projectionMatrix*mv;
          gl_PointSize=clamp((18.+position.y*24.)/max(.2,-mv.z),1.,11.);
        }`,
      fragmentShader:`
        varying float fade,hue;
        void main(){
          vec2 q=abs(gl_PointCoord-.5);
          float d=q.x+q.y;
          gl_FragColor=vec4(mix(vec3(.24,1.84,2.13),vec3(2.6,1.62,.55),step(.85,hue)),fade*(1.-smoothstep(.04,.51,d)));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    }))
    this.wind=new T.LineSegments(streaks,new T.ShaderMaterial({
      uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      vertexShader:`
        uniform float uTime,thrust;
        varying float fade;
        void main(){
          float start=fract(position.x),corner=floor(position.x);
          float t=fract(start+uTime*.91);
          float a=position.y+t*.17;
          float radius=position.z;
          vec3 p=vec3(sin(a)*radius,cos(a)*radius*.69,-17.+t*14.+corner*thrust*1.54);
          gl_Position=projectionMatrix*vec4(p,1.);
          fade=sin(3.14159*t)*corner*.42*smoothstep(.32,1.,thrust);
        }`,
      fragmentShader:`
        varying float fade;
        void main(){gl_FragColor=vec4(.67,1.06,1.3,fade);}
      `
    }))
    this.wind.frustumCulled=this.glint.frustumCulled=false
    this.wind.renderOrder=12;this.glint.renderOrder=9
    this.group.add(this.left.mesh,this.right.mesh,this.heart.mesh,this.wind,this.glint)
  }
  clear() { this.left.clear();this.right.clear();this.heart.clear() }
  update(c:CharacterController,dt:number) {
    const {mount}=this.model,{flight:f}=c
    this.time.value+=dt
    this.speed.value=f.thrust
    this.glint.visible=f.active
    this.wind.visible=f.thrust>.39
    if(f.active) {
      mount.updateWorldMatrix(true,false)
      this.origin.value.set(0,.11,0).applyMatrix4(mount.matrixWorld)
      this.stream.value.lerp(c.velocity,1-Math.exp(-dt*14))
    }
    const active=f.active && f.blend>.15 && c.speed>1.2
    const width=.135+.091*f.thrust
    for(const sign of sides){
      this.a.set(sign*.021,.197,0).applyMatrix4(mount.matrixWorld)
      this.b.set(sign*width,.146,0).applyMatrix4(mount.matrixWorld)
      const trail=sign<0?this.left:this.right
      trail.update(dt,active,this.a,this.b)
    }
    this.a.set(-.035,.018,0).applyMatrix4(mount.matrixWorld)
    this.b.set(.035,.018,0).applyMatrix4(mount.matrixWorld)
    this.heart.update(dt,active,this.a,this.b)
  }
}
