import type { Game } from '../core/Game'
import { requestDownload } from './Download'

/** This fallback only uses DOM and save data. No WebGL access after a loss. */
export function showRecovery(boot:HTMLElement,game:Game|undefined,reason:string) {
  if(boot.dataset.recovery)return
  boot.dataset.recovery='true'
  boot.hidden=false
  boot.innerHTML=`<section class="recovery">
    <h1>青霄问道</h1><p class="reason"></p><p class="progress"></p>
    <div><button type="button" class="ink-btn primary" data-retry>重新载入</button></div>
  </section>`
  const note=boot.querySelector<HTMLElement>('.progress')!
  boot.querySelector<HTMLElement>('.reason')!.textContent=reason
  boot.querySelector('[data-retry]')!.addEventListener('click',()=>location.reload())
  if(!game) return
  try {game.halt()}catch(err){console.error(err)}
  const a=game.adventure
  if(!a.running||!game.combat.damage.alive) {
    note.textContent='重新载入后可从最近一次有效存档继续。'
    return
  }
  try {
    const snapshot=a.capture()
    const raw=a.saves.serialize(snapshot)
    const stored=a.saves.write('auto',snapshot).ok
    note.textContent=stored?'已自动保存。重新载入后选择「继续游历」。':'本地存储不可用，请先导出当前进度，再重新载入并导入存档。'
    const exportButton=document.createElement('button')
    exportButton.type='button'
    exportButton.className='ink-btn'
    exportButton.textContent='导出当前进度'
    exportButton.addEventListener('click',()=>{
      try {
        requestDownload(new Blob([raw],{type:'application/json'}),'青霄问道-恢复进度-'+snapshot.when+'.json')
        note.textContent='请确认浏览器已下载存档，再重新载入。'
      }catch{
        note.textContent=stored?'下载受限，已有自动存档。':'下载和存档均受限。请允许下载后再次导出。'
      }
    })
    boot.querySelector('[data-retry]')!.before(exportButton)
  } catch {
    note.textContent='此次进度未能通过校验，已保留之前的存档。'
  }
}
