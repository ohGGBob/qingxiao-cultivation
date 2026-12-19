import { CombatSystem } from '../combat/CombatSystem'
import { echoes } from '../data/echoes'
import { QuestSystem } from './QuestSystem'
import { CultivationSystem } from '../cultivation/CultivationSystem'
import { fail, ok } from '../cultivation/Inventory'
import { arena } from '../data/places'
import { dist } from '../utils/math'

export interface TrialSave {tier:number,time:number}
export class GuardianTrial {
  state?:TrialSave
  onFinish=(_text:string)=>{}
  constructor(private c:CombatSystem,private q:QuestSystem,private growth:CultivationSystem){}
  get active(){return !!this.state}
  start(tier:number) {
    const {c,q}=this,e=echoes[tier-1]
    if(!e||q.log.stage!==6||q.log.tally.boss<1)return fail('先向顾长老复命')
    if(this.active||c.enemies.fighting||c.body.flight.active||!c.damage.alive)return fail('当前无法启阵')
    if(tier>Math.max(1,this.growth.data.realm))return fail('请提升境界后再来')
    c.endEncounter()
    this.restore({tier,time:0})
    c.body.place(arena.x,arena.z+14)
    c.damage.restore(c.damage.power.maxHp,c.damage.power.maxQi)
    c.cooldown.array=c.cooldown.wave=0
    this.growth.drinkCooldown=0
    this.q.onProgress()
    return ok('回响试炼 · '+e.name)
  }
  restore(s?:TrialSave){
    this.state=s?{...s}:undefined
    const boss=this.c.enemies.boss
    boss.echo=s?echoes[s.tier-1]:undefined
    boss.reset()
    if(!s&&this.q.log.tally.boss)this.dismiss()
  }
  private dismiss(){
    const boss=this.c.enemies.boss
    boss.hp=0;boss.change('death');boss.timer=2
    this.c.lock.locked=undefined
    this.state=undefined
  }
  tick(dt:number) {
    if(!this.state)return
    this.state.time+=dt
    const c=this.c,b=c.body
    if(!c.damage.alive||b.flight.active||dist(b.position,arena)>30){
      this.dismiss()
      c.projectiles.clear();c.array.reset()
      this.q.onProgress()
      if(c.damage.alive)this.onFinish('离开石阵，回响已散')
    }
  }
  complete(){
    if(!this.state)return
    const {tier,time}=this.state,record=this.q.log.timesBest,echo=echoes[tier-1]
    const old=record[tier-1],seconds=Math.max(.1,Math.round(time*10)/10)
    record[tier-1]=old?Math.min(seconds,old):seconds
    this.state=undefined
    if(!old) {
      this.growth.gain(echo.reward)
      this.q.onReward('首破 · '+echo.name,echo.reward)
    }
    this.q.onProgress()
    this.onFinish(echo.name+' · '+seconds.toFixed(1)+' 秒'+(old&&seconds<old?'　新纪录':''))
  }
}
