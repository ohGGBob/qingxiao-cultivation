import assert from 'node:assert/strict'
import {nodeStage} from './node-stage.mjs'

const {g,doc,win,load,frame,press,down,up,until,click,finish,memory}=await nodeStage()
const {parseSave}=await load('core/SaveStore')
const a=g.adventure,store=a.saves
const files=[]
let pending
const createUrl=URL.createObjectURL,revoke=URL.revokeObjectURL,nativeClick=win.HTMLAnchorElement.prototype.click
try {
  // Intercept the URL and anchor in memory. Nothing is written or downloaded.
  URL.createObjectURL=blob=>{pending=blob;return 'blob:in-memory-test'}
  URL.revokeObjectURL=()=>{}
  win.HTMLAnchorElement.prototype.click=function(){
    assert.ok(doc.body.contains(this))
    assert.equal(this.href,'blob:in-memory-test')
    files.push({blob:pending,name:this.getAttribute('download')})
  }
  click('saves')
  assert.equal(doc.querySelector('[data-do="export-current"]'),null)
  click('close');click('begin')
  down('KeyW');until(()=>g.interactions.near?.id==='elder');up('KeyW')
  press('KeyF');click('accept')
  press('Escape');click('saves');click('write-one');click('export-one')
  assert.equal(files[0].blob.type,'application/json')
  assert.ok(files[0].name.includes('存档一'))
  const manual=parseSave(await files[0].blob.text())
  assert.ok(manual&&manual.journal.stage===1)
  const before=new Map(memory)
  const storage=store.storage
  store.storage=()=>{throw new Error('Storage not granted')}
  click('close');click('resume')
  press('KeyR')
  until(()=>g.body.flight.mode==='glide')
  down('Space');frame(15);up('Space')
  const y=g.position.y
  assert.ok(y>35)
  press('Escape');click('saves')
  assert.ok(doc.querySelector('[data-do="export-auto"]').hasAttribute('disabled'))
  click('write-two')
  assert.ok(g.ui.toasts.textContent.includes('存档失败'))
  assert.ok(store.error.includes('阻止读取本地存档'))
  click('export-current')
  assert.equal(files.length,2)
  assert.ok(files[1].name.includes('当前进度'))
  const portable=await files[1].blob.text()
  const inFlight=parseSave(portable)
  assert.ok(inFlight.player.flight && inFlight.player.y===y)
  assert.deepEqual(memory,before)
  assert.equal(doc.querySelector('a[download]'),null)
  console.log('PASS · stored-slot export and a fresh in-flight snapshot with denied local storage')
  const file=new File([portable],'portable.json',{type:'application/json'})
  await g.ui.importFile(file)
  click('cancel')
  assert.equal(g.ui.mode,'saves')
  let done
  const delayed=g.ui.importFile({size:8,text:()=>new Promise(resolve=>{done=resolve})})
  click('close');click('saves')
  done(portable);await delayed
  assert.equal(g.ui.mode,'saves')
  await g.ui.importFile(file)
  click('yes')
  assert.ok(g.body.flight.active&&Math.abs(g.position.y-y)<.2)
  assert.ok(g.ui.toasts.textContent.includes('仅在当前页面有效'))
  assert.deepEqual(memory,before)
  store.storage=storage
  press('Escape');click('saves')
  await g.ui.importFile(file)
  click('yes')
  assert.ok(store.read('auto').player.flight)
  assert.deepEqual(store.read('one'),manual)
  console.log('PASS · cancel, stale import ignored, session-only import, storage recovery and unchanged manual slot')
  press('KeyR')
  until(()=>g.body.grounded)
  press('KeyP')
  g.render.gl.domElement.toBlob=(cb,type)=>cb(new Blob([new Uint8Array([1,2])],{type}))
  click('photo-save')
  assert.ok(files.at(-1).name.endsWith('.png'))
  assert.equal(files.at(-1).blob.type,'image/png')
  g.render.gl.domElement.toBlob=()=>{throw new Error('Export disabled')}
  click('photo-save')
  assert.ok(g.ui.toasts.textContent.includes('无法保存画面'))
  press('KeyP')
  assert.equal(g.ui.mode,'play')
  console.log('PASS · photo export request and denied download path, using dummy image bytes')
}finally{
  win.HTMLAnchorElement.prototype.click=nativeClick
  URL.createObjectURL=createUrl;URL.revokeObjectURL=revoke
  await finish()
}
