import { clamp } from '../utils/math'

export type EnemyMove='bite'|'maul'|'swing'|'throw'|'swipe'|'smash'|'quake'|'leap'|'enrage'
export const moves={
  bite:   {windup:.48, recovery:.67, reach:2.38, arc:1.04, power:1, radius:0},
  maul:   {windup:.87, recovery:1.14, reach:3.27, arc:1.37, power:1, radius:0},
  swing:  {windup:1.11,recovery:1.43, reach:4.68, arc:3.15, power:1.31,radius:4.68},
  throw:  {windup:.736,recovery:1.57, reach:23,   arc:.6, power:1, radius:.4},
  swipe:  {windup:.649,recovery:.89, reach:4.63, arc:1.52,power:1, radius:0},
  smash:  {windup:1.14,recovery:1.19, reach:5.84, arc:1.15,power:1.63,radius:0},
  quake:  {windup:1.25,recovery:1.61, reach:12.7, arc:3.15,power:1.24,radius:12.7},
  leap:   {windup:1.38,recovery:1.45, reach:14,   arc:3.15,power:1.53,radius:4.83},
  enrage: {windup:1.28,recovery:.86, reach:7.53, arc:3.15,power:1.08,radius:7.53}
} as const
export const patterns:EnemyMove[]=['swipe','smash','quake','leap','swipe','swipe','smash','leap','quake']
export function bossPlan(n:number,d:number,angry:boolean) {
  if(d>7.91&&n%3!==2)return 'leap'
  if(d>5.04 && n%3!==1)return 'quake'
  return patterns[(n+(angry?3:0))%patterns.length]
}
export function jumpHeight(progress:number){
  const q=clamp((progress-.31)/.69)
  return 4*q*(1-q)*5.62
}
