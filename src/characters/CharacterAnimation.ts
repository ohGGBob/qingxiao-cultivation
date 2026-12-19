import * as T from 'three'
import { clamp, lerp, smooth, TAU } from '../utils/math'
import { CharacterController } from './CharacterController'
import { Footing } from './Footing'
import { CharacterModel } from './CharacterModel'
import type { Limb } from './Rig'
import { poseAction, restOnHilt, type PoseState } from './Poses'

export class CharacterAnimation {
  private gestureTime=0
  private footing=new Footing()
  private stride=0
  private last:T.Quaternion[]
  private lastPelvis=new T.Vector3()
  private first=true
  private sway=0
  private lift=0
  private lean=0
  private soleL=new T.Vector3()
  private soleR=new T.Vector3()
  private along=new T.Vector3()
  private originInverse=new T.Matrix4()
  private up=new T.Vector3(0,1,0)
  private handSpace=new T.Quaternion()
  private idlePhase:number
  private speechTime=0
  private speechSpan=0
  private talking=false
  state='idle'
  constructor(readonly actor:CharacterModel,phase=0) {
    this.last=actor.rig.bones.map(b=>b.quaternion.clone())
    this.idlePhase=phase
  }
  reset() {this.first=true;this.stride=this.sway=this.lift=this.lean=0;this.footing.reset()}
  speak(chars:number){
    this.speechTime=0
    this.speechSpan=clamp(chars/6.4,1.44,10.8)
    this.talking=true
  }
  silence(){
    this.talking=false
    this.actor.face.voice.visible=false
  }
  private breathing(t:number) {
    const a=this.actor,r=a.rig,breath=Math.sin(t*2.37)
    r.pelvis.position.y+=.003*breath-.006
    r.pelvis.rotation.y=.046
    r.waist.rotation.y=-.079
    r.chest.rotation.x=-.036+.019*breath
    r.chest.rotation.z=.008*Math.sin(t*1.79)
    r.neck.rotation.x=.023
    r.head.rotation.y=.041*Math.sin(t*.84)+.023
    r.head.rotation.x=-.031+.016*breath
    for(const l of r.limbs) {
      l.clavicle.rotation.z=l.side*(.028+.026*breath)
      l.upper.rotation.x=-.097+l.side*.036+.021*Math.sin(t*2.11)
      l.upper.rotation.z=l.side*(.142+.02*breath)
      l.forearm.rotation.x=.303-.044*l.side
      l.hand.rotation.z=-l.side*.184
      l.thigh.rotation.x=l.side*.061+.069
      l.thigh.rotation.z=l.side*.044
      l.shin.rotation.x=-.131
      l.foot.rotation.x=-l.thigh.rotation.x-l.shin.rotation.x
      l.foot.rotation.y=-l.side*.116
    }
  }
  /** Analytic two-link sagittal leg solve. stance distance comes from metres travelled. */
  private leg(l:Limb,forward:number,lift:number,drop:number,tilt:number,weight:number) {
    const a=.4415,b=.4239
    const ankleHeight=.8637-drop-lift
    const d=clamp(Math.hypot(forward,ankleHeight),.28,a+b-.001)
    const hip=Math.atan2(forward,ankleHeight)+Math.acos(clamp((a*a+d*d-b*b)/(2*a*d),-1,1))-.045
    const knee=Math.acos(clamp((d*d-a*a-b*b)/(2*a*b),-1,1))-.111
    l.thigh.rotation.x=lerp(l.thigh.rotation.x,hip,weight)
    l.shin.rotation.x=lerp(l.shin.rotation.x,-knee,weight)
    l.foot.rotation.x=lerp(l.foot.rotation.x,-hip+knee+tilt,weight)
    l.thigh.rotation.z=l.side*lerp(.044,-.014,weight)
    l.toe.rotation.x=Math.min(0,-tilt*.41)
  }
  private travel(c:CharacterController,dt:number) {
    const speed=clamp(c.speed,0,11),weight=smooth(.021,1.22,speed),running=smooth(2.14,4.93,speed),sprint=smooth(5.31,9.74,speed)
    const r=this.actor.rig
    const cadence=lerp(1.19+speed*.061,1.67+.587*sprint,running)
    const contact=.568-.227*running-.054*sprint,step=Math.min(1.13,speed*contact/cadence)
    this.stride=(this.stride+dt*cadence*weight)%1
    if(!weight)return
    this.state=speed<3?'walk':sprint>.51?'sprint':'run'
    const phase=this.stride*TAU
    const swing=Math.cos(phase),rock=Math.sin(phase*2)
    const bob=(.024+running*.054+sprint*.022)*(.5+.5*Math.cos((this.stride-contact*.5)*TAU*2))
    const stanceT=(this.stride%.5)/contact
    const reach=Math.abs(.5-clamp(stanceT))*step
    const bend=Math.max(0,.864-Math.sqrt(Math.max(.2,.861**2-reach**2)))
    const drop=(.037+.042*running+.026*sprint-bob*.49+Math.min(.077,bend*.69)*smooth(1.22,.92,stanceT))*weight
    r.pelvis.position.y-=drop
    r.pelvis.position.x-=Math.sin(phase)*.022*weight
    r.pelvis.rotation.y=weight*(.15+running*.124)*swing
    r.pelvis.rotation.z=weight*rock*.028
    r.waist.rotation.y=-.19*weight*swing
    r.chest.rotation.y=-weight*(.15+running*.18)*swing
    r.chest.rotation.x-=weight*(.057+running*.109+sprint*.175)
    r.chest.rotation.z+=weight*(.025*Math.sin(phase)-c.turnSpeed*.029)
    r.head.rotation.x+=weight*(.062+running*.109+sprint*.061)
    r.head.rotation.y+=weight*swing*.135
    r.neck.rotation.y+=weight*swing*.046
    for(const l of r.limbs){
      const s=l.side,t=(this.stride+(s>0?0:.5))%1
      const pass=clamp((t-contact)/(1-contact))
      const fold=Math.sin(Math.PI*pass)
      const forward=(t<contact?.5-t/contact:smooth(0,1,pass)-.5)*step-.056*running
      const lift=fold*(.103+running*.238+sprint*.093)*(.97+.23*Math.cos(pass*Math.PI))
      const toe=-fold*(.22+.71*running)*Math.cos(pass*2.39)
      this.leg(l,forward,lift,drop,toe,weight)
      const swingArm=Math.cos((t+.045)*TAU)
      l.upper.rotation.x=lerp(l.upper.rotation.x,-.071-.237*running-swingArm*(.44+.32*running+.227*sprint),weight)
      l.upper.rotation.z=s*(.141+.054*running+.042*Math.sin(t*TAU))
      l.upper.rotation.y=s*(.13+.107*running)
      l.forearm.rotation.x=lerp(l.forearm.rotation.x,.54+.78*running+.215*swingArm+.15*sprint,weight)
      l.forearm.rotation.z=-s*.145*running
      l.hand.rotation.x=.106*running
    }
  }
  private special(c:CharacterController) {
    const r=this.actor.rig,left=r.left,right=r.right
    const f=c.flight
    if(f.active) {
      this.state=f.mode==='launch'?'takeoff':f.mode==='descend'?'descent':'flight'
      const q=f.blend,bend=.386+.168*f.thrust+.09*Math.sin(f.phase*3.6)
      const launch=f.mode==='launch'?Math.sin(Math.PI*clamp(f.phase/.72)):0
      r.pelvis.position.y-=q*(.115+.028*f.thrust)+launch*.076
      r.pelvis.rotation.y=-.59*q
      r.pelvis.rotation.z=-f.bank*.31
      r.waist.rotation.y=.24*q
      r.chest.rotation.y=.24*q
      r.chest.rotation.x=-q*(.088+.248*f.thrust)-launch*.32
      r.chest.rotation.z=-f.bank*.35
      r.head.rotation.y=q*.118
      r.head.rotation.x=-r.chest.rotation.x*.85
      this.leg(left,.303,.012+launch*.198,.125+.058*f.thrust,0,q)
      this.leg(right,-.302,.014,.128+.048*f.thrust,.05,q)
      left.thigh.rotation.z=-.091
      right.thigh.rotation.z=.106
      left.foot.rotation.y=-.08;right.foot.rotation.y=.66
      for(const l of r.limbs){
        const s=l.side
        l.upper.rotation.x=-.33-.76*f.thrust+(s<0?.63:0)-launch*.41
        l.upper.rotation.z=s*(.36+bend*.67+launch*.61-f.bank*s*.25)
        l.forearm.rotation.x=s<0?.61:.281
        l.hand.rotation.z=-s*.126
      }
      const mount=this.actor.mount
      mount.scale.set(2.4*q,2.08*q,2.01*q)
      mount.position.set(0,-.04,.949)
      mount.rotation.x=-Math.PI/2
      this.actor.root.rotation.order='YXZ'
      this.actor.root.rotation.x=f.pitch*.71
      this.actor.root.rotation.z=-f.bank*.41
      return
    }
    if(c.dodge>0){
      this.state='dodge'
      const v=1-c.dodge/.39,duck=Math.sin(Math.PI*v)**.65
      r.pelvis.position.y-=.314*duck
      r.pelvis.rotation.y=-.79*duck
      r.waist.rotation.x=-.339*duck
      r.chest.rotation.x=-.69*duck
      r.head.rotation.x=.65*duck
      this.leg(left,.512,.02,.325,-.09,duck)
      this.leg(right,-.493,.083,.33,-.69,duck)
      left.upper.rotation.set(.58,-.45,-.45)
      right.upper.rotation.set(-1.42,.33,.51)
      left.forearm.rotation.x=1.22;right.forearm.rotation.x=.19
    } else if(!c.grounded) {
      this.state=c.velocity.y>0?'jump':'fall'
      const q=smooth(2.62,-5.46,c.velocity.y)
      r.pelvis.rotation.y=.24
      r.chest.rotation.y=-.39
      r.chest.rotation.x=-.26+.13*q
      r.head.rotation.x=.137
      left.thigh.rotation.x=1.042-.384*q
      left.shin.rotation.x=-1.21+.46*q
      right.thigh.rotation.x=-.2+.19*q
      right.shin.rotation.x=-.83+.37*q
      left.foot.rotation.x=-.283;right.foot.rotation.x=-.38
      left.upper.rotation.x=-.91;right.upper.rotation.x=.627
      left.upper.rotation.z=-.51-.79*q;right.upper.rotation.z=.433+.92*q
      left.forearm.rotation.x=.54;right.forearm.rotation.x=1.12-.96*q
    } else if(c.land>.005) {
      this.state='landing'
      const k=smooth(0,.267,c.land)
      r.pelvis.position.y-=.174*k
      r.chest.rotation.x-=k*.362
      r.neck.rotation.x+=.21*k
      for(const l of r.limbs) {
        this.leg(l,l.side*.12,0,.212,0,k)
        l.upper.rotation.z+=l.side*.44*k
        l.upper.rotation.x-=.44*k
      }
    }
  }
  private cloth(t:number,dt:number,c?:CharacterController) {
    const r=this.actor.rig,air=c?.flight.active, moving=clamp((c?.speed??0)/9)
    const flow=air?.62+.69*(c?.flight.thrust??0):moving*.81
    const turn=clamp((c?.turnSpeed??0)*.074,-.59,.59)
    this.sway=dampSpring(this.sway,turn,dt,7)
    this.lift=dampSpring(this.lift,flow,dt,6)
    const hip=Math.max(0,r.right.thigh.rotation.x,r.left.thigh.rotation.x)
    this.lean=dampSpring(this.lean,hip,dt,22)
    for(let j=0;j<r.pony.length;j++){
      const b=r.pony[j]
      b.rotation.x=-this.lift*(j===0?.64:.139)+Math.sin(t*3.8-j*.86)*(.041+this.lift*.076)
      b.rotation.z=this.sway*.37+Math.cos(t*2.23-j*.67)*.057
    }
    for(let j=0;j<3;j++){
      r.sash[j].rotation.x=(j===0?.716:.15)*this.lean-.081*this.lift+.08*Math.sin(t*3.53-j)
      r.sash[j].rotation.z=-.223*this.lift-.135+this.sway*.45
      r.apron[j].rotation.x=(j===0?.79:.104)*this.lean+.021*Math.sin(t*4.46-j*.73)
      r.apron[j].rotation.z=this.sway*.18
    }
    for(const l of r.limbs) {
      const s=l.side
      for(let j=0;j<l.ribbon.length;j++){
        l.ribbon[j].rotation.x=-this.lift*(j===0?.736:.287)+Math.cos(t*4.41-j*1.23)*.111
        l.ribbon[j].rotation.z=s*.102+this.sway*.49+Math.sin(t*3.87+j+s)*.116
      }
      for(let j=0;j<l.mantle.length;j++){
        l.mantle[j].rotation.x=-(j===0?.394:j===1?.25:.079)*this.lift+(j===0?-.046:0)+Math.sin(t*3.96-j*.94+s*.4)*.043
        l.mantle[j].rotation.z=s*.023+(j===0?.28:.116)*this.sway+.041*Math.sin(t*3.68-j*.94+s*.53)
      }
      for(let j=0;j<l.skirt.length;j++){
        l.skirt[j].rotation.z=s*(.061+.086*this.lift)+.135*this.sway
        l.skirt[j].rotation.x=-.226*this.lift+Math.sin(3.63*t+j+s*.61)*.043
      }
    }
    this.actor.sheath.rotation.x=2.033-.284*this.lift-.125*Math.sin(t*6.96)*moving
    this.actor.sheath.rotation.y=-.181-.21*flow
  }
  private balanceOnSword(blend:number) {
    const a=this.actor,r=a.rig
    r.left.foot.updateWorldMatrix(true,false)
    r.right.foot.updateWorldMatrix(true,false)
    const inv=this.originInverse.copy(a.root.matrixWorld).invert()
    this.soleL.set(0,-.084,-.036).applyMatrix4(r.left.foot.matrixWorld).applyMatrix4(inv)
    this.soleR.set(0,-.084,-.036).applyMatrix4(r.right.foot.matrixWorld).applyMatrix4(inv)
    const axis=this.along.subVectors(this.soleL,this.soleR)
    axis.y=clamp(axis.y,-.045,.045)
    axis.x=clamp(axis.x,-.18,.18)
    axis.z=Math.min(-.26,axis.z)
    axis.normalize()
    a.mount.position.copy(this.soleL).lerp(this.soleR,.5).addScaledVector(axis,-.974*blend)
    a.mount.position.y-=.034+(1.-blend)*.21
    a.mount.quaternion.setFromUnitVectors(this.up,axis)
  }
  update(dt:number,daylight:number,c?:CharacterController,action?:PoseState) {
    const actor=this.actor,r=actor.rig,root=actor.root
    const t=this.gestureTime+=dt
    this.state='idle'
    actor.relax()
    root.rotation.x=root.rotation.z=0
    if(c) {
      root.position.copy(c.position);root.rotation.y=-c.yaw
      actor.equip(c.flight.active?'flight':action?.drawn?'draw':'rest')
    }
    this.breathing(t+this.idlePhase)
    if(!c)this.idleRole(t+this.idlePhase)
    if(c && c.grounded && !c.dodge && !c.flight.active)this.travel(c,dt)
    if(c)this.special(c)
    if(action && !c?.flight.active && !c?.dodge) {
      poseAction(actor,action)
      if(action.pose!=='free')this.state=action.pose
    }
    actor.grip(action?.drawn?1:c?.sprint?.69:.237)
    if(actor.role==='elder')actor.grip(.92)
    this.cloth(t+this.idlePhase,dt,c)
    if(actor.role==='swordsman'&&this.state==='idle'&&!action?.drawn){
      r.waist.rotation.y-=.103
      r.head.rotation.y+=.122
      r.right.upper.rotation.z=.082+.017*Math.sin(t*2.18)
      r.right.forearm.rotation.x=.285
      restOnHilt(actor)
    }
    if(action?.pose==='death'||action?.pose==='meditate'||action?.pose==='breakthrough'){
      const folded=action.pose==='death'?smooth(.13,.65,action.progress):1
      actor.sheath.rotation.x=1.99-folded*.166
      for(const l of r.limbs) {
        l.skirt[0].rotation.x=-.327*folded
        l.skirt[1].rotation.x=-.34*folded
        l.skirt[0].rotation.z=l.side*.41*folded
        l.skirt[1].rotation.z=l.side*.65*folded
        l.mantle[2].rotation.x=-.728*folded
        l.mantle[3].rotation.x=-.673*folded
      }
    }
    const rate=action && action.pose!=='free'?39:c?.dodge?38:c?.flight.active?16:c?.grounded?25:18
    const alpha=this.first?1:1-Math.exp(-dt*rate)
    for(let j=0;j<r.bones.length;j++){
      const q=r.bones[j].quaternion,prev=this.last[j]
      prev.slerp(q,alpha)
      q.copy(prev)
    }
    r.pelvis.position.copy(this.lastPelvis.lerp(r.pelvis.position,alpha))
    if(c)this.footing.update(r,c,dt,this.stride,c.grounded&&!c.dodge&&!c.flight.active&&(!action||action.pose==='free'))
    if(actor.carry?.parent){
      actor.carry.parent.getWorldQuaternion(this.handSpace).invert()
      actor.carry.quaternion.copy(this.handSpace)
    }
    if(c?.flight.active)this.balanceOnSword(c.flight.blend)
    actor.face.blink(t,action?.pose==='death'||action?.pose==='meditate')
    if(this.talking){
      this.speechTime+=dt
      if(this.speechTime>=this.speechSpan)this.silence()
    }
    actor.light.daylight.value=daylight
    actor.insignia?.update(t,action?.pose==='breakthrough'?1:c?.flight.thrust??0)
    this.first=false
  }
  private idleRole(t:number){
    const r=this.actor.rig,a=this.actor.role,sin=Math.sin(t*1.83)
    if(a==='elder'){
      r.right.upper.rotation.set(.118,.02,.136)
      r.right.forearm.rotation.x=.66+.023*sin
      r.left.upper.rotation.set(-.517,-.14,-.143)
      r.left.forearm.rotation.set(.049,-.063,1.13)
      r.chest.rotation.x=-.094+.009*sin
      r.head.rotation.x=.059+.034*sin
    }else if(a==='apothecary'){
      r.left.upper.rotation.set(.442,-.027,-.041)
      r.left.forearm.rotation.set(1.236+.039*sin,-.2,.251)
      r.left.hand.rotation.set(-.305,.102,.225)
      r.right.upper.rotation.set(.143,.073,.117)
      r.right.forearm.rotation.set(.741,.289,-.177)
      r.head.rotation.z=.042*Math.sin(t*1.171)
    }else if(a==='instructor'){
      r.chest.rotation.y=.11
      r.left.upper.rotation.set(-.463,.03,-.51)
      r.left.forearm.rotation.set(1.028,.04,.986)
      r.right.upper.rotation.set(-.307,-.06,.189)
      r.right.forearm.rotation.x=.455
    }
    if(this.talking){
      const u=this.speechTime
      const strength=smooth(0,.34,u)*smooth(this.speechSpan,this.speechSpan-.47,u)
      const cadence=.51+.32*Math.sin(2.72*u)+.135*Math.sin(6.57*u)
      const phrase=strength*cadence
      r.head.rotation.x+=(-.061-.051*Math.sin(4.73*u))*phrase
      r.head.rotation.y+=.13*Math.sin(2.68*u)*strength
      r.chest.rotation.x-=.047*phrase
      this.actor.face.speak(u,strength*smooth(.09,.49,cadence))
      if(a==='instructor'){
        r.right.upper.rotation.x+=.742*phrase
        r.right.forearm.rotation.x+=1.024*phrase
        r.right.hand.rotation.z+=.496*phrase
      }else if(a==='apothecary'){
        r.right.forearm.rotation.x+=.648*phrase
        r.right.hand.rotation.y-=.36*phrase
      }else{
        r.neck.rotation.x-=.103*phrase
        r.left.upper.rotation.z-=.116*phrase
      }
    }
  }
}
const dampSpring=(v:number,desired:number,dt:number,speed:number)=>v+(desired-v)*(1-Math.exp(-dt*speed))
