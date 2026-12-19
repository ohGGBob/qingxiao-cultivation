import type { Rewards } from './items'

export interface Vista {
  id:string
  name:string
  sector:string
  title:string
  x:number
  y:number
  z:number
  heading:number
  verse:string
  story:string
  reward:Rewards
}
export const vistas:Vista[]=[
  {id:'spring',name:'听瀑台',sector:'西北',title:'万声归谷',x:-237,z:-196,y:72,heading:2.52,verse:'泉从石上来，声在云中歇。',
    story:'石案上有一只豁口的茶盏。守泉人说，长年学会的第一件人间事，是用双手把热茶捧到嘴边。过往的掌纹很深，仍有半盏雨水未干。',
    reward:{xp:74,stones:27,items:{lotus:2,mana:1}}},
  {id:'sun',name:'朝暾峰',sector:'东北',title:'日照天门',x:318,z:-69,y:199,heading:-1.29,verse:'天开一线白，万里入青锋。',
    story:'一柄没有护手的铜剑指着日出方向。碑后刻着七个小太阳，每过一个冬至，换值的人便会描金一次。第七个太阳只描了一半。',
    reward:{xp:103,stones:39,items:{orchid:2,jade:1}}},
  {id:'crane',name:'归鸿塔',sector:'东南',title:'万里书声',x:273,z:206,y:75,heading:-.91,verse:'鸿来天一角，书到旧山门。',
    story:'驿塔最后一封未发出的信，写在一片竹简上。写信的人先写了「山道已断」，又在背面补了一行小字，「等我学会御剑再来」。',
    reward:{xp:82,stones:33,items:{dew:4,bone:1}}},
  {id:'bell',name:'暮钟坪',sector:'西南',title:'余响入松',x:-306,z:261,y:147,heading:.83,verse:'山中无人应，古钟又一秋。',
    story:'钟腹内侧有一道爪痕。过去每到暮时，长年会从谷中遥遥吼一声，替敲钟的小弟子补足最后一响。如今风穿过钟口，仍像有人在答。',
    reward:{xp:92,stones:35,items:{fire:2,health:1}}}
]
export const allVistasReward:Rewards={xp:136,stones:71,items:{jade:2,orchid:2}}
export function nearVista(x:number,z:number,r=0) {
  for(const v of vistas)if(Math.abs(v.x-x)<17+r && Math.abs(v.z-z)<17+r)return true
  return false
}
