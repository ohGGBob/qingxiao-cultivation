import { Species, creatures } from '../data/enemies'
import { Item, Rewards, rewardString } from '../data/items'
import { mainStory, sideStories, storyRewards,questName } from '../data/quests'
import { CultivationSystem } from '../cultivation/CultivationSystem'
import { Result, fail, ok } from '../cultivation/Inventory'
import { Attack } from '../data/skills'
import { XZ } from '../utils/math'
import { Vista, allVistasReward, vistas } from '../data/vistas'

export type Tracking='main'|'training'|'medicine'|'pin'
export interface Waypoint {x:number,y:number,z:number,site?:string}
export interface Journal {
  stage:number
  harvested:number
  tally:Record<Species,number>
  inspected:boolean
  lessons:number
  practiced:number
  medicine:number
  explored:string[]
  opened:string[]
  seen:string[]
  harvestAt:Record<string,number>
  times:number[]
  timesBest:number[]
  lampTime:number
  track:Tracking
  pin?:Waypoint
}
export function freshJournal():Journal {
  return {stage:0,harvested:0,tally:{wolf:0,brute:0,spirit:0,boss:0},inspected:false,lessons:0,practiced:0,medicine:0,
    explored:['sect'],opened:[],seen:[],harvestAt:{},times:[],timesBest:[0,0,0,0],lampTime:0,track:'main',pin:undefined}
}
export class QuestSystem {
  onStage=(_stage:number,_reward:Rewards)=>{}
  onReward=(_name:string,_reward:Rewards)=>{}
  onProgress=()=>{}
  constructor(readonly log:Journal,private cultivation:CultivationSystem,private elapsed:()=>number){}
  get chapter(){return mainStory[this.log.stage]}
  get label() {
    return this.chapter.goal+(this.log.stage===1?'　'+Math.min(3,this.log.harvested)+'/3':'')
  }
  get objectiveName(){
    const j=this.log
    if(j.track==='pin')return '舆图标记'
    if(j.track==='training')return sideStories[0].name
    if(j.track==='medicine')return sideStories[1].name
    return questName
  }
  get instruction(){
    const j=this.log
    if(j.track==='training'){
      if(!j.lessons)return '向周师兄请教剑术'
      if(this.lessonReady)return '回报周师兄'
      if(!(j.practiced&1))return '演武场长按左键或 K 打出第三式'
      return '在演武场按 E 使出剑气斩'
    }
    if(j.track==='medicine'){
      if(!j.medicine)return '前往丹霞阁找林清漪'
      if(this.medicineReady)return '交付一枚回春丹'
      return '向林清漪购药，在炼丹页开炉'
    }
    if(j.track==='pin'&&j.pin)return '前往标记点　'+Math.round(j.pin.x)+'，'+Math.round(j.pin.z)
    return this.label
  }
  follow(t:Tracking) {
    if(t==='pin'&&!this.log.pin)return
    this.log.track=t
    this.onProgress()
  }
  mark(point?:Waypoint){
    this.log.pin=point
    if(point)this.log.track='pin'
    else if(this.log.track==='pin')this.log.track='main'
    this.onProgress()
  }
  private record(stage:number) {
    this.log.stage=stage
    this.log.times[stage-1]=Math.floor(this.elapsed())
    const reward=storyRewards[stage]
    this.cultivation.gain(reward)
    this.onStage(stage,reward)
    this.onProgress()
  }
  /** Historical evidence survives crafting and open exploration before meeting the elder. */
  private check() {
    const j=this.log
    if(j.stage===1 && j.harvested>=3)this.record(2)
    if(j.stage===2 && j.tally.wolf>0)this.record(3)
    if(j.stage===3 && j.inspected)this.record(4)
    if(j.stage===4 && j.tally.boss>0)this.record(5)
  }
  accept(){
    if(this.log.stage!==0)return fail('已经领命')
    this.log.track='main'
    this.record(1);this.check()
    return ok('已接取 · 青岚山异动')
  }
  report(){
    if(this.log.stage!==5)return fail('尚未到复命时刻')
    this.log.track='main'
    this.record(6)
    return ok('青岚山异动 · 功成')
  }
  inspect(){
    if(this.log.inspected)return fail('已读过碑文')
    this.log.inspected=true
    this.check();this.onProgress()
    return ok('石碑铭文已记入游历录')
  }
  collect(id:string,item:Item,respawn:number) {
    if((this.log.harvestAt[id]??0)>this.elapsed())return fail('灵植尚未长成')
    this.log.harvestAt[id]=this.elapsed()+respawn
    if(item==='dew')this.log.harvested++
    const reward:Rewards={items:{[item]:1},xp:item==='dew'?14:item==='orchid'?33:20}
    this.cultivation.gain(reward)
    this.onReward('采集',reward);this.check();this.onProgress()
    return ok(rewardString(reward))
  }
  slain(kind:Species) {
    const j=this.log
    if(kind==='boss'&&j.tally.boss>0)return
    const spec=creatures[kind]
    j.tally[kind]++
    const reward:Rewards={xp:spec.xp,stones:spec.coins,items:kind==='wolf'?{fang:1}:kind==='spirit'?{fire:1}:kind==='brute'?{bone:1}:{mirror:1,heart:1,jade:2}}
    this.cultivation.gain(reward)
    this.onReward('击败'+spec.name,reward)
    this.check();this.onProgress()
  }
  open(id:string,reward:Rewards) {
    if(this.log.opened.includes(id))return fail('此处已探明')
    this.log.opened.push(id);this.cultivation.gain(reward)
    this.onReward('开启宝匣',reward);this.onProgress()
    return ok(rewardString(reward))
  }
  observe(site:Vista) {
    if(this.log.seen.includes(site.id))return fail('碑文已收录')
    this.log.seen.push(site.id)
    this.cultivation.gain(site.reward)
    this.onReward(site.name,site.reward)
    if(this.log.seen.length===vistas.length){
      this.cultivation.gain(allVistasReward)
      this.onReward('云岫四景 · 集齐',allVistasReward)
    }
    if(this.log.pin?.site===site.id)this.mark()
    this.onProgress()
    return ok('山志已记入游历录')
  }
  signUp(which:0|1) {
    if(which===0){
      if(this.log.lessons!==0)return fail('已领取修习')
      this.log.lessons=1
    } else {
      if(this.log.medicine!==0)return fail('已领取委托')
      this.log.medicine=1
    }
    this.follow(which===0?'training':'medicine')
    return ok('接取 · '+sideStories[which].name)
  }
  train(attack:Attack,p:XZ) {
    if(this.log.lessons!==1 || Math.abs(p.x)>17.61 || Math.abs(p.z-127.51)>11.56)return
    const learned=this.log.practiced
    if(attack==='cut3')this.log.practiced|=1
    if(attack==='wave')this.log.practiced|=2
    if(this.log.practiced!==learned)this.onProgress()
  }
  get lessonReady(){return this.log.lessons===1&&this.log.practiced===3}
  get medicineReady(){return this.log.medicine===1&&this.cultivation.data.brewed>0&&this.cultivation.pack.count('health')>0}
  submit(which:0|1):Result {
    if(which===0) {
      if(!this.lessonReady)return fail('请在演武场完成两式')
      this.log.lessons=2
    } else {
      if(!this.medicineReady)return fail('请先炼丹，备好一枚回春丹')
      const res=this.cultivation.pack.spend(0,{health:1})
      if(!res.ok)return res
      this.log.medicine=2
    }
    const side=sideStories[which]
    if(this.log.track===(which===0?'training':'medicine'))this.log.track='main'
    this.cultivation.gain(side.reward)
    this.onReward(side.name,side.reward);this.onProgress()
    return ok('完成 · '+side.name)
  }
  discover(id:string) {
    if(this.log.explored.includes(id))return false
    this.log.explored.push(id)
    this.onProgress()
    return true
  }
}
