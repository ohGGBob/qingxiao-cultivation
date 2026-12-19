import type { Rewards } from './items'

export interface Echo {
  tier:number
  name:string
  hp:number
  force:number
  tempo:number
  reward:Rewards
}
export const echoes:Echo[]=[
  {tier:1,name:'风入石阵',hp:1510,force:1.04,tempo:1.02,reward:{xp:90,stones:36,items:{bone:1,lotus:2}}},
  {tier:2,name:'碎玉惊雷',hp:2220,force:1.31,tempo:1.13,reward:{xp:146,stones:51,items:{orchid:2,fire:1}}},
  {tier:3,name:'重山叠影',hp:3080,force:1.68,tempo:1.21,reward:{xp:211,stones:88,items:{orchid:3,jade:1}}},
  {tier:4,name:'天门归寂',hp:4430,force:2.1,tempo:1.29,reward:{xp:301,stones:130,items:{jade:3}}}
]
