import { Vector3 } from 'three'
import type { Rewards } from './items'

export const startPad = new Vector3(0,29,86)
export const lampRadius = 8.1
export const lamps = [
  [0,45,61],[3,53,23],[21,66,-10],[48,88,-30],[83,113,-44],
  [87,126,-77],[61,111,-105],[23,87,-123],[-22,77,-132],
  [-64,89,-143],[-98,116,-159],[-123,141,-180],[-137,164,-207]
].map(([x,y,z],i)=>({name:'第'+(i+1)+'盏引灯',position:new Vector3(x,y,z)}))
export const lampReward:Rewards={xp:118,stones:57,items:{orchid:2,mana:1}}
export const lampTitle='长明引路'
export const courseLength=lamps.reduce((s,o,i)=>s+o.position.distanceTo(lamps[i-1]?.position??startPad),0)
