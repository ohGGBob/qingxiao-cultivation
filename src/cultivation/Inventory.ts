import { Bundle, Item, itemIds, items, Relic, details, formulae, Pill, bundleString } from '../data/items'

export interface Result {ok:boolean,text:string}
export const ok=(text:string):Result=>({ok:true,text})
export const fail=(text:string):Result=>({ok:false,text})
export interface Pack {
  bag:Bundle
  stones:number
  relic:Relic|null
}
export function firstPack():Pack {
  return {bag:{health:3,mana:2},stones:32,relic:null}
}
export class Inventory {
  constructor(readonly data:Pack) {}
  count(id:Item) {return this.data.bag[id]??0}
  add(id:Item,n=1){
    if(n<=0||!Number.isInteger(n))return
    this.data.bag[id]=this.count(id)+n
  }
  give(b:Bundle){for(const id of itemIds)if(b[id])this.add(id,b[id])}
  need(materials:Bundle) {
    const missing:Bundle={}
    for (const id of itemIds) {
      const n=(materials[id]??0)-this.count(id)
      if(n>0)missing[id]=n
    }
    return missing
  }
  spend(cost:number,materials:Bundle={}):Result {
    if(!Number.isInteger(cost)||cost<0)return fail('数量无效')
    if(this.data.stones<cost)return fail('尚缺 '+(cost-this.data.stones)+' 枚灵石')
    const lack=bundleString(this.need(materials))
    if(lack)return fail('尚缺 '+lack)
    for(const id of itemIds) {
      const n=materials[id]??0
      if(!Number.isInteger(n)||n<0)return fail('材料数量无效')
    }
    this.data.stones-=cost
    for(const id of itemIds) {
      if(materials[id])this.data.bag[id]=this.count(id)-materials[id]!
    }
    return ok('已扣除')
  }
  trade(id:Item,mode:'buy'|'sell',n=1) {
    if(!Number.isInteger(n)||n<1||n>99)return fail('请选择 1 至 99 件物品')
    const item=details(id)
    if(mode==='buy'&&item.price){
      const res=this.spend(item.price*n)
      if(!res.ok)return res
      this.add(id,n)
      return ok('购得 '+item.name+' × '+n)
    }
    if(mode==='sell'&&item.sell){
      const res=this.spend(0,{[id]:n})
      if(!res.ok)return res
      this.data.stones+=item.sell*n
      return ok('售出 '+item.name+'，灵石 +'+item.sell*n)
    }
    return fail('此物不可交易')
  }
  brew(id:Pill) {
    const formula=formulae[id]
    const result=this.spend(formula.cost,formula.materials)
    if(!result.ok)return result
    this.add(id,formula.yield)
    return ok('丹成 · '+items[id].name+' × '+formula.yield)
  }
  equip(id:Relic) {
    if(!this.count(id))return fail('尚未获得此法宝')
    this.data.relic=this.data.relic===id?null:id
    return ok((this.data.relic?'已佩戴 ':'已卸下 ')+items[id].name)
  }
}
