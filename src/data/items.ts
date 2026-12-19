export type Category='灵植'|'材料'|'丹药'|'法宝'|'功法'|'信物'
export interface ItemData {
  name:string
  group:Category
  detail:string
  rank:1|2|3|4
  price?:number
  sell?:number
}
export const items={
  dew:{name:'凝露草',group:'灵植',detail:'竹谷水脉滋养的双生叶。可炼制回春丹与筑基丹。',rank:1,price:7,sell:3},
  lotus:{name:'照月莲',group:'灵植',detail:'生在照心湖浅滩，入丹可调和灵息。',rank:2,price:14,sell:6},
  orchid:{name:'星髓兰',group:'灵植',detail:'云上浮山、断剑崖与古迹深处的紫色兰草。',rank:3,price:42,sell:18},
  fang:{name:'青纹狼牙',group:'材料',detail:'可作筑基丹的药引。击败青纹狼可得。',rank:1,price:16,sell:7},
  bone:{name:'赤魈骨',group:'材料',detail:'山魈的赤色骨片，炼制凝金丹所需。',rank:2,price:25,sell:12},
  fire:{name:'幽火精魄',group:'材料',detail:'击败幽火灵体后凝结的精魄，可炼丹、参悟功法。',rank:2,price:24,sell:11},
  jade:{name:'玄玉',group:'材料',detail:'多见于剑冢、天阙与遗迹。可炼制元婴与化神所需的灵丹。',rank:3,price:54,sell:24},
  heart:{name:'裂山妖核',group:'信物',detail:'妖猿胸前那枚破碎的镇印，内里刻着青岚宗的旧徽。',rank:4},
  health:{name:'回春丹',group:'丹药',detail:'立即恢复 45% 气血。探索或战斗中可按 1 服用。',rank:1,price:12,sell:5},
  mana:{name:'清心丹',group:'丹药',detail:'立即恢复 55 点灵力。探索或战斗中可按 2 服用。',rank:1,price:14,sell:6},
  foundation:{name:'筑基丹',group:'丹药',detail:'突破至筑基期时消耗，由凝露草与青纹狼牙炼成。',rank:2,price:48},
  core:{name:'凝金丹',group:'丹药',detail:'突破至金丹期时消耗。',rank:3},
  soul:{name:'归元丹',group:'丹药',detail:'突破至元婴期时消耗。',rank:3},
  divine:{name:'化神丹',group:'丹药',detail:'突破至化神期时消耗。',rank:4},
  amulet:{name:'青璇佩',group:'法宝',detail:'周师兄的护身玉。气血上限 +36，受到的伤害再降低 4%。',rank:2},
  bell:{name:'听泉铃',group:'法宝',detail:'古洞内留存的铃铛。灵力上限 +24，每秒额外恢复 2.5 灵力。',rank:3},
  pendant:{name:'断岳坠',group:'法宝',detail:'磨自断剑残锋。攻击 +12，会心率 +8%。',rank:3},
  mirror:{name:'镇山鉴',group:'法宝',detail:'裂山妖猿守护的古镜。气血上限 +50，攻击 +10，造成伤害时回复 4% 气血。',rank:4},
  jadeWind:{name:'《长风心法》',group:'功法',detail:'顾长老授予的青岚秘卷。研习后提升身法与剑诀威力。',rank:3},
  lakeSong:{name:'《听潮诀》',group:'功法',detail:'听泉洞旧主留下的吐纳术。研习后加快灵力回复和神通调息。',rank:3},
  highSword:{name:'《九霄剑录》',group:'功法',detail:'望月台珍藏。研习后强化剑阵与会心。',rank:4}
} satisfies Record<string,ItemData>
export type Item=keyof typeof items
export type Bundle=Partial<Record<Item,number>>
export const itemIds=Object.keys(items) as Item[]
export const details=(id:Item):ItemData=>items[id]
export const relics=['amulet','bell','pendant','mirror'] as const
export type Relic=typeof relics[number]
export const medicines=['health','mana'] as const
export type Medicine=typeof medicines[number]
export const formulae={
  health:{cost:2,materials:{dew:1},yield:1},
  mana:{cost:3,materials:{lotus:1},yield:2},
  foundation:{cost:6,materials:{dew:3,fang:1},yield:1},
  core:{cost:16,materials:{dew:4,lotus:2,bone:1},yield:1},
  soul:{cost:36,materials:{orchid:3,fire:2,jade:1},yield:1},
  divine:{cost:72,materials:{orchid:5,jade:3,bone:2,fire:3},yield:1}
} satisfies Record<string,{cost:number,materials:Bundle,yield:number}>
export type Pill=keyof typeof formulae
export const pills=Object.keys(formulae) as Pill[]
export const offer=itemIds.filter(i=>details(i).price)
export interface Rewards { xp?:number,stones?:number,items?:Bundle }
export function bundleString(bundle:Bundle) {
  return itemIds.filter(i=>bundle[i]).map(i=>items[i].name+' × '+bundle[i]).join('、')
}
export function rewardString(r:Rewards) {
  return [r.xp?'修为 +'+r.xp:'',r.stones?'灵石 +'+r.stones:'',r.items?bundleString(r.items):''].filter(Boolean).join('　')
}
