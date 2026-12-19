import * as T from 'three'
import { DamageSystem } from '../combat/DamageSystem'
import { CharacterModel } from '../characters/CharacterModel'
import { Technique, Power, skills } from '../data/skills'
import { manuals, realms, roots } from '../data/realms'
import { fail, firstPack, Inventory, ok, Pack, Result } from './Inventory'
import { Item, items, Medicine, Relic, Rewards, Pill, rewardString } from '../data/items'
import { clamp } from '../utils/math'

export interface Growth extends Pack {
  xp:number
  totalXp:number
  realm:number
  affinity:number
  attuned:boolean
  learned:number[]
  manual:number
  ranks:Record<Technique,number>
  potions:number
  brewed:number
}
export function freshGrowth():Growth {
  return {...firstPack(),xp:0,totalXp:0,realm:0,affinity:0,attuned:false,learned:[0],manual:0,ranks:{blade:1,wave:1,array:1},potions:0,brewed:0}
}
export class CultivationSystem {
  readonly pack:Inventory
  drinkCooldown=0
  onChange=()=>{}
  onBreakthrough=(_old:number,_now:number)=>{}
  constructor(readonly data:Growth,private damage:DamageSystem,private actor:CharacterModel) {
    this.pack=new Inventory(data)
    this.refresh(true)
  }
  get realm(){return realms[this.data.realm]}
  get next(){return realms[this.data.realm+1] as typeof realms[number]|undefined}
  get root(){return roots[this.data.affinity]}
  get percent(){return this.realm.gate?clamp(this.data.xp/this.realm.gate.xp):1}
  get power(){return this.damage.power}
  derive():Power {
    const {data:d,realm:r}=this
    const m=d.manual,k=d.relic,water=d.affinity===0,metal=d.affinity===1,wood=d.affinity===2
    const scale=d.realm===4?1.2:1
    return {
      realm:d.realm,
      maxHp:r.hp+(wood?48:0)+(m===0?12:0)+(k==='amulet'?36:k==='mirror'?50:0),
      maxQi:r.qi+(m===0?10:0)+(k==='bell'?24:0),
      attack:r.attack+(metal?5:0)+(k==='pendant'?12:k==='mirror'?10:0),
      guard:r.guard+(wood?.04:0)+(k==='amulet'?.04:0),
      regen:r.regen+(water?1.5:0)+(m===2?3:0)+(k==='bell'?2.5:0),
      crit:.09+(metal?.05:0)+(m===3?.08:0)+(k==='pendant'?.08:0),
      speed:r.speed*(m===1?1.08:1),
      bladeScale:(1+.153*(d.ranks.blade-1))*(m===1?1.22:1)*scale,
      waveScale:(1+.17*(d.ranks.wave-1))*(water?1.12:1)*scale,
      arrayScale:(1+.144*(d.ranks.array-1))*(m===3?1.28:1)*scale,
      cooldown:(m===2?.88:1)*(d.realm>=3?.84:1),
      lifesteal:(d.realm>=2?.03:0)+(k==='mirror'?.04:0),
      extraSwords:[0,2,2,4,8][d.realm]
    }
  }
  refresh(full=false) {
    const p=this.derive(),d=this.data
    const before=this.damage.power
    const hp=this.damage.hp/Math.max(1,before.maxHp),qi=this.damage.qi/Math.max(1,before.maxQi)
    this.damage.stats(p,full)
    if(!full){
      this.damage.hp=hp*p.maxHp
      this.damage.qi=qi*p.maxQi
    }
    this.actor.light.glow.value.setHex(this.realm.color)
    this.actor.light.rim.value=.137+d.realm*.071
    this.actor.insignia?.set(d.realm)
    if(this.actor.blade) {
      this.actor.blade.material.emissive.setHex(this.realm.color)
      this.actor.blade.material.emissiveIntensity=d.realm*.079
      this.actor.mount.material.emissive.setHex(this.realm.color)
      this.actor.mount.material.emissiveIntensity=d.realm*.148
    }
    this.actor.charm.visible=d.relic!==null
    const gem=this.actor.charm.children[0] as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>
    gem.material.emissive.setHex(d.relic==='mirror'?0xd87940:d.relic==='pendant'?0xa194fe:0x42c9e4)
    gem.material.emissiveIntensity=.7
  }
  private changed(result:Result,stats=false,full=false) {
    if(result.ok){
      if(stats)this.refresh(full)
      this.onChange()
    }
    return result
  }
  gain(reward:Rewards) {
    const d=this.data
    if(reward.xp){d.xp+=reward.xp;d.totalXp+=reward.xp}
    if(reward.items)this.pack.give(reward.items)
    d.stones+=reward.stones??0
    this.onChange()
    return rewardString(reward)
  }
  missing() {
    const g=this.realm.gate,d=this.data
    if(!g)return ['已至化神']
    const lack=[]
    if(d.xp<g.xp)lack.push('修为 '+(g.xp-d.xp))
    if(d.stones<g.stones)lack.push('灵石 '+(g.stones-d.stones))
    if(!this.pack.count(g.pill))lack.push(items[g.pill].name+' × 1')
    return lack
  }
  breakthrough():Result {
    const g=this.realm.gate,d=this.data
    if(!g)return fail('已至化神')
    const missing=this.missing()
    if(missing.length)return fail('尚缺 '+missing.join('、'))
    const transaction=this.pack.spend(g.stones,{[g.pill]:1})
    if(!transaction.ok)return transaction
    d.xp-=g.xp
    d.realm++
    const result=this.changed(ok('破境成功 · '+this.realm.name),true,true)
    this.onBreakthrough(d.realm-1,d.realm)
    return result
  }
  attune(affinity:number) {
    const d=this.data
    if(!roots[affinity])return fail('未识别的灵根')
    if(d.affinity===affinity&&d.attuned)return fail('已感应此灵根')
    const result=this.pack.spend(d.attuned?24:0)
    if(!result.ok)return result
    d.affinity=affinity;d.attuned=true
    return this.changed(ok('已感应 '+this.root.name),true)
  }
  study(i:number) {
    const d=this.data,manual=manuals[i]
    if(!manual)return fail('未收录此功法')
    if(!d.learned.includes(i)){
      if(!('book' in manual))return fail('尚无功法残卷')
      const result=this.pack.spend(0,{[manual.book]:1})
      if(!result.ok)return fail('需要 '+items[manual.book].name)
      d.learned.push(i)
    }
    d.manual=i
    return this.changed(ok('运转 '+manual.name),true)
  }
  rankCost(id:Technique) {
    const level=this.data.ranks[id]
    return {xp:level*23+(id==='array'?12:0),stones:level*9+(id==='array'?6:0),cap:Math.min(6,this.data.realm+2)}
  }
  upgrade(id:Technique) {
    const d=this.data,level=d.ranks[id],cost=this.rankCost(id)
    if(level>=cost.cap)return fail(level===6?'已臻圆满':'请先提升境界')
    if(d.xp<cost.xp)return fail('尚缺修为 '+(cost.xp-d.xp))
    const result=this.pack.spend(cost.stones)
    if(!result.ok)return result
    d.xp-=cost.xp
    d.ranks[id]++
    return this.changed(ok(skills[id].name+' 提升到第 '+d.ranks[id]+' 重'),true)
  }
  trade(id:Item,mode:'buy'|'sell',n=1) {
    return this.changed(this.pack.trade(id,mode,n))
  }
  brew(id:Pill) {
    const result=this.pack.brew(id)
    if(result.ok)this.data.brewed++
    return this.changed(result)
  }
  equip(id:Relic) {
    return this.changed(this.pack.equip(id),true)
  }
  drink(id:Medicine) {
    if(!this.damage.alive)return fail('请先回到宗门')
    if(this.drinkCooldown>0)return fail('丹力未散，稍后再服')
    const h=this.damage,health=id==='health'
    if(health?h.hp>=h.power.maxHp-.001:h.qi>=h.power.maxQi-.001)return fail(health?'气血已满':'灵力已满')
    const result=this.pack.spend(0,{[id]:1})
    if(!result.ok)return result
    h.restore(health?Math.ceil(h.power.maxHp*.45):0,health?0:55)
    this.drinkCooldown=2.5;this.data.potions++
    return this.changed(ok('服下 '+items[id].name))
  }
  update(dt:number) {this.drinkCooldown=Math.max(0,this.drinkCooldown-dt)}
}
