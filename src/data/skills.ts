export const attacks={
  cut1: {name:'拂云',duration:.437,hit:.423,lock:.59,range:2.76,arc:1.21,power:.92,push:1.65,lunge:3.42,color:0x53f1df},
  cut2: {name:'回澜',duration:.493,hit:.39,lock:.63,range:3.13,arc:1.43,power:1.16,push:2.17,lunge:4.07,color:0x92d9ff},
  cut3: {name:'劈岳',duration:.658,hit:.47,lock:.77,range:3.72,arc:.982,power:1.78,push:6.59,lunge:4.61,color:0xffcd78},
  heavy:{name:'破空',duration:.698,hit:.402,lock:.72,range:3.76,arc:1.74,power:1.38,push:4.83,lunge:5.23,color:0xffb957},
  wave: {name:'剑气斩',duration:.552,hit:.416,lock:.62,range:28,arc:.91,power:2.24,push:5.94,lunge:2.51,color:0x4af8ee},
  array:{name:'万剑归宗',duration:1.095,hit:.278,lock:.785,range:26,arc:1.416,power:5.22,push:7.66,lunge:0,color:0xb0faff}
} as const
export type Attack=keyof typeof attacks
export type Technique='blade'|'wave'|'array'
export const skills={
  blade:{name:'青岚剑诀',key:'左键 / K',text:'三式连斩，第三式劈地。按住可连续出剑。'},
  wave:{name:'剑气斩',key:'E',cost:16,cooldown:3.25,text:'沿前方发出一弯剑气，穿过至多三名敌人。'},
  array:{name:'万剑归宗',key:'Q',cost:54,cooldown:14.8,text:'锁定前方目标，十二剑落下后引爆阵心。'}
}
export interface Power {
  realm:number
  maxHp:number
  maxQi:number
  attack:number
  guard:number
  regen:number
  crit:number
  speed:number
  waveScale:number
  arrayScale:number
  bladeScale:number
  cooldown:number
  lifesteal:number
  extraSwords:number
}
export function basePower():Power {
  return {realm:0,maxHp:240,maxQi:100,attack:25,guard:.065,regen:5.2,crit:.09,speed:1,bladeScale:1,waveScale:1,arrayScale:1,cooldown:1,lifesteal:0,extraSwords:0}
}
