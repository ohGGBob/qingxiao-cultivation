import { Quality } from './Renderer'
import { clamp } from '../utils/math'

export interface Settings {
  quality:Quality
  autoScale:boolean
  sensitivity:number
  invertY:boolean
  captureMouse:boolean
  shake:boolean
  fps:boolean
  volume:number
  ambience:number
  music:number
  sound:number
  mute:boolean
  showHints:boolean
}
export const defaults:Settings={
  quality:'high',autoScale:true,sensitivity:1,invertY:false,captureMouse:false,shake:true,fps:false,volume:.57,ambience:.57,music:.35,sound:.79,mute:false,showHints:true
}
const key='qingxiao:settings:1'
export function getSettings():Settings {
  const d={...defaults}
  try{
    const src=JSON.parse(localStorage.getItem(key)??'{}')
    if(!src||typeof src!=='object')return d
    if(['high','medium','low'].includes(src.quality))d.quality=src.quality
    for(const k of ['autoScale','invertY','captureMouse','shake','fps','mute','showHints'] as const)if(typeof src[k]==='boolean')d[k]=src[k]
    for(const k of ['volume','ambience','music','sound','sensitivity'] as const)if(Number.isFinite(src[k]))d[k]=k==='sensitivity'?clamp(src[k],.25,2.5):clamp(src[k])
  }catch{}
  return d
}
export function saveSettings(values:Settings) {
  try{localStorage.setItem(key,JSON.stringify(values));return true}catch{return false}
}
