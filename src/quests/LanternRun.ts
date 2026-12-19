import { Vector3 } from 'three'
import type { CombatSystem } from '../combat/CombatSystem'
import type { Input } from '../core/Input'
import type { CultivationSystem } from '../cultivation/CultivationSystem'
import { fail, ok } from '../cultivation/Inventory'
import { lampRadius, lamps, lampReward, startPad } from '../data/lantern'
import { clamp, damp, dist, steer, yawTo } from '../utils/math'
import type { QuestSystem } from './QuestSystem'

export interface FlightRun {gate:number,time:number}
export const lampFrames=lamps.map((gate,k)=>{
  const previous=lamps[k-1]?.position??startPad
  const direction=gate.position.clone().sub(previous).normalize()
  return {gate,direction}
})

export class LanternRun {
  state?:FlightRun
  private previous=new Vector3()
  private rel=new Vector3()
  private delta=new Vector3()
  onPass=(_index:number,_done:boolean,_best:boolean,_time:number)=>{}
  onLeave=()=>{}
  get target(){return this.state?lamps[this.state.gate]:undefined}
  constructor(private c:CombatSystem,private q:QuestSystem,private growth:CultivationSystem,private input:Input) {}
  start(){
    const {body:b,damage,enemies}=this.c
    if(this.state||!b.grounded||enemies.fighting||!damage.alive)return fail('请先脱战并落地')
    this.c.endEncounter()
    b.place(startPad.x,startPad.z)
    this.input.yaw=0;this.input.pitch=-.24
    b.flight.toggle()
    if(!b.flight.active)return fail('起点上方受阻')
    this.restore({gate:0,time:0})
    this.q.onProgress()
    return ok('送灯上望月台 · 按住 T 对准前方灯门')
  }
  restore(s?:FlightRun){
    this.state=s?{...s}:undefined
    this.previous.copy(this.c.body.position)
  }
  // Optional camera assistance only. Forward speed and climb remain player inputs.
  aim(dt:number){
    const target=this.target?.position,i=this.input
    if(!target||!i.heldKey('KeyT'))return
    const p=this.c.body.position
    i.yaw=steer(i.yaw,yawTo(p,target),6.2,dt)
    i.pitch=damp(i.pitch,clamp(-Math.atan2(target.y-p.y,dist(p,target)+6)*.76,-.65,.72),5.4,dt)
  }
  tick(dt:number) {
    const s=this.state
    if(!s)return
    const {c}=this,p=c.body.position
    if(this.input.pressed('KeyX')||!c.body.flight.active||!c.damage.alive){
      this.restore()
      this.onLeave()
      this.q.onProgress()
      return
    }
    s.time+=dt
    const {gate,direction}=lampFrames[s.gate]
    // Swept crossing of a disc with a narrow depth tolerance, both ways.
    // A player who misses a gate can circle back without restarting.
    const r=this.rel.copy(this.previous).sub(gate.position)
    const d=this.delta.copy(p).sub(this.previous)
    const a=r.dot(direction),v=d.dot(direction)
    this.previous.copy(p)
    const t=Math.abs(v)<1e-6?1:clamp(-a/v)
    const axial=a+t*v
    if(Math.abs(axial)>1.48)return
    r.addScaledVector(d,t).addScaledVector(direction,-axial)
    if(r.lengthSq()>lampRadius*lampRadius)return
    const passed=s.gate++
    const done=s.gate===lamps.length,old=this.q.log.lampTime
    const result=Math.max(.1,Math.round(s.time*10)/10)
    if(done) {
      this.state=undefined
      this.q.log.lampTime=old?Math.min(old,result):result
      if(!old){
        this.growth.gain(lampReward)
        this.q.onReward('首送长明灯',lampReward)
      }
    }
    this.onPass(passed,done,old>0&&result<old,result)
    this.q.onProgress()
  }
}
