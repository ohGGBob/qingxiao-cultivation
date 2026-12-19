import type { Item } from '../data/items'

type Colors=[string,string,string]
const teal:Colors=['#d3fff1','#4bc4a6','#155855']
const blue:Colors=['#d4f7ff','#5eaaca','#263e66']
const gold:Colors=['#fff0b1','#e5ae51','#885325']
const purple:Colors=['#f7deff','#b285e1','#4e376e']
const red:Colors=['#ffe1b6','#ef7851','#932b27']
const paint:Record<Item,Colors>={
  dew:teal,lotus:blue,orchid:purple,fang:['#fff6d4','#ded5ab','#87785c'],bone:red,fire:purple,jade:teal,heart:red,
  health:red,mana:blue,foundation:teal,core:gold,soul:purple,divine:['#fffbc8','#fcac4e','#bc4528'],
  amulet:teal,bell:blue,pendant:blue,mirror:gold,jadeWind:teal,lakeSong:blue,highSword:purple
}
const range=(n:number,draw:(i:number)=>string)=>Array.from({length:n},(_,i)=>draw(i)).join('')
const star=(x:number,y:number,r:number,fill='#fffadb')=>`<path transform="translate(${x} ${y}) scale(${r/10})" fill="${fill}" d="M0-10Q1-1 8 0Q1 1 0 10Q-1 1-8 0Q-1-1 0-10"/>`

