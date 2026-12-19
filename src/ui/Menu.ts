import { Adventure } from '../core/Adventure'
import { slots, slotNames } from '../core/SaveStore'
import { realms } from '../data/realms'
import { button, icon, closeButton, minutes, keycap } from './Art'
import { Settings } from '../core/Settings'
export function realmText(realm:number) {return realms[realm].name}
export function pauseMenu(a:Adventure) {
  return `<section class="pause-panel paper">
    ${closeButton()}<div class="eyebrow">青岚宗　·　${a.cultivation.realm.name}</div><h2>暂歇</h2>
    ${button('resume','继续游历　'+keycap('Esc'),'primary wide')}
    ${button('growth',icon('soul',21)+' 修行与行囊','wide')}
    ${button('map',icon('map',21)+' 云岫舆图','wide')}
    ${button('saves',icon('save',21)+' 保存与读取','wide')}
    ${button('rest',icon('moon',21)+' 调息与时辰','wide')}
    ${button('photo',icon('compass',21)+' 云岫留影　'+keycap('P'),'wide')}
    ${button('guide',icon('manual',21)+' 操作指引','wide')}
    ${button('settings',icon('settings',21)+' 游戏设置','wide')}
    ${button('title',icon('return',21)+' 保存并返回标题','wide')}
    <small>游历时长　${minutes(a.elapsed)}</small></section>`
}
export function settingsMenu(s:Settings) {
  const range=(key:keyof Settings,name:string,sensitivity=false)=>`
    <label class="setting-field"><span>${name}</span>
    <input type="range" data-key="${key}" min="${sensitivity?25:0}" max="${sensitivity?250:100}" step="1" value="${Math.round(Number(s[key])*100)}">
    <output>${Math.round(Number(s[key])*100)}%</output></label>`
  const toggle=(key:keyof Settings,name:string)=>`<label class="setting-field"><span>${name}</span><input type="checkbox" data-key="${key}" ${s[key]?'checked':''}></label>`
  return `<section class="settings-panel paper">
    ${closeButton()}<h2>游戏设置</h2>
    <div class="setting-group">
      <h3>画面与镜头</h3>
      <label class="setting-field"><span>画面质量</span><select data-key="quality">${([['high','清丽 · 高'],['medium','均衡 · 中'],['low','轻快 · 低']]).map(([v,title])=>'<option value="'+v+'" '+(s.quality===v?'selected':'')+'>'+title+'</option>').join('')}</select></label>
      ${toggle('autoScale','动态分辨率')}${range('sensitivity','鼠标灵敏度',true)}${toggle('invertY','反转纵向镜头')}
      ${toggle('shake','战斗镜头震动')}${toggle('fps','显示帧率与分辨率')}
      ${toggle('captureMouse','锁定鼠标至游戏内')}${toggle('showHints','显示操作提示')}
      <h3>声音</h3>
      ${range('volume','总音量')}${range('music','乐曲')}${range('ambience','环境音')}${range('sound','动作与界面')}
      ${toggle('mute','静音')}
    </div>
    <div class="book-actions">${button('defaults','恢复默认')}${button('close','完成','primary')}</div>
  </section>`
}
export function guideMenu() {
  const blocks=[
    ['山间行游',['WASD','沿镜头方向移动'],['鼠标','环视，滚轮调整距离'],['方向键','转动镜头'],['Shift / Z','冲刺 / 切换步行'],['Space','跳跃，可跃过地波'],['C / Ctrl','闪避，有短暂无敌']],
    ['霁月剑诀',['左键 / K','普攻，按住打出三段'],['右键 / L','按住蓄力，松开发剑气'],['E','剑气斩'],['Q','万剑归宗'],['T / 中键','锁定或解除锁定'],['1 / 2','回春丹 / 清心丹']],
    ['御剑',['R','起飞，再按自动下降着陆'],['Space','升高'],['C / Ctrl','下降或俯冲'],['Shift','催动飞剑加速']],
    ['修行',['F','交谈、采集、开匣、调查'],['Tab / B','修行 / 行囊'],['M / J','舆图 / 游历录'],['P / H','进入留影 / 隐藏留影面板'],['Esc','暂停、存取、设置或关闭页面']]
  ] as const
  return `<section class="guide-panel paper">${closeButton()}<h2>操作指引</h2><div class="guide-grid">
    ${blocks.map(([name,...rows])=>`<article><h3>${name}</h3>${rows.map(([k,v])=>'<div>'+keycap(k)+v+'</div>').join('')}</article>`).join('')}
    </div>
    <p class="help-copy">开局走近顾长老按 F。菜单可用 ↑ ↓ 选择，回车确认。靠近画面左右边缘可持续转向，鼠标锁定默认关闭。移动时推荐用 C，避开浏览器快捷键。落地后可战斗与采集。</p>
    ${button('close','我知道了','primary wide')}</section>`
}
export function saveMenu(a:Adventure) {
  return `<section class="paper save-panel">${closeButton()}<span class="eyebrow">此浏览器本地存储</span><h2>游历存档</h2>
    ${slots.map(key=>{
      const s=a.saves.read(key)
      const time=s?new Date(s.when).toLocaleString('zh-CN',{hour12:false}):''
      return `<article><div><b>${slotNames[key]}</b>　${s?realmText(s.growth.realm):'空位'}
        <small>${s?time+'　'+minutes(s.playtime)+'　修为 '+s.growth.xp:'尚无记录'}</small></div>
        ${key!=='auto'&&a.running?button('write-'+key,'保存'):''}${button('export-'+key,'导出','',!s)}${button('load-'+key,'读取','primary',!s)}</article>`
    }).join('')}
    <div class="save-utilities">
      <p>${a.running?'直接导出当前进度，无需先写入档位。换浏览器或设备时，可导入此文件。':'选择本机的青霄问道 JSON 存档。确认后载入该进度。'}</p>
      <input id="bring-save" type="file" accept=".json,application/json" hidden>
      ${a.running?button('export-current','导出当前进度','primary'):''}
      ${button('import','导入存档')}
    </div></section>`
}
