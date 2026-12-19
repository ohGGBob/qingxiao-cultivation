import { Vector3 } from 'three'
import type { Physics } from '../core/Physics'
import { clamp, dist, lerp, smooth, steer, yawTo } from '../utils/math'
import { visible } from '../combat/TargetLock'
import { WATER_Y } from '../data/places'
import { Enemy } from './Enemy'
import { bossPlan, moves } from './Boss'

export interface EnemyBrainEvents {
  warn:(enemy:Enemy)=>void
  strike:(enemy:Enemy)=>void
  alert:(enemy:Enemy)=>void
}
export class EnemyAI {

  constructor(private physics:Physics,private events:EnemyBrainEvents) {}
  private move(e:Enemy,yaw:number,speed:number,dt:number) {
    const p=e.pos,x=p.x,z=p.z
    const step=dt*speed
    let dx=Math.sin(yaw)*step,dz=-Math.cos(yaw)*step
    const h=this.physics.terrain(x+dx,z+dz)
    if(h<WATER_Y-.42&&e.kind!=='spirit') {
      if (!e.aggro)e.change('idle')
      return
    }
    const r=e.spec.radius*.62
    this.physics.move(p,dx,dz,r,e.spec.height*.91,true)
    if(distTo(x,z,p)<step*.24 && speed>0) {
      const aside=(e.id%2?1:-1)*1.18
      dx=Math.sin(yaw+aside)*step;dz=-Math.cos(yaw+aside)*step
      this.physics.move(p,dx,dz,r,e.spec.height*.91,true)
    }
    const floor=this.physics.ground(p.x,p.z,p.y+.47)
    if(p.y-floor>.91&&e.kind!=='spirit'){p.x=x;p.z=z;return}
    p.y=Math.max(WATER_Y-.13,floor)
    e.speed=distTo(x,z,p)/dt
    e.stride+=Math.min(e.speed,12)*dt*(e.kind==='wolf'?3.92:e.boss?1.62:2.45)
  }
  private attack(e:Enemy,p:Vector3,dt:number) {
    const duration=e.windup
    e.progress=clamp(e.timer/duration)
    const t=e.progress
    if(!e.crossed) {
      if(t<.38 && e.move!=='leap')e.yaw=steer(e.yaw,yawTo(e.pos,p),9,dt)
      if(e.move==='leap'&&t>.31) {
        const f=smooth(.31,1,t)
        e.pos.x=lerp(e.jumpStart.x,e.target.x,f)
        e.pos.z=lerp(e.jumpStart.z,e.target.z,f)
        e.pos.y=this.physics.ground(e.pos.x,e.pos.z,e.home.y+1.3)
      }
      if(e.move==='bite'&&t>.66)this.move(e,e.yaw,6.85,dt)
      if(e.move==='maul'&&t>.79)this.move(e,e.yaw,3.87,dt)
      if(e.timer>=duration) {
        e.crossed=true
        this.events.strike(e)
      }
    } else {
      e.progress=1+(e.timer-duration)/e.recovery
      if(e.timer>=duration+e.recovery){
        e.cooldown=e.kind==='spirit'?.499:e.kind==='wolf'?.227:.125
        e.change('chase')
      }
    }
  }
  update(e:Enemy,player:Vector3,alive:boolean,dt:number) {
    const p=e.pos
    const d=dist(p,player),homeDist=dist(p,e.home)
    e.active=d<78 || e.aggro || e.state==='retreat'
    e.timer+=dt
    e.lastHit+=dt
    e.flash=Math.max(0,e.flash-dt)
    if(!e.alive) {
      if(!e.boss&&e.timer>e.spec.respawn&&d>16)e.reset()
      return
    }
    if(!e.active)return
    e.stun=Math.max(0,e.stun-dt)
    e.cooldown=Math.max(0,e.cooldown-dt)
    const vertical=Math.abs(p.y-player.y)
    const flying=vertical>(e.kind==='spirit'?9:e.boss?6:3.64)
    const out=!alive || homeDist>e.spec.leash || d>e.spec.leash+4 || (flying && e.lastHit>3.78)
    const speed=e.spec.speed*(e.rage?1.31:1)
    e.speed=0
    if(e.force.lengthSq()>.0004) {
      this.physics.move(p,e.force.x*dt,e.force.z*dt,e.spec.radius*.65,e.spec.height,true)
      e.force.multiplyScalar(Math.exp(-dt*8.13))
    }
    if(e.aggro && out && e.state!=='attack')e.change('retreat')
    if(e.enraging && (e.state!=='attack'||e.crossed)) {
      e.rage=true;e.enraging=false;e.startAttack('enrage',player)
      this.events.warn(e)
    }
    switch(e.state) {
      case 'idle':
      case 'patrol': {
        if(alive && d<e.spec.detect && !flying && visible(this.physics,p,player,e.spec.height*.71,1.24)) {
          e.change('detect');this.events.alert(e)
          break
        }
        if(e.boss)break
        if (e.state==='idle'&&e.timer>e.wait) {
          const a=e.id*7.72+e.pursuit++*2.39
          const radius=2.25+Math.abs(Math.sin(e.pursuit*3.53))*3.78
          e.target.copy(e.home)
          e.target.x+=Math.sin(a)*radius;e.target.z+=Math.cos(a)*radius
          e.change('patrol')
        } else if(e.state==='patrol') {
          e.yaw=steer(e.yaw,yawTo(p,e.target),3.84,dt)
          this.move(e,e.yaw,speed*.244,dt)
          if(dist(e.target,p)<.43||e.timer>5.7)e.change('idle')
        }
        break
      }
      case 'detect':
        e.yaw=steer(e.yaw,yawTo(p,player),10,dt)
        if(e.timer>(e.boss?.72:.38))e.change('chase')
        break
      case 'chase': {
        const heading=yawTo(p,player)
        e.yaw=steer(e.yaw,heading,9.61,dt)
        const caster=e.kind==='spirit'
        if(caster && d<6.28 && e.timer<1.66){
          this.move(e,heading+Math.PI+.41,speed,dt);break
        }
        const move=e.boss?bossPlan(e.index,d,e.rage):caster?'throw':e.kind==='wolf'?'bite':(e.index%3===1?'swing':'maul')
        const reach=moves[move].reach
        const canReach=(caster?d<15.21:d<reach*.919+e.spec.radius*.31)
        if(!e.cooldown && canReach && !flying && vertical<(caster?8:e.boss?3.41:1.89)
          && visible(this.physics,p,player,Math.min(2.4,e.spec.height*.67),.95)) {
          e.startAttack(move,player)
          if(move==='leap') {
            // Land short of the target so the impact has a direction and the
            // lock camera stays on the approach side of the combatants.
            const t=clamp((d-2.46)/Math.max(.01,d),0,12.17/Math.max(.01,d))
            e.target.copy(p).lerp(player,t)
            const fromHome=dist(e.target,e.home)
            if(fromHome>17.86)e.target.lerp(e.home,1-17.86/fromHome)
            e.target.y=this.physics.ground(e.target.x,e.target.z,e.home.y+1.3)
          }
          this.events.warn(e)
        } else if (!canReach && d>1.1){
          this.move(e,e.yaw,speed,dt)
        } else if (d<e.spec.radius+.62)this.move(e,heading+Math.PI,speed*.52,dt)
        else if(caster && !flying)this.move(e,heading+Math.PI*.5,speed*.54,dt)
        break
      }
      case 'attack':
        this.attack(e,player,dt)
        break
      case 'hurt':
        if(e.timer>(e.kind==='brute'?.245:.307))e.change('chase')
        break
      case 'retreat':
        e.yaw=steer(e.yaw,yawTo(p,e.home),7.44,dt)
        this.move(e,e.yaw,speed*.91,dt)
        if(homeDist<.87 || e.timer>9.3)e.reset()
        break
    }
  }
}
const distTo=(x:number,z:number,p:Vector3)=>Math.hypot(x-p.x,z-p.z)
