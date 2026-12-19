import * as T from 'three'
import { Enemy } from '../enemies/Enemy'
import { moves } from '../enemies/Boss'
import { Physics } from '../core/Physics'
import { clamp } from '../utils/math'
import { Geo } from '../utils/Geometry'
import { annulus } from '../world/Courtyard'

function ringMesh() {
  const g=new Geo()
  annulus(g,0,.04,0,.77,.23,0xffffff,64)
  return g.build()
}
type Shock={mesh:T.Mesh<T.BufferGeometry,T.ShaderMaterial>,age:number,life:number,radius:number}
export class GroundEffects {
  readonly group=new T.Group()
  private rings:Shock[]=[]
  private warnings=new Map<Enemy,T.Mesh<T.BufferGeometry,T.ShaderMaterial>>()
  private preview:T.Mesh<T.BufferGeometry,T.ShaderMaterial>
  private index=0
  constructor(private physics:Physics) {
    const ring=ringMesh()
    this.preview=this.makeWarning()
    this.preview.visible=false
    for(let i=0;i<23;i++){
      const m=new T.Mesh(ring,new T.ShaderMaterial({
        uniforms:{energy:{value:0},tint:{value:new T.Color()}},
        transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
        vertexShader:`
          varying vec2 v;
          void main(){
            v=uv;
            vec3 p=position;p.y+=.06*(1.-v.y);
            gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
          }`,
        fragmentShader:`
          varying vec2 v;uniform float energy;uniform vec3 tint;
          void main(){
            float a=pow(v.y,3.)*.72+.51*smoothstep(.93,1.,v.y);
            a+=.28*(1.-smoothstep(.012,.065,abs(v.y-.64)));
            gl_FragColor=vec4(tint,energy*a);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`
      }))
      m.visible=false;m.renderOrder=4
      this.group.add(m);this.rings.push({mesh:m,age:0,life:0,radius:0})
    }
  }
  ring(pos:T.Vector3,color:number,size:number,life=.52) {
    const pulse=this.rings[this.index++%this.rings.length]
    pulse.age=0;pulse.radius=size;pulse.life=life
    const m=pulse.mesh
    m.position.copy(pos);m.position.y+=.083
    m.visible=true
    m.scale.set(.02,1,.02)
    m.material.uniforms.tint.value.setHex(color).multiplyScalar(2.67)
  }
  private makeWarning() {
    const n=22
    const g=new Geo()
    g.grid(n,n,(u,v)=>[u*2-1,0,v*2-1],0xffffff)
    const mesh=new T.Mesh(g.build(),new T.ShaderMaterial({
      transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
      uniforms:{phase:{value:0},arc:{value:Math.PI},rotation:{value:0},tint:{value:new T.Color()}},
      vertexShader:`varying vec2 coords;
        void main(){coords=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:/* glsl */`
        varying vec2 coords;uniform float phase,arc,rotation;uniform vec3 tint;
        void main(){
          float radius=length(coords);
          float a=atan(coords.x,-coords.y)-rotation;
          a=abs(atan(sin(a),cos(a)));
          if(radius>1. || a>arc)discard;
          float rim=smoothstep(.933,.956,radius);
          float inner=(1.-smoothstep(.012,.034,abs(radius-phase)))*.67;
          float edge=smoothstep(arc-.043,arc,a)*(1.-step(3.14,arc));
          float bands=smoothstep(.7,.86,fract(radius*6.-phase*2.));
          float fill=.13+phase*.16+.057*bands+.073*sin(phase*16.);
          float alpha=clamp(fill+max(edge,rim)*.72+inner,.0,.93);
          gl_FragColor=vec4(tint*(.57+phase*.43+inner),alpha);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    }))
    mesh.frustumCulled=false;mesh.renderOrder=3
    this.group.add(mesh)
    return mesh
  }
  warn(e:Enemy) {
    if(e.move==='throw')return
    let m=this.warnings.get(e)
    if(!m){m=this.warnings.size===0?this.preview:this.makeWarning();this.warnings.set(e,m)}
    const skill=moves[e.move],p=e.move==='leap'?e.target:e.pos
    const r=skill.radius||skill.reach
    m.visible=true
    m.position.copy(p);m.scale.set(r,1,r)
    m.material.uniforms.tint.value.setHex(e.rage?0xff4124:0xff5e42).multiplyScalar(1.55)
    m.material.uniforms.arc.value=skill.arc
    const pos=m.geometry.getAttribute('position')
    for(let i=0;i<pos.count;i++){
      const x=p.x+pos.getX(i)*r,z=p.z+pos.getZ(i)*r
      const h=this.physics.ground(x,z,p.y+.85)
      pos.setY(i,clamp(h-p.y,-2.2,.89)+.145)
    }
    pos.needsUpdate=true
  }
  clear(){
    for(const r of this.rings){r.mesh.visible=false;r.life=0}
    for(const m of this.warnings.values())m.visible=false
  }
  update(dt:number) {
    for(const r of this.rings) {
      if(!r.mesh.visible)continue
      const q=clamp((r.age+=dt)/r.life)
      const size=r.radius*(1-(1-q)**2.35)
      r.mesh.scale.set(size,1,size)
      r.mesh.material.uniforms.energy.value=(1-q)**.79
      r.mesh.visible=q<1
    }
    for(const [e,m] of this.warnings){
      if(!e.attacking || e.move==='throw'){m.visible=false;continue}
      m.material.uniforms.phase.value=e.progress
      m.material.uniforms.rotation.value=e.yaw
    }
  }
}
