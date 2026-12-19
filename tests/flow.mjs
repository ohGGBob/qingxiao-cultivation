import assert from 'node:assert/strict'
import {nodeStage} from './node-stage.mjs'

const {g,doc,win,frame,down,up,press,click,until,finish}=await nodeStage()
try {
  assert.equal(g.ui.mode,'title')
  click('guide');assert.equal(g.ui.mode,'guide')
  click('close');click('settings')
  assert.equal(g.input.captureMouse,false)
  assert.ok(doc.querySelector('[data-key=captureMouse]'))
  for(const key of ['captureMouse','shake','invertY','fps','autoScale','showHints']){
    const input=doc.querySelector('[data-key='+key+']')
    const start=g.ui.settings[key]
    for(const value of [!start,start]){
      input.checked=value
      input.dispatchEvent(new win.Event('input',{bubbles:true}))
      assert.equal(g.ui.settings[key],value,key)
      if(key==='captureMouse')assert.equal(g.input.captureMouse,value)
    }
  }
  assert.equal(g.input.captureMouse,false)
  click('close');click('begin')
  assert.equal(g.ui.mode,'play')
  down('KeyW')
  until(()=>g.interactions.near?.id==='elder')
  up('KeyW')
  press('KeyF')
  assert.equal(g.ui.mode,'talk')
  const speaker=g.interactions.people.elder
  const q=speaker.model.rig.head.quaternion.clone(),time=aTime()
  function aTime(){return g.adventure.elapsed}
  let spoke=false
  for(let j=0;j<25;j++) {frame();spoke ||= speaker.model.face.voice.visible}
  assert.equal(aTime(),time)
  assert.ok(spoke&&q.angleTo(speaker.model.rig.head.quaternion)>.003)
  click('accept')
  assert.equal(speaker.model.face.voice.visible,false)
  assert.equal(g.adventure.journal.stage,1)
  press('Tab')
  for(const k of ['growth','bag','manuals','skills','alchemy','journal','map']) {
    click(k,'.book-nav ')
    assert.equal(g.ui.chapter,k)
  }
  const atlas=doc.getElementById('atlas')
  atlas.getBoundingClientRect=()=>({left:100,top:40,width:640,height:640})
  atlas.dispatchEvent(Object.assign(new win.Event('click',{bubbles:true}),{clientX:340,clientY:520}))
  const j=g.adventure.journal
  assert.equal(j.track,'pin')
  assert.equal(j.pin.x,-100);assert.equal(j.pin.z,200)
  click('unmark')
  assert.equal(j.track,'main')
  click('site-upper');click('mark-upper')
  assert.equal(j.pin.y,142)
  frame(14)
  const marker=g.adventure.saves.read('auto').journal
  assert.equal(marker.track,'pin');assert.equal(marker.pin.y,142)
  press('KeyJ');click('track-training')
  assert.equal(g.interactions.objective(g.position).name,'周师兄')
  press('KeyJ');click('track-medicine')
  assert.equal(g.interactions.objective(g.position).name,'林清漪')
  press('KeyJ');click('track-main')
  assert.equal(j.track,'main')
  console.log('PASS · placed and cleared map pin, saved sky altitude, tracked both side routes and returned to main quest')
  press('KeyR')
  until(()=>g.body.flight.mode==='glide')
  down('Space');down('ShiftLeft');frame(19);up('Space')
  down('KeyW');frame(32);up('KeyW');up('ShiftLeft')
  press('KeyR')
  until(()=>g.body.grounded)
  assert.ok(g.position.z<74)
  press('Escape');click('saves');click('write-one')
  const p=g.position.clone(),a=g.adventure
  assert.equal(a.saves.read('one').journal.stage,1)
  click('close');click('resume')
  down('KeyD');frame(21);up('KeyD')
  assert.ok(g.position.distanceTo(p)>3)
  press('Escape');click('saves');click('load-one');click('yes')
  assert.ok(g.position.distanceTo(p)<.2)
  assert.equal(a.journal.stage,1)
  const exported=a.saves.serialize(a.saves.read('one'))
  press('Escape');click('saves')
  const bad=new File(['{}'],'damaged.json',{type:'application/json'})
  await g.ui.importFile(bad)
  assert.equal(g.ui.mode,'saves')
  assert.equal(a.journal.stage,1)
  const good=new File([exported],'record.json',{type:'application/json'})
  await g.ui.importFile(good)
  assert.equal(g.ui.mode,'confirm')
  click('yes')
  assert.equal(a.journal.stage,1);assert.equal(g.ui.mode,'play')
  assert.equal(a.saves.read('auto').journal.stage,1)
  const before=a.elapsed
  win.dispatchEvent(new win.Event('blur'))
  assert.equal(g.ui.mode,'pause')
  assert.ok(!g.input.enabled)
  let draws=0
  const draw=g.render.draw.bind(g.render)
  g.render.draw=(...args)=>{draws++;draw(...args)}
  Object.defineProperty(doc,'hidden',{value:true,configurable:true})
  doc.dispatchEvent(new win.Event('visibilitychange'))
  frame(80)
  assert.equal(a.elapsed,before);assert.equal(draws,0)
  Object.defineProperty(doc,'hidden',{value:false,configurable:true})
  doc.dispatchEvent(new win.Event('visibilitychange'))
  frame(3)
  assert.ok(draws>0&&a.elapsed===before)
  click('resume')
  assert.ok(g.input.enabled)
  console.log('PASS · switch away saves and pauses, hidden tab has no render calls, explicit resume')
  press('KeyP')
  assert.equal(g.ui.mode,'photo')
  const still=g.adventure.elapsed
  for(const action of ['body','head','behind','landscape']){
    click('photo-'+action)
    const p=g.render.camera.position
    assert.ok(p.toArray().every(Number.isFinite)&&p.y>g.physics.terrain(p.x,p.z))
    assert.equal(g.model.root.visible,action!=='landscape')
  }
  click('photo-actor')
  assert.ok(g.model.root.visible)
  const beforeCamera=g.render.camera.position.clone()
  const pane=doc.querySelector('.photo-surface')
  pane.dispatchEvent(Object.assign(new win.Event('mousedown',{bubbles:true}),{button:0,clientX:150,clientY:100}))
  pane.dispatchEvent(Object.assign(new win.Event('mousemove',{bubbles:true}),{buttons:1,clientX:210,clientY:130}))
  frame(5)
  assert.ok(beforeCamera.distanceTo(g.render.camera.position)>.01)
  press('KeyH');assert.ok(pane.classList.contains('hide-frame'))
  press('KeyH')
  let png=0
  g.render.gl.domElement.toBlob=(_done,format)=>{assert.equal(format,'image/png');png++}
  click('photo-save')
  assert.equal(png,1)
  assert.equal(still,g.adventure.elapsed)
  press('KeyP')
  assert.equal(g.ui.mode,'play')
  assert.ok(g.model.root.visible&&g.flightFx.group.visible)
  console.log('PASS · still camera presets, virtual orbit, no-UI export request and return')
  console.log('PASS · title, controls, dialogue, seven menus, flight, local restore and portable save round-trip')
} finally {await finish()}
