import { Item, Rewards } from './items'

export type Herb=Extract<Item,'dew'|'lotus'|'orchid'>
export interface PlantSite {type:Herb,x:number,z:number,y?:number}
export const herbPlots:PlantSite[]=[
  ...[[-63.1,62.7],[-72.6,52.76],[-80.49,44.3],[-87.55,35.33],[-102.37,39.06],[-113.21,27.11],
    [-119.14,17.24],[-125.51,23.21],[-135.47,31.27],[-151.3,32.71],[-157.61,37.51],[-166.6,14.03],
    [-179.7,11.34],[-186.6,-16.2],[-159.1,-17.3],[-134.4,-25.1],[-128.5,-39.27],[-101.76,-73.77],
    [-77.4,-95.93],[67.18,51.81],[117.36,33.65],[115.12,-64.31],[89.55,-117.69],[56.02,-132.55],
    [-27.3,93.71],[34,147.5]].map(([x,z])=>({type:'dew' as const,x,z})),
  ...[[-89,-22],[-76,-6],[-61,6],[-41,18],[-14,23],[18,24],[54,12],[81,-13],[88,-31],[74,-66],
    [54,-80],[24,-91],[-15,-92],[-43,-81],[-76,-64],[-154,-8],[-180,-2]].map(([x,z])=>({type:'lotus' as const,x,z})),
  ...[[181,10],[208,7],[191,-4],[215,16],[64,-169],[103,-213],[-183,27.8],[146,-185],
    [78,-62,97],[90,-73,97],[-144,-207,142],[-132,-216,142]].map(([x,z,y])=>({type:'orchid' as const,x,z,y}))
]
export interface CacheSite {id:string,name:string,x:number,z:number,y?:number,reward:Rewards,lore:string}
export const caches:CacheSite[]=[
  {id:'echo',name:'听泉洞遗匣',x:-186,z:31.56,reward:{xp:48,stones:36,items:{lakeSong:1,lotus:3,bell:1}},lore:'一枚小铃压在竹简上，铃舌无风自响，听来竟是泉声。简末写着「岁满七载，必来相替」。'},
  {id:'sword',name:'剑冢残匣',x:188.9,z:-3.91,reward:{xp:82,stones:53,items:{pendant:1,jade:2}},lore:'古剑碎在九十七年前。剑主把最后一片剑锋磨成了坠子，留给敢来登崖的人。'},
  {id:'vault',name:'地宫铜匣',x:148,z:-187,reward:{xp:86,stones:69,items:{fire:2,jade:2,orchid:2}},lore:'一张模糊的镇印图上画着猿与人，两枚手印并肩落在印尾。'},
  {id:'cloud',name:'云上藏匣',x:83,z:-71.66,y:97.266,reward:{xp:112,stones:87,items:{orchid:3,jade:1,health:2}},lore:'你在匣底发现半张天图。西北更高的浮山上，圈出了一个「月」字。'},
  {id:'moon',name:'月台剑匣',x:-137,z:-211.7,y:142.26,reward:{xp:157,stones:99,items:{highSword:1,orchid:3}},lore:'剑录末页写着「剑在手上时，不要忘记手为何而握剑」。'},
  {id:'walk',name:'松风小匣',x:60.16,z:119.16,y:29.54,reward:{xp:34,stones:22,items:{health:2,mana:1}},lore:'木匣里有一行周师兄的字。山路再远，也记得回来看日出。'},
  {id:'shallow',name:'水滨木匣',x:35,z:13,reward:{xp:54,stones:28,items:{lotus:3,dew:2}},lore:'湖底沉着旧桥的栏杆。桥没了，赶路的人便学会了踏水。'},
  {id:'altar',name:'殿后古匣',x:3.46,z:165,reward:{xp:25,stones:15,items:{mana:2}},lore:'檐下风铃无风自响。顾长老从前在这里练剑，今日只剩剑痕。'}
]
