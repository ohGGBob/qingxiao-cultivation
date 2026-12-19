import { dist } from '../utils/math'

export const WATER_Y=3.2
export const SECT_Y=29
export const RUINS_Y=14
export const CLIFF_Y=64
export const SKY_Y=97
export const spawn={x:0,z:121}
export const fall={x:-204,z:-5,top:37}
export const bridge={x:-132,z:-5}
export const shrine={x:87,z:-151}
export const arena={x:87,z:-187}
export const cave={x:-182,z:30}
export const vault={x:148,z:-179}
export const island={x:83,z:-68,y:SKY_Y,r:16}
export const upperIsland={x:-137,z:-208,y:142,r:12}
export const places=[
  {id:'sect',name:'青岚宗',x:0,z:117,r:63,title:'松风入殿'},
  {id:'bamboo',name:'青竹谷',x:-119,z:23,r:90,title:'泉声叠翠'},
  {id:'cliff',name:'断剑崖',x:196,z:2,r:86,title:'风鸣古剑'},
  {id:'ruins',name:'远古遗迹',x:87,z:-180,r:81,title:'山鬼故庭'},
  {id:'lake',name:'照心湖',x:7,z:-35,r:82,title:'天光共影'},
  {id:'island',name:'云上仙阙',...island,title:'长空鹤唳'},
  {id:'upper',name:'望月台',...upperIsland,title:'星汉近人'}
] as const
export function region(x:number,y:number,z:number) {
  const p={x,z}
  for(const a of places) {
    if ('y' in a ? (Math.abs(a.y-y)<30 && dist(p,a)<a.r+19) : dist(p,a)<a.r) return a
  }
  return {id:'range',name:'云岫山脉',title:'苍茫千里'}
}
export function streamZ(x:number) {
  const k=x+132
  return -5+Math.sin(k*Math.PI/72)*5.4+Math.sin(k*Math.PI/36)*2.1
}
export const stepsToGate=92
// Waypoints blend both the travel route and the sculpted ground profile.
export type PathPoint = [number,number,number]
export const trails:PathPoint[][]=[
  [[0,156,29],[0,86,29],[-9,79,26],[-28,70,22],[-53,66,17],[-72,53,12],[-81,40,9],[-101,36,7],[-117,23,6],[-132,9,5.4]],
  [[-132,-19,5.4],[-127,-48,7],[-108,-73,9],[-90,-99,10],[-59,-121,11],[-25,-119,10],[13,-116,8],[42,-128,10],[68,-132,12],[87,-151,14],[87,-181,14]],
  [[0,86,29],[12,77,26],[32,71,23],[60,53,17],[92,46,12],[117,30,11],[133,5,13],[126,-25,12],[116,-65,8],[98,-91,7],[87,-122,10],[87,-151,14]],
  [[92,46,12],[120,61,16],[158,72,23],[190,63,33],[221,61,40],[241,40,47],[234,18,54],[222,7,60],[200,2,64]],
  [[-117,23,6],[-135,29,6.5],[-153,35,7.3],[-170,30,7.5]],
  [[45,122,29],[22,122,29],[0,122,29],[-30,122,29]],
  [[105,-156,14],[120,-157,12],[132,-163,9],[144,-166,6.7],[148,-172,5.25],[148,-186,5]]
]
