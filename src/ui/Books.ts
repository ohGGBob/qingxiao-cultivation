import { Adventure } from '../core/Adventure'
import { items, details, itemIds, Item, pills, Pill, formulae, bundleString, rewardString } from '../data/items'
import { manuals, realms, roots } from '../data/realms'
import { skills, Technique } from '../data/skills'
import { mainStory, sideStories, storyRewards, questName } from '../data/quests'
import { button, icon, itemIcon, line, keycap, closeButton } from './Art'
import { caches } from '../data/discoveries'
import { vistas } from '../data/vistas'
import { echoes } from '../data/echoes'
import { lampTitle, lampReward } from '../data/lantern'

export const chapters={
  growth:['修行','soul'],bag:['行囊','bag'],manuals:['功法','manual'],skills:['神通','skills'],alchemy:['炼丹','flask'],journal:['游历','journal'],map:['舆图','map']
} as const
export type Chapter=keyof typeof chapters
export const chapterIds=Object.keys(chapters) as Chapter[]
export class Books {
  selected:Item='health'
  recipe:Pill='foundation'
  note='main'
  constructor(private adv:Adventure){}
  page(chapter:Chapter) {
    const d=this.adv.growth
    const links=chapterIds.map(id=>button(id,icon(chapters[id][1],22)+'<span>'+chapters[id][0]+'</span>','book-link '+(chapter===id?'active':''))).join('')
    const content=chapter==='growth'?this.growth():chapter==='bag'?this.bag():chapter==='manuals'?this.manuals():chapter==='skills'?this.skills():chapter==='alchemy'?this.alchemy():chapter==='journal'?this.journal():''
    return `<section class="book-frame paper ${chapter}-book">
      <header class="book-head"><h2>${icon(chapters[chapter][1],33)}${chapters[chapter][0]}</h2><div class="book-currency">${icon('soul',20)}修为 <b>${d.xp}</b>${icon('stone',20)}灵石 <b>${d.stones}</b></div>${closeButton()}</header>
      <nav class="book-nav">${links}</nav>
      <div class="book-page">${content}</div>
    </section>`
  }
  growth() {
    const a=this.adv,c=a.cultivation,d=a.growth,p=c.power,g=c.realm.gate
    const rank=realms.map((r,i)=>`<span class="${i<=d.realm?'reached':''} ${i===d.realm?'current':''}"><i></i>${r.name}</span>`).join('')
    const rootsPanel=roots.map((r,i)=>`<button class="affinity ${i===d.affinity?'chosen':''}" data-do="attune-${i}" ${d.attuned&&i===d.affinity?'disabled':''}>
      <b>${r.name}</b><span>${r.effect}</span>${i===d.affinity?icon('check',18):''}</button>`).join('')
    return `<div class="growth-grid">
      <div class="profile-panel"><div class="eyebrow">青岚宗　·　剑修</div><h2>沈行舟</h2>
        <div class="names">${c.root.title} · ${c.root.name}</div>
        <div class="stat-grid">${line('气血上限',p.maxHp)}${line('灵力上限',p.maxQi)}${line('攻击',p.attack)}
          ${line('减伤',Math.round(p.guard*100)+'%')}${line('会心',Math.round(p.crit*100)+'%')}${line('灵力回复',p.regen.toFixed(1)+'/秒')}</div>
        ${line('运转功法',manuals[d.manual].name)}${line('法宝',d.relic?items[d.relic].name:'尚未佩戴')}
        <div class="book-actions">${button('manuals','参悟功法')}${button('bag','查看行囊')}</div>
      </div>
      <div class="realm-panel"><div class="eyebrow">问道之路</div><h2>${c.realm.name}<small>${c.realm.art}</small></h2>
        <div class="realm-progress">${rank}</div>
        ${g?`
        <div class="xp-caption"><span>修为</span><strong>${d.xp} / ${g.xp}</strong></div><div class="xp-track"><i style="width:${c.percent*100}%"></i></div>
        <h3>突破至${c.next!.name}</h3>
        <p>${c.next!.art}　${c.next!.effect}</p>
        <div class="reqs">${this.need(c.pack.count(g.pill),1,items[g.pill].name)}${this.need(d.stones,g.stones,'灵石')}</div>
        <div class="book-actions">${button('recipe-'+g.pill,'前往炼丹')}${button('ascend','突破境界','primary',c.missing().length>0)}</div>
        `:`<div class="verse">灵台清明，万法归一。</div><p>已臻化神。余下修为可用于提升神通。</p>`}
      </div>
      <div class="root-panel"><h3>感应灵根<small>${d.attuned?'重新感应需 24 灵石':'首次择定免费'}</small></h3><div class="affinities">${rootsPanel}</div></div>
    </div>`
  }
  private need(have:number,n:number,text:string){
    return `<span class="require ${have<n?'short':''}">${text}　<b>${have} / ${n}</b></span>`
  }
  bag() {
    const {cultivation:c,growth:d}=this.adv
    const ids=itemIds.filter(id=>c.pack.count(id)>0)
    const id=ids.includes(this.selected)?this.selected:ids[0]
    const cards=ids.map(i=>`<button data-do="item-${i}" class="bag-cell ${i===id?'chosen':''}">
      ${itemIcon(i,44)}<span>${items[i].name}</span><b>${c.pack.count(i)}</b>${d.relic===i?'<em>佩戴</em>':''}</button>`).join('')
    const item=id?details(id):undefined
    let action=''
    if(item){
      if(id==='health'||id==='mana')action=button('drink-'+id,'服用一枚','primary wide')
      else if(item.group==='法宝')action=button('equip-'+id,d.relic===id?'卸下':'佩戴','primary wide')
      else if(item.group==='功法')action=button('study-'+manuals.findIndex(m=>'book' in m&&m.book===id),'研习并运转','primary wide')
      else if(item.group==='丹药')action=button('growth','前往突破','primary wide')
      else if(item.group!=='信物')action=button('alchemy','前往炼丹','wide')
    }
    return `<div class="two-pane">
      <div><h3>随身物品 <small>${ids.length} 种</small></h3>
        <div class="bag-cells">${cards||'<p>行囊空空，去山中寻些灵植吧。</p>'}</div>
      </div>
      <aside class="detail-box">${item?`
        <div class="item-show">${itemIcon(id,78)}</div><span class="eyebrow">${item.group}　·　持有 ${c.pack.count(id)}</span>
        <h2>${item.name}</h2><p>${item.detail}</p>${action}
        `:'<p>药圃与竹谷里都有凝露草。</p>'}</aside>
    </div>`
  }
  manuals() {
    const {growth:d,cultivation:c}=this.adv
    return `<h3>功法阁 <small>同一时间可运转一门功法</small></h3><div class="manual-list">${manuals.map((m,i)=>{
      const learned=d.learned.includes(i),known=learned||'book' in m&&c.pack.count(m.book)>0,active=i===d.manual
      return `<article class="manual ${active?'selected':''}"><div class="manual-icon">${icon('manual',45)}</div>
        <div><span class="eyebrow">${learned?'已参悟':m.source}</span><h3>${m.name}</h3><p>${m.effect}</p></div>
        ${button('study-'+i,active?'运转中':learned?'运转':known?'研习并运转':'未取得',known&&!active?'primary':'',active||!known)}</article>`
    }).join('')}</div>`
  }
  skills() {
    const {growth:d,cultivation:c}=this.adv
    return `<h3>剑道神通 <small>当前境界可修至第 ${c.rankCost('wave').cap} 重</small></h3><div class="techniques">${(['blade','wave','array'] as Technique[]).map(id=>{
      const s=skills[id],cost=c.rankCost(id),rank=d.ranks[id],full=rank===cost.cap
      const power=id==='blade'?c.power.bladeScale:id==='wave'?c.power.waveScale:c.power.arrayScale
      return `<article><div class="skill-emblem">${icon(id,58)}</div>
        <h3>${s.name}　${keycap(s.key)}</h3><b>第 ${rank} 重</b>
        <p>${id==='array'?'锁定前方目标，'+(12+c.power.extraSwords)+' 柄飞剑落下后引爆阵心。':s.text}</p>
        ${line('增伤',Math.round((power-1)*100)+'%')}
        ${'cost' in s?line('灵力',s.cost)+line('冷却',(s.cooldown*c.power.cooldown).toFixed(1)+' 秒'):line('连击','三式')+line('蓄力','右键 / L')}
        <div class="rank-price">${full?'已达当前境界上限':'消耗 '+cost.xp+' 修为 · '+cost.stones+' 灵石'}</div>
        ${button('upgrade-'+id,rank===6?'已圆满':'提升一重','primary wide',full||d.stones<cost.stones||d.xp<cost.xp)}
      </article>`
    }).join('')}</div>`
  }
  alchemy() {
    const {growth:d,cultivation:c}=this.adv,id=this.recipe,f=formulae[id]
    const req=(Object.keys(f.materials) as Item[]).map(v=>this.need(c.pack.count(v),(f.materials as Partial<Record<Item,number>>)[v]!,items[v].name)).join('')
    const missing=Object.keys(c.pack.need(f.materials)).length>0
    return `<div class="two-pane">
      <div><h3>随身丹炉 <small>已炼制 ${d.brewed} 炉</small></h3>
      <div class="formula-list">${pills.map(k=>`<button data-do="recipe-${k}" class="formula ${k===id?'chosen':''}">${itemIcon(k,34)}
        <div><b>${items[k].name}</b><small>${bundleString(formulae[k].materials)}</small></div>
        <em>有 ${c.pack.count(k)}</em></button>`).join('')}</div></div>
      <aside class="detail-box">
        ${itemIcon(id,62)}<h2>${items[id].name}</h2><p>${items[id].detail}</p>
        <div class="reqs stack">${req}${this.need(d.stones,f.cost,'灵石')}</div>
        ${button('brew-'+id,'开炉炼制 × '+f.yield,'primary wide',missing||d.stones<f.cost)}
        ${pills.indexOf(id)>1?button('growth','查看突破所需','wide'):''}
      </aside></div>`
  }
  journal(){
    const {journal:j,quests:q}=this.adv
    const side=sideStories.map((s,i)=>{
      const state=i===0?j.lessons:j.medicine
      const goal=i===0?(j.practiced===3?'回报周师兄':'演武场三连斩 '+(j.practiced&1?'✓':'○')+'　剑气斩 '+(j.practiced&2?'✓':'○')):(q.medicineReady?'交付回春丹':'亲手炼丹，备好回春丹')
      return `<article class="journal-side"><span class="eyebrow">支线 · ${state===0?'待接取':state===1?'进行中':'已完成'}</span>
        <h3>${s.name}</h3><p>${state===0?s.brief:state===1?goal:s.text}</p>
        <small>${rewardString(s.reward)}</small>
        ${state===2?'':button('track-'+(i===0?'training':'medicine'),j.track===(i===0?'training':'medicine')?'追踪中':'追踪支线','track-task',j.track===(i===0?'training':'medicine'))}</article>`
    }).join('')
    const found=caches.filter(c=>j.opened.includes(c.id))
    return `<div class="two-pane journal-main"><div>
      <span class="eyebrow">主线卷一　·　${j.stage===6?'已完成':j.stage?'进行中':'待接取'}</span><h2>${questName}</h2>
      <p>${q.chapter.text}</p><b class="objective-copy">${q.label}</b>
      <div class="story-path">${mainStory.slice(1,6).map((s,k)=>`
      <div class="${j.stage>k+1?'done':j.stage===k+1?'active':''}"><span>${j.stage>k+1?icon('check',17):k+1}</span><b>${s.heading}</b>
      <small>${s.goal}</small></div>`).join('')}</div>
      <p class="benefits">${rewardString(storyRewards[6])}</p><div class="book-actions">${button('map','在舆图上查看','primary')}${j.track!=='main'?button('track-main',j.stage===6?'结束追踪':'追踪主线'):''}</div>
      ${j.stage===6?`<article class="journal-side echo-list"><h3>守山回响</h3>
        <p>在远古遗迹的星纹石碑处重温守陵之战。</p>
        ${echoes.map((e,i)=>line(e.name,j.timesBest[i]?j.timesBest[i].toFixed(1)+' 秒':'尚无记录')).join('')}
        ${button('mark-ruins','追踪石碑','track-task')}</article>`:''}
    </div>
    <aside>${side}
      <article class="journal-side"><span class="eyebrow">御剑送灯</span><h3>${lampTitle}</h3>
        <p>${this.adv.lantern.state?'沿着金色灯门飞往望月台。按 X 可放弃本次送灯。':'向演武场的周师兄领灯，经云上仙阙前往望月台。'}</p>
        <small>${j.lampTime?'最快送达　'+j.lampTime.toFixed(1)+' 秒':'首送　'+rewardString(lampReward)}</small>
      </article>
      <article class="journal-side"><span class="eyebrow">云岫拾遗</span><h3>宝匣 ${found.length} / ${caches.length}</h3>
        ${found.map(site=>`<details><summary>${site.name}</summary><p>${site.lore}</p></details>`).join('')||'<p>探访古洞、剑冢与浮山，寻觅旧日手迹。</p>'}
      </article>
      <article class="journal-side"><span class="eyebrow">御剑访碑</span><h3>云岫四景 ${j.seen.length} / 4</h3>
      ${vistas.map(v=>j.seen.includes(v.id)?`<details><summary>${v.name}　·　${v.title}</summary><p>${v.story}</p></details>`:
        `<div class="vista-entry"><span>${v.name}　${v.sector}</span>${button('mark-'+v.id,'追踪','track-task')}</div>`).join('')}
      </article>
    </aside></div>`
  }
}
