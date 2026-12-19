import type { Growth } from '../cultivation/CultivationSystem'
import { freshGrowth } from '../cultivation/CultivationSystem'
import { Journal, freshJournal } from '../quests/QuestSystem'
import { itemIds, relics, type Relic } from '../data/items'
import { manuals, realms, roots } from '../data/realms'
import { caches, herbPlots } from '../data/discoveries'
import { places } from '../data/places'
import { vistas } from '../data/vistas'
import { clamp } from '../utils/math'
import { fail, ok, Result } from '../cultivation/Inventory'
import type { TrialSave } from '../quests/GuardianTrial'
import type { FlightRun } from '../quests/LanternRun'
import { lamps } from '../data/lantern'

export type SaveSlot='auto'|'one'|'two'|'three'
export const slots:SaveSlot[]=['auto','one','two','three']
export const slotNames:Record<SaveSlot,string>={auto:'自动存档',one:'存档一',two:'存档二',three:'存档三'}
export interface SavedEnemy {id:number,hp:number,x:number,y:number,z:number,deadTime:number}
export interface Snapshot {
  version:1
  when:number
  playtime:number
  hour:number
  growth:Growth
  journal:Journal
  player:{x:number,y:number,z:number,yaw:number,pitch:number,facing:number,flight:boolean,hp:number,qi:number}
  cooldown:{wave:number,array:number,potion:number}
  enemies:SavedEnemy[]
  trial?:TrialSave
  flightRun?:FlightRun
}
const prefix='qingxiao:cloudreach:v1:'
const bounded=(value:unknown,lo:number,hi:number,fallback:number=lo)=>
  typeof value==='number'&&Number.isFinite(value)?clamp(value,lo,hi):fallback
const whole=(v:unknown,max=10000000)=>Math.floor(bounded(v,0,max))
const setStrings=(arr:unknown,allowed:string[])=>Array.isArray(arr)?[...new Set(arr.filter(s=>allowed.includes(s)))] as string[]:[]
function record(v:unknown):v is Record<string,unknown>{return !!v&&typeof v==='object'&&!Array.isArray(v)}

