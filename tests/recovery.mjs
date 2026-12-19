import assert from 'node:assert/strict'
import {nodeStage} from './node-stage.mjs'

const {g,doc,win,load,click,press,down,until,frame,finish}=await nodeStage()
try {
  const {showRecovery}=await load('ui/Recovery')
  const a=g.adventure
  click('begin')
  down('KeyW')
  until(()=>g.interactions.near?.id==='elder')
  press('KeyF');click('accept')
  down('KeyW')
  frame(11)
  assert.ok(g.input.heldKey('KeyW'))
  const boot=doc.getElementById('boot')
  boot.hidden=true
  let failures=0
  g.onFailure=err=>{
    assert.equal(err.message,'Synthetic draw failure')
    showRecovery(boot,g,'测试中断')
    failures++
  }
  g.render.draw=()=>{throw new Error('Synthetic draw failure')}
  frame()
  const last=g.position.clone(),dur=a.elapsed
  assert.equal(failures,1)
  assert.ok(!boot.hidden&&boot.querySelector('[data-retry]')&&boot.textContent.includes('已自动保存'))
  assert.ok(!g.input.enabled&&!g.input.heldKey('KeyW'))
  const saved=a.saves.read('auto')
  assert.equal(saved.journal.stage,1)
  assert.equal(saved.playtime,dur)
  press('KeyB')
  press('KeyR')
  win.dispatchEvent(new win.Event('focus'))
  frame(9)
  assert.ok(g.position.equals(last)&&a.elapsed===dur&&failures===1)
  const count=boot.childElementCount
  showRecovery(boot,g,'重复异常')
  assert.ok(!boot.textContent.includes('重复')&&boot.childElementCount===count)
  const blocked=doc.createElement('div')
  a.saves.storage=()=>{throw new Error('Storage denied')}
  showRecovery(blocked,g,'再次测试')
  assert.ok(blocked.textContent.includes('请先导出当前进度')&&blocked.querySelectorAll('button').length===2)
  const early=doc.createElement('div')
  showRecovery(early,undefined,'WebGL 2 不可用')
  assert.equal(early.querySelectorAll('button').length,1)
  assert.ok(early.textContent.includes('WebGL 2'))
  console.log('PASS · simulated draw failure stops controls and updates. Active game saved, export fallback offered on storage denial, early retry available.')
}finally{await finish()}
