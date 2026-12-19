import * as T from 'three'
import { CombatSystem } from '../combat/CombatSystem'
import { ParticleSystem } from './ParticleSystem'
import { crescent, slashMaterial } from './SwordEffects'
import { Geo, tint } from '../utils/Geometry'
import { clamp, smooth, TAU } from '../utils/math'
import { swordGeometry } from '../characters/Sword'
import { compass, annulus } from '../world/Courtyard'
import { Ribbon } from './Ribbon'
import { Shot } from '../combat/Projectiles'

function projectile(kind:'wave'|'ember'|'pulse'){
  if(kind==='wave') {
    const geo=crescent(2.839,1,.464)
    geo.translate(0,0,.47)
    const mesh=new T.Mesh(geo,slashMaterial(0x37fbef))
    mesh.rotation.order='YXZ';mesh.renderOrder=8
    return mesh
  }
  if(kind==='pulse') {
    const geo=new Geo()
    geo.grid(84,4,(u,v)=>{
      const a=u*TAU,r=.941+v*.075
      return [Math.sin(a)*r,.51*(1-v)**2,Math.cos(a)*r]
    },0xffffff)
    const m=new T.Mesh(geo.build(),slashMaterial(0xff5e33))
    m.renderOrder=8;return m
  }
  const fire=new Geo()
  for(let i=0;i<8;i++){
    const a=i*TAU/8
    fire.grid(3,8,(u,v)=>{
      const t=a+u*.61+v*2.1,r=.19*(1-v)+.139*Math.sin(Math.PI*v)
      return [Math.sin(t)*r,Math.cos(t)*r,v*.86]
    },(_u,v)=>tint(i%2?0x7553ff:0xf18dff,1.73-v*1.6))
  }
  fire.rings([[-.268,.008],[-.016,.17],[.27,.012]],tint(0xe7bcff,2.63),7)
  const m=new T.Mesh(fire.build(),new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,blending:T.AdditiveBlending,
    depthWrite:false,transparent:true,forceSinglePass:true}))
  m.renderOrder=8
  return m
}
interface ShotVisual {mesh:T.Mesh,kind:string,serial:number}
export class SpellEffects {
  readonly group=new T.Group()
  private shots=new Map<Shot,ShotVisual>()
  private arrayGroup=new T.Group()
  private glyph:T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>
  private circle:T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>
  private blades:{mesh:T.Mesh,trail:Ribbon}[]=[]
  private burst:T.Mesh<T.BufferGeometry,T.ShaderMaterial>
  private up=new T.Vector3(0,1,0)
  private dir=new T.Vector3()
  private front=new T.Vector3()
  private side=new T.Vector3()
  private back=new T.Vector3(0,0,-1)
  private cache=new Map<string,T.Mesh>()
  private clock=0
  private flashTime=0
  constructor(private particles:ParticleSystem) {
    for(const kind of ['wave','pulse','ember'] as const){
      const template=projectile(kind)
      template.visible=false
      this.cache.set(kind,template)
      this.group.add(template)
    }
    const rune=new Geo()
    const glow=tint(0x53ffec,1.56),amber=tint(0xffda81,1.42)
    compass(rune,0,0,0,5.38,glow,amber)
    for(let j=0;j<12;j++){
      const a=j*TAU/12,x=Math.cos(a)*4.47,z=Math.sin(a)*4.47
      annulus(rune,x,.01,z,.392,.052,glow,18)
      const tip=(r:number,b:number):[number,number,number]=>[Math.cos(a+b)*r,.02,Math.sin(a+b)*r]
      rune.quad(tip(3.83,0),tip(4.43,.046),tip(5.56,0),tip(4.43,-.046),glow)
    }
    const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,blending:T.AdditiveBlending,depthWrite:false,forceSinglePass:true})
    this.glyph=new T.Mesh(rune.build(),material)
    this.glyph.renderOrder=6
    this.circle=new T.Mesh(this.glyph.geometry,material.clone())
    this.circle.renderOrder=6
    this.arrayGroup.add(this.glyph,this.circle)
    const sword=swordGeometry(true)
    const blade=sword.build()
    const bladeMaterial=new T.MeshBasicMaterial({vertexColors:true,color:new T.Color(.89,1.98,2.8),side:T.DoubleSide})
    for(let i=0;i<20;i++){
      const mesh=new T.Mesh(blade,bladeMaterial),trail=new Ribbon(0x39f8ff,22,.214,2.32)
      mesh.renderOrder=2
      this.blades.push({mesh,trail})
      this.arrayGroup.add(mesh,trail.mesh)
    }
    const pillar=new Geo()
    pillar.grid(64,4,(u,v)=>{
      const r=.62+.66*(1.-v)**2
      return [r*Math.sin(u*TAU),v,r*Math.cos(u*TAU)]
    },0xffffff)
    this.burst=new T.Mesh(pillar.build(),new T.ShaderMaterial({
      uniforms:{age:{value:0}},transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,blending:T.AdditiveBlending,
      vertexShader:`varying vec2 tex;
        void main(){tex=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`uniform float age;varying vec2 tex;
        void main(){
          float shimmer=pow(.5+.5*sin(tex.x*119.+tex.y*4.-age*5.),5.);
          float a=(1.-tex.y)*(1.-age)*(.22+.47*shimmer+.66*pow(1.-tex.y,6.));
          gl_FragColor=vec4(.41,1.84,2.32,a);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    }))
    this.burst.renderOrder=9;this.burst.visible=false
    this.group.add(this.arrayGroup,this.burst)
  }
  finish(p:T.Vector3){
    this.flashTime=.58
    this.burst.position.copy(p)
  }
  private shotView(s:Shot,dt:number) {
    const key=s.type==='heavy'?'wave':s.type
    let visual=this.shots.get(s)
    if(!visual||visual.kind!==key){
      if(visual){
        this.group.remove(visual.mesh)
        if(visual.mesh.material instanceof T.ShaderMaterial)visual.mesh.material.dispose()
      }
      const mesh=this.cache.get(key)!.clone()
      if(mesh.material instanceof T.ShaderMaterial)mesh.material=mesh.material.clone()
      this.group.add(mesh)
      visual={mesh,kind:key,serial:0};this.shots.set(s,visual)
    }
    const {mesh}=visual
    mesh.visible=true;mesh.position.copy(s.pos)
    if(s.type==='ember'){
      mesh.quaternion.setFromUnitVectors(this.back,s.dir)
      mesh.rotateZ(this.clock*8)
    } else {
      const uniforms=(mesh.material as T.ShaderMaterial).uniforms
      uniforms.phase.value=s.time*3.2
      uniforms.intensity.value=clamp(s.life*5)
      if(s.type==='pulse') {
        const r=s.time*s.speed
        mesh.scale.set(r,1.49,r)
      } else {
        const heavy=s.type==='heavy'
        mesh.scale.set(s.radius*1.29,1.12,s.radius*1.12)
        mesh.rotation.set(0,-Math.atan2(s.dir.x,-s.dir.z),heavy?-.153:.348,'YXZ')
        uniforms.base.value.setHex(heavy?0xffbd57:0x32fffa)
      }
    }
    if(dt>0&&s.type!=='pulse'){
      const k=s.type==='ember'?0xa258ff:s.type==='heavy'?0xffcf67:0x59fff5
      this.particles.burst(s.pos,k,3,1.7,.123,.33)
    }
  }
  clear(){
    for(const v of this.shots.values())v.mesh.visible=false
    for(const {trail} of this.blades)trail.clear()
    this.arrayGroup.visible=this.burst.visible=false
    this.flashTime=0
  }
  update(c:CombatSystem,dt:number) {
    this.clock+=dt
    for(const [shot,visual] of this.shots)if(shot.life<=0)visual.mesh.visible=false
    for(const s of c.projectiles.pool)if(s.life>0)this.shotView(s,dt)
    const arr=c.array
    if(this.flashTime>0) {
      this.flashTime=Math.max(0,this.flashTime-dt)
      const t=1-this.flashTime/.58,size=1.37+3.7*smooth(0,1,t)
      this.burst.visible=this.flashTime>0
      this.burst.scale.set(size,11.1*(1-t*.74),size)
      this.burst.material.uniforms.age.value=t
    }
    this.arrayGroup.visible=arr.active
    if(!arr.active)return
    const {age,center,count}=arr
    const rise=smooth(0,.39,age),fall=1-smooth(.94+count*.068,1.27+count*.068,age)
    this.glyph.position.copy(center);this.glyph.position.y+=.18
    this.glyph.scale.setScalar(rise)
    this.glyph.material.opacity=.91*rise*fall
    this.glyph.rotation.y=age*.538
    this.circle.position.copy(center);this.circle.position.y+=5.52*rise
    this.circle.scale.setScalar(.873*rise)
    this.circle.material.opacity=.398*rise*fall
    this.circle.rotation.y=-age*.88
    for(let i=0;i<this.blades.length;i++){
      const {mesh,trail}=this.blades[i],s=arr.blades[i]
      mesh.visible=s.visible
      if(s.visible) {
        mesh.position.copy(s.pos)
        if(s.dive>0)this.dir.subVectors(s.end,s.start).normalize()
        else this.dir.subVectors(center,s.pos).normalize()
        mesh.quaternion.setFromUnitVectors(this.up,this.dir)
        mesh.rotateY(i*1.17+age*2.2)
        const scale=smooth(i*.022,i*.022+.218,age)
        mesh.scale.set(2.77*scale,1.57*scale,2.94*scale)
        this.front.copy(s.pos).addScaledVector(this.dir,.64)
        this.side.copy(this.front);this.side.x+=.19;this.side.z+=.137
        if(dt>0 && Math.random()<.42)this.particles.add(s.pos,0x9bfffe,.12,.43,0,.9,0,1)
      }
      trail.update(dt,s.visible && s.dive>0,this.front,this.side)
    }
  }
}
