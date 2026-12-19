import { Item, Pill } from './items'

export interface Realm {
  name:string,hp:number,qi:number,attack:number,guard:number,regen:number,speed:number,color:number,
  art:string,effect:string,gate?:{xp:number,stones:number,pill:Pill}
}
export const realms:Realm[]=[
  {name:'炼气期',hp:240,qi:100,attack:25,guard:.065,regen:5.2,speed:1,color:0x84e9d5,art:'引气',effect:'初窥剑意，可用剑气斩、万剑归宗与御剑。',gate:{xp:120,stones:36,pill:'foundation'}},
  {name:'筑基期',hp:329,qi:124,attack:33,guard:.114,regen:6.3,speed:1.1,color:0x4dffdb,art:'双生剑意',effect:'空中再按一次 Space 可二段跳。剑阵增至十四剑。',gate:{xp:480,stones:105,pill:'core'}},
  {name:'金丹期',hp:442,qi:150,attack:45,guard:.17,regen:7.4,speed:1.2,color:0xffca63,art:'金丹回流',effect:'可在空中闪避一次。造成伤害时回复 3% 气血。',gate:{xp:940,stones:220,pill:'soul'}},
  {name:'元婴期',hp:575,qi:178,attack:60,guard:.213,regen:9.2,speed:1.29,color:0xa79bff,art:'灵婴映照',effect:'闪避间隔缩至 0.58 秒，剑阵十六剑，神通调息缩短 16%。',gate:{xp:1540,stones:320,pill:'divine'}},
  {name:'化神期',hp:751,qi:210,attack:81,guard:.258,regen:11.4,speed:1.41,color:0xffe4a3,art:'万法归一',effect:'可三段跳。剑阵增至二十剑，全部剑招增伤 20%。'}
]
export const roots=[
  {name:'水灵根',title:'沧澜',effect:'每秒灵力回复 +1.5，剑气斩伤害 +12%',color:0x5ebbe8},
  {name:'金灵根',title:'出锋',effect:'攻击 +5，会心率 +5%',color:0xf4c66b},
  {name:'木灵根',title:'长生',effect:'气血上限 +48，伤害减免 +4%',color:0x8bcc75}
] as const
export const manuals=[
  {name:'青岚吐纳法',effect:'气血上限 +12，灵力上限 +10',source:'入门功法'},
  {name:'长风心法',book:'jadeWind',effect:'身法 +8%，普攻与重击增伤 22%',source:'完成青岚山异动'},
  {name:'听潮诀',book:'lakeSong',effect:'每秒灵力回复 +3，神通冷却缩短 12%',source:'探索听泉洞'},
  {name:'九霄剑录',book:'highSword',effect:'剑阵增伤 28%，会心率 +8%',source:'探索望月台'}
] as const satisfies readonly {name:string,book?:Item,effect:string,source:string}[]
