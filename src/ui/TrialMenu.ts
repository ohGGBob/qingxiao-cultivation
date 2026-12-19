import { echoes } from '../data/echoes'
import { realms } from '../data/realms'
import { rewardString } from '../data/items'
import { Adventure } from '../core/Adventure'
import { button, closeButton, icon } from './Art'

export function trialMenu(adv:Adventure) {
  const marks=adv.journal.timesBest
  return `<section class="save-panel trial-menu paper">${closeButton()}
    <span class="eyebrow">星纹石碑　·　心境试炼</span>
    <h2>守山回响</h2>
    <p>碑里留下的是长年昔日的剑意。启阵后气血和灵力回满，御剑或离开石阵会结束本次挑战。每一重只在首次获胜时给予奖励。</p>
    ${echoes.map((e,i)=>{
      const locked=e.tier>Math.max(1,adv.growth.realm)
      return `<article><div><b>${e.name}</b>　${marks[i]?marks[i].toFixed(1)+' 秒':realms[e.tier].name+' · '+e.hp+' 气血'}
        <small>${marks[i]?'首胜奖励已领取':rewardString(e.reward)}</small></div>
        ${button('trial-'+e.tier,locked?realms[e.tier].name+'开启':marks[i]?'再战':'启阵',locked?'':'primary',locked)}</article>`
    }).join('')}
    ${button('reread',icon('journal',18)+'重读碑文','wide')}
    </section>`
}
