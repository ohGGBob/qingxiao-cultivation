import { Item, items } from '../data/items'
import { itemIllustration } from './ItemArt'

const paths={
  blade:'M4 28 10 22 M7 18 Q11 21 14 25 M9 21 23 4 29 3 28 9 11 23 M12 20 25 7',
  wave:'M4 22Q15 6 28 9Q18 10 8 23 M4 22Q18 15 29 17 Q20 18 10 26 M23 5 25 3 M10 10 8 5',
  array:'M16 2 18 8 16 24 14 8Z M10 5 10 11 14 23 7 12Z M22 5 22 11 18 23 25 12Z M3 11 11 23 4 18Z M29 11 21 23 28 18Z M6 25Q16 29 26 25 M16 24V30',
  flying:'M2 23 27 13 30 14 24 18 3 25Z M9 20 8 26 M12 15Q9 11 5 13 6 8 13 10 18 5 24 8 25 11 20 11 M18 21Q19 25 26 22',
  dodge:'M3 24 17 10 16 16 28 6 19 21 18 16 9 27 M3 16 10 10 M22 24 28 18',
  lock:'M4 11V5H11 M21 5H28V11 M28 21V27H21 M11 27H4V21 M16 9 23 16 16 23 9 16Z',
  soul:'M16 3 20 11 16 19 12 11Z M16 28Q6 25 5 12 10 14 16 24 22 14 27 12 26 25 16 28 M3 21Q4 26 13 26 M29 21Q28 26 19 26',
  bag:'M13 10 7 4 14 6 17 3 22 6 25 5 20 10 M13 10Q1 18 6 25C9 29 23 29 26 25Q31 18 20 10Z M11 11H22 M16 14 20 19 16 24 12 19Z',
  manual:'M6 5H25L27 8V26H6Q3 26 5 22V7 M5 22H25 M23 5V22 M14 9V18 M10 11 14 14 18 11',
  skills:'M16 2 29 16 16 30 3 16Z M16 8 21 16 16 24 11 16Z M3 8 9 3 M23 3 29 8 M3 24 9 29 M23 29 29 24',
  flask:'M12 3H20 M13 4V10L5 21Q3 27 10 28H22Q29 27 27 21L19 10V4 M8 18Q13 14 17 18T24 18 M14 22 16 20 18 22 16 24Z',
  map:'M4 7 12 4 20 8 28 5V25L20 28 12 24 4 27Z M12 5V12 M12 19V24 M20 8V14 M20 21V27 M7 20 15 10 18 16 22 12 26 19',
  journal:'M7 4H26V24Q26 28 23 28H8Q4 27 4 24V21H21V25Q21 28 24 28 M8 4V21 M12 9H22 M12 13H22 M12 17H18',
  pause:'M16 2 30 16 16 30 2 16Z M13 11V21 M19 11V21',
  close:'M6 6 26 26 M26 6 6 26',
  save:'M6 5H23L27 9V27H5V5Z M10 5V13H22V5 M10 27V18H22V27 M19 7V10',
  settings:'M5 9H27 M5 16H27 M5 23H27 M10 6V12 M22 13V19 M14 20V26',
  leaf:'M5 27 20 12 M10 22Q4 11 26 4Q25 26 10 22Z M13 19 12 13 M16 16 21 17',
  gem:'M16 2 24 8 27 19 16 30 5 19 8 8Z M16 2 12 14 16 30 20 14Z M5 19 12 14H20L27 19 M8 8 12 14 M24 8 20 14',
  stone:'M16 3 27 12 22 23 10 27 4 18 7 9Z M7 9 14 13 27 12 M14 13 10 27 M14 13 16 3 M14 13 22 23',
  chest:'M4 13Q4 5 9 5H23Q28 5 28 13V26H4Z M4 14H28 M9 6V26 M23 6V26 M13 14V18H19V14',
  npc:'M16 4C9 4 9 16 16 16C23 16 23 4 16 4 M5 27Q5 19 16 19Q27 19 27 27Z M12 20 16 25 20 20',
  goal:'M16 2 26 14 16 29 6 14Z M16 9 20 14 16 20 12 14Z M2 14H5 M27 14H30',
  shrine:'M16 2V6 M4 10Q10 12 16 6Q22 12 28 10 M8 12 6 16H26L24 12 M10 16V25 M22 16V25 M6 26H26 M3 29H29 M15 25V20H18V25',
  sun:'M16 3V7 M16 25V29 M3 16H7 M25 16H29 M6 6 9 9 M26 6 23 9 M6 26 9 23 M26 26 23 23 M16 10A6 6 0 1 1 15.99 10Z',
  moon:'M21 4A12 12 0 1 0 28 22A12 12 0 0 1 21 4Z M23 10V16 M20 13H26',
  compass:'M16 3A13 13 0 1 0 16.01 3 M10 23 14 14 23 9 18 18Z M14 14 18 18',
  return:'M14 8 5 16 14 24 M5 16H20Q27 16 27 24',
  arrow:'M6 16H26 M18 8 26 16 18 24',
  sound:'M4 12H10L17 6V26L10 20H4Z M21 11Q27 16 21 21 M24 7Q34 16 24 25',
  herb:'M16 28V16 M16 24Q6 24 5 16Q14 16 16 24 M16 21Q19 12 28 14Q26 22 16 21 M16 16Q8 12 16 3Q24 12 16 16',
  pin:'M16 29Q5 17 6 12A10 10 0 0 1 26 12Q27 17 16 29 M16 8A4 4 0 1 0 16.01 8',
  check:'M5 17 13 24 27 7',
  swordStar:'M16 2 18 13 28 16 18 18 16 30 14 18 4 16 14 13Z M6 6 11 10 M21 22 26 26 M6 26 11 22 M21 10 26 6'
}
export type Icon=keyof typeof paths
export function icon(id:Icon,size=24) {
  return `<svg class="ink-icon i-${id}" width="${size}" height="${size}" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.58" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[id]}"/></svg>`
}
export function itemIcon(id:Item,size=40) {
  return `<span class="item-art rarity${items[id].rank} id-${id}">${itemIllustration(id,size)}</span>`
}
export const button=(action:string,text:string,style='',disabled=false,tag='')=>
  `<button type="button" data-do="${action}" class="ink-btn ${style}" ${disabled?'disabled':''} ${tag}>${text}</button>`
export const keycap=(key:string)=>`<kbd>${key}</kbd>`
export const flourish=`<span class="flourish"><i></i><em></em><i></i></span>`
export const closeButton=(action='close')=>`<button type="button" class="close-btn" data-do="${action}" aria-label="关闭">${icon('close',20)}</button>`
export const minutes=(n:number)=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(Math.floor(n%60)).padStart(2,'0')
export const clockText=(hour:number)=>String(Math.floor(hour)).padStart(2,'0')+':'+String(Math.floor(hour*60)%60).padStart(2,'0')
export const line=(label:string,value:string|number)=>`<div class="info-line"><span>${label}</span><strong>${value}</strong></div>`
