import * as T from 'three'
import { CharacterModel } from '../characters/CharacterModel'
import { CombatSystem } from '../combat/CombatSystem'
import { attacks, Attack } from '../data/skills'
import { Geo, tint } from '../utils/Geometry'
import { clamp, smooth, TAU } from '../utils/math'
import { Ribbon } from './Ribbon'
import { ParticleSystem } from './ParticleSystem'

/** Tapered double crescent, built in the XZ plane. The leading edge faces -Z. */
export function crescent(span:number,r:number,thickness:number) {
  const g=new Geo()
  g.grid(48,6,(u,v)=>{
    const a=(u-.5)*span
    const edge=Math.sin(Math.PI*u)
    const w=r-edge**.69*thickness*(1-v)+.014*Math.sin(u*TAU*3.2)
    return [Math.sin(a)*w,.05*Math.sin(a*4.2)*edge,-Math.cos(a)*w]
  },0xffffff)
  return g.build()
}
export function slashMaterial(color:number) {
  return new T.ShaderMaterial({
    uniforms:{base:{value:new T.Color(color)},intensity:{value:1},phase:{value:0}},
    transparent:true,side:T.DoubleSide,forceSinglePass:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      varying vec2 v;
      void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:/* glsl */`
      varying vec2 v;
      uniform vec3 base;
      uniform float intensity,phase;
      void main(){
        float edge=pow(v.y,2.63);
        float endFade=smoothstep(0.,.16,min(v.x,1.-v.x));
        float fine=pow(.5+.5*sin(v.y*39.-sin(v.x*9.)*1.6-phase*8.2),6.);
        float flake=pow(.5+.5*sin(v.x*20.44+v.y*7.-phase*4.),3.);
        float feather=(edge+.23*fine+.09*flake)*v.y;
        vec3 color=mix(base,vec3(.89,.978,1.1),smoothstep(.842,.97,v.y)*.81);
        gl_FragColor=vec4(color*(2.42+1.32*edge),endFade*intensity*feather);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
}
type Arc={mesh:T.Mesh<T.BufferGeometry,T.ShaderMaterial>,age:number,life:number,size:number,heading:number,spin:number}

export class SwordEffects {
  readonly group=new T.Group()
  private readonly trail=new Ribbon(0x52efed,26,.198,2.27)
  private readonly after=new Ribbon(0xffeeac,27,.189,1.84)
  private arcs:Arc[]=[]
  private bladeFlare:T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>
  private clock=0
  private chargeHalo=new T.Group()
  private start=new T.Vector3()
  private end=new T.Vector3()
  private near=new T.Vector3()
  private idx=0
  private lastAttack=0
  constructor(private actor:CharacterModel,private particles:ParticleSystem) {
    const g=crescent(3.9,1,.341)
    for(let i=0;i<9;i++){
      const mesh=new T.Mesh(g,slashMaterial(0x4cf6e6))
      mesh.visible=false;mesh.renderOrder=8
      this.group.add(mesh)
      this.arcs.push({mesh,age:0,life:0,size:1,heading:0,spin:0})
    }
    this.group.add(this.trail.mesh,this.after.mesh)
    const geo=new Geo()
    for(let i=0;i<3;i++){
      const a=i*Math.PI/3
      geo.grid(4,14,(u,t)=>{
        const r=(u-.5)*(.185-.097*t)*smooth(1,.9,t)
        return [Math.cos(a)*r,.153+1.17*t,Math.sin(a)*r]
      },u=>tint(0xfefafa,Math.sin(u*Math.PI)*1.91))
    }
    this.bladeFlare=new T.Mesh(geo.build(),new T.MeshBasicMaterial({vertexColors:true,transparent:true,
      blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,forceSinglePass:true}))
    actor.blade.add(this.bladeFlare)
    this.bladeFlare.visible=false
    const loop=crescent(5.17,.89,.032)
    for(let i=0;i<4;i++) {
      const m=new T.Mesh(loop,slashMaterial(i%2?0xffa444:0xffd986))
      m.position.y=.23+.41*i
      m.rotation.order='YXZ'
      m.rotation.x=(i%2?1:-1)*.42
      m.renderOrder=7
      this.chargeHalo.add(m)
    }
    this.group.add(this.chargeHalo)
  }
  slash(action:Attack,p:T.Vector3,yaw:number,charge:number) {
    if (action==='array')return
    const spec=attacks[action]
    const heavy=action==='heavy',vertical=action==='cut3'
    const times=heavy?3:vertical?1:2
    for(let i=0;i<times;i++){
      const arc=this.arcs[this.idx++%this.arcs.length],m=arc.mesh
      arc.age=0;arc.life=(heavy?.39:.264)+i*.026
      arc.size=(vertical?2.87:action==='wave'?2.11:heavy?3.23+.49*charge:spec.range*.9)*(1-i*.096)
      arc.heading=-yaw
      arc.spin=(action==='cut2'?1:-1)*.716
      m.position.copy(p);m.position.y+=1.16+.13*i
      m.rotation.order='YXZ'
      m.rotation.set(vertical?.5:0,-yaw,vertical?-1.45:action==='cut2'?.332+i*.074:-.2-i*.092,'YXZ')
      m.visible=true
      m.material.uniforms.base.value.setHex(i>0?0xffeda5:spec.color)
      m.renderOrder=8+i
    }
  }
  clear(){
    this.trail.clear();this.after.clear()
    for(const a of this.arcs)a.mesh.visible=false
    this.chargeHalo.visible=false
    this.bladeFlare.visible=false
  }
  update(c:CombatSystem,dt:number) {
    this.clock+=dt
    const {actor:a}=this,action=c.action,progress=c.progress
    const swing=!!action&&action!=='charge'&&action!=='array'&&progress>.186&&progress<.754
    const charging=action==='charge'
    const color=charging?0xffae48:action?attacks[action].color:0x42deeb
    const energy=charging?.26+c.charge*.74:swing?.87:action==='array'?.93:0
    this.bladeFlare.visible=energy>0
    if(this.bladeFlare.visible) {
      this.bladeFlare.material.color.setHex(color)
      this.bladeFlare.material.opacity=.71*energy
      this.bladeFlare.scale.set(1+energy*1.66,1,1+energy*1.66)
    }
    this.chargeHalo.visible=charging
    if(charging){
      this.chargeHalo.position.copy(c.body.position)
      for(let i=0;i<4;i++){
        const m=this.chargeHalo.children[i] as T.Mesh<T.BufferGeometry,T.ShaderMaterial>
        const q=(this.clock*1.33+i*.251)%1
        m.position.y=.094+q*1.71
        m.scale.setScalar(1.49-.88*q+.176*c.charge)
        m.rotation.y=this.clock*(i%2?1:-1)*(4.3+c.charge*3.38)
        m.material.uniforms.intensity.value=(.34+c.charge*.56)*Math.sin(q*Math.PI)
      }
    }
    if(this.lastAttack!==c.swingCount){
      this.lastAttack=c.swingCount
      this.trail.clear();this.after.clear()
      this.trail.setColor(color,2.41)
    }
    if(swing||charging) {
      a.guard.getWorldPosition(this.start)
      a.tip.getWorldPosition(this.end)
      this.near.copy(this.start).lerp(this.end,.885)
      if(dt>0){
        for(let j=0;j<(charging?3:2);j++){
          const p=this.start.lerp(this.end,.16+Math.random()*.71)
          this.particles.add(p,color,.075+Math.random()*.11,.19+Math.random()*.33,
            (Math.random()-.5)*1.7,Math.random()*2.6,(Math.random()-.5)*1.7,2)
        }
        a.guard.getWorldPosition(this.start)
      }
    }
    this.trail.update(dt,swing,this.start,this.end)
    this.after.update(dt,swing,this.near,this.end)
    for(const arc of this.arcs) {
      const m=arc.mesh
      if(!m.visible)continue
      const q=clamp((arc.age+=dt)/arc.life)
      const size=arc.size*(.68+.46*(1-(1-q)**2))
      m.scale.set(size,1,size)
      m.rotation.y=arc.heading+arc.spin*(.52-q)
      m.material.uniforms.phase.value=q
      m.material.uniforms.intensity.value=.838*(1-q)**1.36
      if(q>=1)m.visible=false
    }
  }
}