/** Parse a versioned, allowlisted representation. Corrupt saves never become live objects. */
export function parseSave(raw:string|null):Snapshot|null {
  if(!raw||raw.length>256000)return null
  try {
    const v:unknown=JSON.parse(raw)
    if(!record(v)||v.version!==1 || !record(v.growth)||!record(v.journal)||!record(v.player))return null
    const g=v.growth,j=v.journal,p=v.player
    if(!record(g.bag)||!record(g.ranks)||!record(j.tally)||!record(j.harvestAt) || !Array.isArray(j.opened))return null
    if(![p.x,p.y,p.z,p.hp,p.qi,g.realm,g.stones,g.xp,v.when,v.hour,v.playtime,j.stage].every(t=>typeof t==='number'&&Number.isFinite(t)))return null
    if(!Number.isInteger(g.realm)||!Number.isInteger(j.stage)||Number(p.hp)<=0)return null
    if(Math.abs(Number(p.x))>399.01||Math.abs(Number(p.z))>399.01||Number(p.y)>300||Number(p.y)<-5)return null
    if(Number(g.realm)<0||Number(g.realm)>=realms.length||Number(j.stage)<0||Number(j.stage)>6)return null
    const growth=freshGrowth()
    growth.bag={}
    for(const id of itemIds)if(whole(g.bag[id]))growth.bag[id]=whole(g.bag[id])
    growth.xp=whole(g.xp);growth.stones=whole(g.stones);growth.totalXp=Math.max(growth.xp,whole(g.totalXp))
    growth.affinity=whole(g.affinity,roots.length-1);growth.attuned=g.attuned===true
    growth.realm=whole(g.realm,realms.length-1)
    growth.relic=relics.includes(g.relic as Relic)&&growth.bag[g.relic as Relic]?g.relic as Relic:null
    growth.learned=[0]
    if(Array.isArray(g.learned))for(const i of g.learned)if(Number.isInteger(i)&&manuals[i]&&!growth.learned.includes(i))growth.learned.push(i)
    growth.manual=Number.isInteger(g.manual)&&growth.learned.includes(Number(g.manual))?Number(g.manual):0
    for(const k of ['wave','array','blade'] as const)growth.ranks[k]=Math.max(1,whole(g.ranks[k],growth.realm+2))
    growth.potions=whole(g.potions);growth.brewed=whole(g.brewed)
    const journal=freshJournal()
    journal.stage=whole(j.stage,6);journal.inspected=j.inspected===true
    journal.harvested=whole(j.harvested)
    journal.lessons=whole(j.lessons,2);journal.practiced=whole(j.practiced,3)
    journal.medicine=whole(j.medicine,2)
    journal.opened=setStrings(j.opened,caches.map(c=>c.id))
    // Early v1 builds did not include the non-tradeable bell in this chest.
    if(journal.opened.includes('echo')&&!growth.bag.bell)growth.bag.bell=1
    journal.seen=setStrings(j.seen,vistas.map(c=>c.id))
    journal.explored=setStrings(j.explored,places.map(p=>p.id))
    if(!journal.explored.includes('sect'))journal.explored.unshift('sect')
    if(record(j.pin)&&typeof j.pin.x==='number'&&typeof j.pin.z==='number'){
      const site=j.pin.site
      journal.pin={x:bounded(j.pin.x,-399,399,0),y:bounded(j.pin.y,3.2,258,3.2),z:bounded(j.pin.z,-399,399,0),site:[...places,...vistas].find(p=>p.id===site)?.id}
    }
    if(j.track==='training'&&journal.lessons!==2||j.track==='medicine'&&journal.medicine!==2||j.track==='pin'&&journal.pin)journal.track=j.track
    for(const k of ['wolf','brute','spirit','boss'] as const)journal.tally[k]=whole(j.tally[k])
    if(journal.stage>=5 && !journal.tally.boss)return null
    if(journal.stage>=4&&!journal.inspected||journal.stage>=3&&!journal.tally.wolf||journal.stage>=2&&journal.harvested<3)return null
    const playtime=bounded(v.playtime,0,1e9)
    journal.times=Array.isArray(j.times)?j.times.slice(0,6).map(t=>whole(t,playtime)):[]
    if(Array.isArray(j.timesBest))for(let i=0;i<4;i++)journal.timesBest[i]=bounded(j.timesBest[i],0,36000)
    journal.lampTime=bounded(j.lampTime,0,1e9)
    let trial:TrialSave|undefined
    if(p.flight!==true&&journal.stage===6&&record(v.trial)&&Number.isInteger(v.trial.tier)&&Number(v.trial.tier)>=1&&Number(v.trial.tier)<=Math.max(1,growth.realm)){
      trial={tier:Number(v.trial.tier),time:bounded(v.trial.time,0,36000)}
    }
    let flightRun:FlightRun|undefined
    if(p.flight===true&&record(v.flightRun)&&Number.isInteger(v.flightRun.gate)
       &&Number(v.flightRun.gate)>=0&&Number(v.flightRun.gate)<lamps.length){
      flightRun={gate:Number(v.flightRun.gate),time:bounded(v.flightRun.time,0,playtime)}
    }
    for(let i=0;i<herbPlots.length;i++){
      const key='herb'+i,t=bounded(j.harvestAt[key],0,playtime+480)
      if(t>playtime)journal.harvestAt[key]=t
    }
    const cooldown=record(v.cooldown)?v.cooldown:{}
    const enemies:SavedEnemy[]=[]
    if(Array.isArray(v.enemies))for(const e of v.enemies.slice(0,100)){
      if(!record(e)||!Number.isInteger(e.id)||typeof e.hp!=='number')continue
      enemies.push({id:whole(e.id,99),hp:bounded(e.hp,0,9999),x:bounded(e.x,-399,399,0),y:bounded(e.y,2,260),z:bounded(e.z,-399,399,121),deadTime:bounded(e.deadTime,0,999)})
    }
    return {version:1,when:bounded(v.when,1,9e15),playtime,hour:bounded(v.hour,0,23.99999,9),growth,journal,enemies,trial,flightRun,
      player:{x:bounded(p.x,-399,399,0),y:bounded(p.y,3.2,258,29),z:bounded(p.z,-399,399,121),yaw:bounded(p.yaw,-1e6,1e6,0),
        pitch:bounded(p.pitch,-.94,1.28,.155),facing:bounded(p.facing,-1e6,1e6,0),flight:p.flight===true,hp:bounded(p.hp,1,10000),qi:bounded(p.qi,0,1000)},
      cooldown:{wave:bounded(cooldown.wave,0,3.25),array:bounded(cooldown.array,0,14.8),potion:bounded(cooldown.potion,0,2.5)}}
  } catch {return null}
}
export class SaveStore {
  error=''
  constructor(private storage:()=>Storage=()=>window.localStorage) {}
  read(slot:SaveSlot):Snapshot|null {
    try{
      const s=this.storage(),key=prefix+slot
      const raw=s.getItem(key),saved=parseSave(raw)
      if(saved)return saved
      const backup=parseSave(s.getItem(key+':backup'))
      if(raw)this.error=backup?'已从备份恢复存档':'存档不完整，无法读取'
      return backup
    }catch{this.error='浏览器阻止读取本地存档';return null}
  }
  latest() {
    return slots.map(s=>this.read(s)).filter((v):v is Snapshot=>v!==null).sort((a,b)=>b.when-a.when)[0]??null
  }
  serialize(snapshot:Snapshot) {
    const clean=parseSave(JSON.stringify(snapshot))
    if(!clean)throw new Error('存档校验失败')
    return JSON.stringify(clean,null,2)
  }
  write(slot:SaveSlot,snapshot:Snapshot):Result {
    const raw=JSON.stringify(snapshot)
    if(!parseSave(raw))return fail('进度校验失败，保留上一份存档')
    try{
      const s=this.storage(),key=prefix+slot,previous=s.getItem(key)
      if(previous&&parseSave(previous))s.setItem(key+':backup',previous)
      s.setItem(key,raw)
      if(s.getItem(key)!==raw)throw new Error('verify')
      this.error=''
      return ok('已保存至'+slotNames[slot])
    }catch{
      this.error='存档失败，请检查浏览器的本地存储权限与剩余空间'
      return fail(this.error)
    }
  }
}
