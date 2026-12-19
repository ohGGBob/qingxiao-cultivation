import type { Adventure } from '../core/Adventure'
import { Mentor, mentors, teacherLines } from '../data/quests'
import { icon, button, itemIcon, keycap, closeButton } from './Art'
import { details, itemIds, items, Item, offer, rewardString } from '../data/items'
import type { CacheSite } from '../data/discoveries'
import type { Vista } from '../data/vistas'
import { lampTitle, lampReward, lamps, courseLength } from '../data/lantern'

export function dialogue(adv:Adventure,who:Mentor,section='main') {
  const m=mentors[who],j=adv.journal,q=adv.quests
  let prose='',choices=''
  const pick=(action:string,text:string)=>button(action,icon('goal',19)+'<span>'+text+'</span>'+icon('arrow',21),'choice')
  if(who==='elder'){
    prose=teacherLines[j.stage]
    if(j.stage===0)choices+=pick('accept','弟子领命')
    else if(j.stage===5)choices+=pick('report','交还镇印，领取酬谢')
    else if(j.stage===6)choices+=pick('manuals','翻阅功法')
    else choices+=pick('journal','查看青岚山异动')
    if(section==='old'){
      prose='山泉每隔七年便要逆流一次。旧日守山人以剑镇水，自己留在了阵眼。如今断剑崖上的那柄剑，只剩下影子了。'
      choices=pick('speak-elder','再问问山中的事')
    }else choices+=pick('speak-elder-old','为何湖水会倒流？')
  } else if(who==='apothecary'){
    if(j.medicine===0) {
      prose='这几日连灵鹿也不饮泉水了。我备了些新药，要送给在谷口巡守的弟子。你可愿开一炉丹，带一枚回春丹给我？'
      choices+=pick('side-1','接下「药香入谷」')
    }else if(j.medicine===1){
      prose='一株凝露草，加两枚灵石，就能炼一枚回春丹。别把筑基的三株药用尽了。你也可以从我的药箱里补些。'
      if(q.medicineReady)choices+=pick('submit-1','交给她一枚回春丹')
    } else prose='巡山的弟子已经平安回来。若是要入遗迹，带上几枚清心丹。灵力耗尽时，剑诀可不能救急。'
    choices+=pick('trade','看看药箱')+pick('alchemy','借丹炉一用')
  } else {
    if(section==='combat'){
      prose='左键或 K 连按，第三式劈岳最重。右键或 L 蓄力后松开，剑气能追远。身前红圈逼近边缘时按 C 闪身，妖猿的裂地波也可跳过。'
      choices=pick('speak-instructor','记下了')
    }else if(section==='sky'){
      prose='按 R 唤霁月出鞘。空中用 Space 抬升，C 俯冲，Shift 催剑。靠近浮山时先松开方向键，悬停在上方再按 R 落下。'
      choices=pick('speak-instructor','记下了')
    }else {
      prose=j.lessons===0?'行舟，急着下山？先在场上走一遍三式连斩，再用一次剑气斩。起手无需对手，记住收剑时手腕的力道。':j.lessons===1?
        (q.lessonReady?'第三式有了些气象。这块青璇佩跟我走过七座山，往后由你带它去更远的地方。':'在石栏围着的演武场里按住鼠标左键或 K，打出第三式，再按 E 使出剑气斩。两招都做完再来找我。'):
        '记得用 T 或鼠标中键锁定目标。妖猿跃起的时候，剑气会从它脚下穿过去，等它落地再还手。'
      if(j.lessons===0)choices+=pick('side-0','接下「剑出青岚」')
      if(q.lessonReady)choices+=pick('submit-0','领取青璇佩')
      choices+=pick('speak-instructor-combat','请教师兄如何出剑')+pick('speak-instructor-sky','怎么御剑上浮山？')
      choices+=pick('lamps','御剑送灯 · '+lampTitle)
    }
  }
  choices+=button('close','告辞 '+keycap('Esc'),'leave')
  if(who==='elder'&&j.stage===6&&section!=='old')prose+=' 古碑上还留着它的回响，你可以随时再去试剑。'
  return `<section class="dialogue">
    <div class="talk-copy"><div class="talk-title"><h2>${m.name}</h2><span>${m.rank}</span></div>
    <p>${prose}</p></div><div class="choices">${choices}</div></section>`
}
export function lampNote(a:Adventure) {
  const time=a.journal.lampTime
  return `<section class="story-note paper">
    ${closeButton()}<span class="eyebrow">周师兄　·　御剑行游　${Math.round(courseLength)} 米</span>
    <h2>${lampTitle}</h2>
    <p>山门每年给守泉人送一盏灯。后来没人记得他叫什么，灯却一直做着。今晚还缺一程，行舟，你可愿替我送上望月台？</p>
    <p>从山门外起飞，依次穿过 ${lamps.length} 道灯门。按住 T 辅助转向，按 W 前进，用 Space 升高、C 下降。错过可折返，落地或按 X 结束。不限时。</p>
    <p class="benefits">${time?'最快 '+time.toFixed(1)+' 秒　·　首送奖励已领取':'首送　'+rewardString(lampReward)}</p>
    ${button('launch','前往山门外，御剑送灯','primary wide')}
    ${button('speak-instructor','稍后再来','wide')}</section>`
}
export function viewNote(site:Vista,seen:boolean,count:number) {
  return `<section class="story-note paper">
    ${closeButton()}<span class="eyebrow">云岫四景　·　${site.sector}　${count} / 4</span>
    <h2>${site.name}</h2>
    <div class="verse">${site.verse}</div>
    <p>${site.story}</p><p class="benefits">${seen?'已拓印此碑':rewardString(site.reward)}</p>
    ${button(seen?'close':'observe-'+site.id,seen?'收起碑文':'拓下碑文','primary wide')}</section>`
}
export function tablet(inspected:boolean) {
  return `<section class="story-note paper">
    ${closeButton()}<span class="eyebrow">远古遗迹　·　残卷</span>
    <h2>星纹石碑</h2>
    <div class="verse">长年自愿镇此山。七年为约，<br>人兽相替，泉脉长清。</div>
    <p>下面是一串刻痕，每七道并作一组。刻到第十四组时，石面碎了。狼牙嵌入缺口，北面的石阵里传来一声沉重的喘息。</p>
    ${button(inspected?'close':'read',inspected?'收起碑文':'调查封印','primary wide')}</section>`
}
export function cacheNote(site:CacheSite) {
  return `<section class="story-note paper">
    ${closeButton()}<span class="eyebrow">云岫拾遗　·　宝匣已开</span><h2>${site.name}</h2>
    <p>${site.lore}</p><p class="benefits">${rewardString(site.reward)}</p>${button('close','收入行囊','primary wide')}</section>`
}
export function shop(adv:Adventure,mode:'buy'|'sell',selected:Item) {
  const {pack}=adv.cultivation
  const ids=mode==='buy'?offer:itemIds.filter(v=>details(v).sell && pack.count(v))
  const id=ids.includes(selected)?selected:ids[0]
  const data=id?details(id):undefined
  const price=data&&(mode==='buy'?data.price:data.sell)
  const active=mode==='buy'
  const rows=ids.map(v=>`<button class="shop-row ${v===id?'chosen':''}" data-do="choose-${v}">
    ${itemIcon(v,25)}<span>${items[v].name}</span><small>有 ${pack.count(v)}</small><b>${icon('stone',17)}${active?details(v).price:details(v).sell}</b></button>`).join('')
  return `<section class="shop-panel paper">
    ${closeButton()}<header><span class="eyebrow">青岚宗　·　林清漪</span>
    <h2>丹霞药阁</h2><div class="coin">${icon('stone',20)}灵石 ${adv.growth.stones}</div></header>
    <div class="trade-tabs">${button('buy','购入',active?'primary':'')}${button('sell','出售',!active?'primary':'')}</div>
    <div class="shop-grid"><div class="shop-list">${rows||'<p>行囊里暂无可售之物。</p>'}</div>
    <div class="shop-detail">${data&&price?`
      ${itemIcon(id,64)}<h3>${data.name}</h3><p>${data.detail}</p>
      <div class="cost">每件 ${price} 灵石　·　持有 ${pack.count(id)}</div>
      ${button('trade-'+id+'-1',active?'购入一件':'出售一件','primary wide',active&&price>adv.growth.stones)}
      ${button('trade-'+id+'-5',active?'购入五件':'出售五件','wide',active?price*5>adv.growth.stones:pack.count(id)<5)}
      `:'<p>可出售多余的灵植、材料和常用丹药。</p>'}
    </div></div></section>`
}