function leaf(x:number,y:number,a:number,s:number,fill:string){
  return `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})"><path fill="${fill}" d="M0 0C-16-9-14-33 3-49C10-32 15-11 0 0Z"/>
    <path fill="#122e4b" opacity=".25" d="M0 0Q-3-22 3-49C10-32 15-11 0 0"/>
    <path fill="none" stroke="#deefac" stroke-width="1.3" d="M0-1Q-4-22 3-46M-1-13-9-27M-1-22 5-33"/></g>`
}
function art(id:Item,shade:string,glow:string,trim:string,stone:string) {
  const line='#503d2b',green='#4d9670'
  if(id==='dew'){
    return `<g transform="rotate(12 48 48)">
       ${leaf(46,80,-51,.86,green)}${leaf(46,78,41,1.17,shade)}
       ${leaf(46,78,-18,1.33,shade)}${leaf(46,78,-82,.65,shade)}${leaf(46,78,78,.86,green)}
       <path stroke="#627c43" stroke-width="3.6" fill="none" d="M47 83Q44 54 53 27"/>
       <path d="M50 45Q37 37 52 13Q73 44 50 45" fill="${glow}" stroke="#216d69" stroke-width="2"/>
       <path d="M47 30Q44 39 50 41" fill="none" stroke="#fffbd3" stroke-width="2.3" stroke-linecap="round"/>
       ${star(59,26,9)}${star(30,47,5)}</g>`
  }
  if(id==='lotus'){
    return `<path d="M12 69Q15 52 44 59L55 69L65 54Q86 56 84 68Q78 81 40 79Q13 75 12 69" fill="#337e70"/>
      <path d="M15 68Q44 72 79 64" fill="none" stroke="#90b973" stroke-width="2"/>
      ${range(7,i=>leaf(48,66,(i-3)*24,.85+.25*Math.sin(Math.PI*i/6),shade))}
      ${range(5,i=>leaf(48,70,(i-2)*35,.71,glow))}
      <ellipse cx="48" cy="58" rx="10" ry="5" fill="#edbe57" stroke="#fcdda1"/>${star(50,52,8)}`
  }
  if(id==='orchid'){
    return `<path stroke="#346860" stroke-width="3" fill="none" d="M31 86Q63 64 48 34"/>
      ${leaf(36,80,-35,.94,green)}${leaf(35,79,52,.97,green)}
      ${range(6,i=>leaf(53,36,60*i,.635,shade))}${range(5,i=>leaf(53,38,72*i+24,.321,glow))}
      <circle cx="53" cy="38" r="6.1" fill="${trim}"/>${star(53,38,9)}${star(79,18,5)}`
  }
  if(id==='fang'){
    return `<g transform="rotate(27 48 48)"><path d="M34 15Q51 6 63 18Q75 51 34 87Q45 51 34 15Z" fill="${shade}" stroke="#5e5443" stroke-width="2.1"/>
      <path d="M40 30Q49 49 37 81Q59 47 51 34" fill="#fff6c8"/>
      <path d="M31 23 63 17 67 30 36 37Z" fill="#2c776c" stroke="${line}" stroke-width="2"/>
      <path d="M33 24 65 19M36 34 66 28" stroke="#f8d478" stroke-width="3"/>
      <path d="M49 18 56 25 51 33 45 26Z" fill="#a3f4da"/>${star(60,21,5)}</g>`
  }
  if(id==='bone'){
    return `<g transform="rotate(38 48 48)"><path d="M38 29C17 28 28 4 47 13C65 2 77 26 57 30L56 64C78 69 66 92 47 82C29 94 14 68 38 65Z" fill="${shade}" stroke="#6a3727" stroke-width="2.3"/>
      <path d="M43 26 47 48 40 71 53 63 52 32Z" fill="#fbdcac"/><path d="M33 40 59 35M35 47 60 42M35 54 58 51" stroke="#65392e" stroke-width="4.5"/></g>`
  }
  if(id==='fire'){
    return `<path d="M38 84Q4 72 27 38Q24 55 35 52Q23 32 53 7Q46 31 61 33Q72 39 68 57Q78 51 75 39Q98 77 56 86Z" fill="${shade}" stroke="#47357c" stroke-width="1.6"/>
      <path d="M50 81Q21 72 47 46L55 30Q54 48 66 60Q75 79 50 81" fill="${glow}"/>
      <path d="M50 78Q34 70 53 54Q65 72 50 78" fill="#bcffff"/>${star(68,19,8)}`
  }
  if(id==='jade'||id==='heart'){
    const n=id==='heart'?9:3
    return `<g transform="rotate(${n} 48 48)"><path d="M18 43 33 18 60 9 79 36 69 72 45 87 20 72Z" fill="${shade}" stroke="${stone}" stroke-width="2.2"/>
      <path d="M33 18 41 45 60 9 79 36 41 45 69 72 45 87 41 45 20 72Z" fill="#ffffff" opacity=".29"/>
      <path d="M18 43 41 45 60 9M41 45 45 87M33 18 41 45 79 36" stroke="#f7e8ad" fill="none" stroke-width="1.6"/>
      ${id==='heart'?'<path d="M39 16 51 44 40 50 58 76 49 52 59 45Z" fill="#ffe683"/>':''}${star(61,18,11)}</g>`
  }
  if(id==='jadeWind'||id==='lakeSong'||id==='highSword'){
    const letter=id==='jadeWind'?'风':id==='lakeSong'?'潮':'剑'
    return `<g transform="rotate(16 48 48)"><rect x="20" y="13" width="56" height="73" rx="5" fill="${stone}" stroke="${line}" stroke-width="2"/>
     <rect x="22" y="14" width="52" height="68" rx="4" fill="#e8dbb4"/>
     <rect x="18" y="9" width="55" height="68" rx="3" fill="${shade}" stroke="${stone}" stroke-width="2.3"/>
     ${range(5,i=>`<path d="M16 ${16+i*13}H28" stroke="#ffe39c" stroke-width="2"/>`)}
     <rect x="44" y="17" width="20" height="46" fill="#fff1c9"/><text x="54" y="44" font-family="KaiTi,serif" text-anchor="middle" font-size="16" fill="#704827">${letter}</text>
     <path d="M54 52V58" stroke="#b73922" stroke-width="9"/></g>`
  }
  if(id==='mirror'){
    return `<path d="M31 6H65L90 31V65L65 90H31L6 65V31Z" fill="${trim}" stroke="#75361f" stroke-width="2"/>
      <circle cx="48" cy="48" r="36" stroke="#ffde85" stroke-width="2" fill="#2c454b"/>
      ${range(8,i=>`<path transform="rotate(${i*45} 48 48)" d="M39 17H57M40 21H46M50 21H56" fill="none" stroke="#fbcd75" stroke-width="2.4"/>`)}
      <circle cx="48" cy="48" r="22" fill="#fff1bc" stroke="#dea854" stroke-width="2"/>
      <path d="M48 26A22 22 0 0 0 48 70A11 11 0 0 0 48 48A11 11 0 0 1 48 26" fill="#266066"/>
      <circle r="3" cx="48" cy="37" fill="#2c454b"/><circle r="3" cx="48" cy="59" fill="#fff1bc"/>${star(65,17,9)}`
  }
  if(id==='amulet'){
    return `<path d="M41 21Q39 7 48 7Q58 8 55 22" fill="none" stroke="#883d2a" stroke-width="4.1"/>
      <path d="M48 60V87M43 64L41 85M53 66L55 85" stroke="#b24a30" stroke-width="3.4"/>
      <circle cx="48" cy="43" r="28" fill="${trim}" stroke="#885026" stroke-width="2.1"/>
      <circle cx="48" cy="43" r="22" fill="${shade}" stroke="${line}" stroke-width="1.8"/>
      ${range(8,i=>`<path d="M48 17 51 24 48 32 45 24Z" transform="rotate(${i*45} 48 43)" fill="#fff4ba"/>`)}
      <path d="M48 31 56 43 48 55 40 43Z" fill="${glow}"/>${star(51,41,6)}${star(63,23,9)}`
  }
  if(id==='bell') {
    return `<g transform="rotate(-22 48 48)">
      <circle cx="48" cy="20" r="11" fill="none" stroke="#7d512f" stroke-width="5"/>
      <path d="M48 60V79" stroke="#956835" stroke-width="4"/><circle cx="48" cy="79" r="7" fill="${trim}"/>
      <path d="M14 66Q25 59 25 42Q27 22 48 22Q70 22 71 44Q72 59 82 66Z" fill="${shade}" stroke="${stone}" stroke-width="2"/>
      <path d="M15 66H81M29 33H67" fill="none" stroke="#e5b25d" stroke-width="5.3"/>
      ${star(48,47,14)}${star(27,42,5)}</g>`
  }
  if(id==='pendant'){
    return `<g transform="rotate(36 48 48)"><path d="M48 7 65 32 48 88 31 32Z" stroke="${line}" stroke-width="2.2" fill="${trim}"/>
      <path d="M48 15 59 34 48 79 37 34Z" fill="${shade}"/><path d="M48 15 59 34 48 79Z" fill="#f9f3c3" opacity=".51"/>
      <path d="M15 42Q47 20 80 42L49 35Z" fill="${trim}" stroke="#754220" stroke-width="2"/>${star(47,31,7)}</g>`
  }
  const rare=id==='core'||id==='divine'||id==='soul'
  if(rare){
    const rays=id==='divine'?12:id==='core'?6:8
    return `<g transform="rotate(-13 48 48)">
       ${range(rays,i=>`<path d="M43 31Q26 14 55 3Q47 10 55 24L51 37Z" fill="${shade}" transform="rotate(${i*360/rays} 48 48)" stroke="${stone}" stroke-width="1"/>`)}
       <circle fill="${trim}" stroke="#904927" stroke-width="1.7" cx="48" cy="48" r="29"/>
       <circle fill="${shade}" cx="48" cy="48" r="25"/>
       <path d="M29 48Q33 32 44 31" fill="none" stroke="#ffffff" stroke-width="3.6" stroke-linecap="round"/>
       <path d="M19 65Q55 85 83 27Q66 81 19 65" fill="#fff8cb"/>
       ${star(59,43,12)}${star(70,17,8)}</g>`
  }
  return `<g transform="rotate(-11 48 48)">
    <path d="M35 12Q48 7 60 12L57 27H38Z" fill="${trim}" stroke="${line}" stroke-width="2"/>
    <path d="M34 24H61L59 36C91 54 75 86 48 86C20 86 5 54 36 36Z" fill="${shade}" stroke="${stone}" stroke-width="2.1"/>
    <path fill="${trim}" stroke="${line}" stroke-width="1" d="M30 23H66V30H30ZM35 36H61V40H35Z"/>
    <path d="M28 71Q49 82 68 71M34 19H61" fill="none" stroke="#fff0b5" stroke-width="2.6"/>
    <circle cx="47" cy="58" r="13" fill="${trim}" stroke="${stone}" stroke-width="1"/>
    <circle cx="47" cy="58" r="8" fill="${glow}"/>
    ${id==='health'?'<path d="M47 51V65M40 58H54" stroke="#af4032" stroke-width="4"/>':id==='mana'?'<path d="M47 50Q35 65 47 65Q59 65 47 50" fill="#1d6090"/>':star(47,58,8)}
    <path d="M29 59Q29 49 37 46" stroke="#ffffdf" stroke-width="3" stroke-linecap="round" fill="none"/>
    <path d="M59 31Q87 53 72 71" stroke="#ab3c24" fill="none" stroke-width="3.2"/>
    <path d="M72 65 65 84 74 86Z" fill="#be4f35"/>
    ${id==='foundation'?star(67,35,11)+star(16,46,7):''}</g>`
}
export function itemIllustration(id:Item,size:number){
  const [light,mid,dark]=paint[id],uid='ink-'+id+'-'+size
  const gradient=(key:string,a:string,b:string,c:string)=>`<linearGradient id="${uid}-${key}" x1="0" y1="0" x2=".7" y2="1"><stop stop-color="${a}"/><stop offset=".46" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`
  const defs=gradient('s',light,mid,dark)+gradient('g','#fffbee',light,mid)+gradient('t','#fff2ad','#dcac51','#986135')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 96 96" aria-hidden="true" class="painted-item">
    <defs>${defs}</defs>${art(id,'url(#'+uid+'-s)','url(#'+uid+'-g)','url(#'+uid+'-t)',dark)}</svg>`
}
