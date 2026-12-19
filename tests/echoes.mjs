import assert from 'node:assert/strict'
import {nodeStage} from './node-stage.mjs'
const {g,doc,click,frame,until,press,down,up,finish,load}=await nodeStage()
const {echoes}=await load('data/echoes')
const a=g.adventure,q=a.quests,b=g.body,c=g.combat,h=c.damage,boss=g.enemies.boss
function visit(){
  const s=g.interactions.stone.position
  b.place(s.x,s.z+1.8)
  g.input.yaw=0;g.camera.reset();frame(5)
  assert.equal(g.interactions.near?.id,'stone')
  press('KeyF')
}
function win(tier) {
  let phase=false
  const spec=echoes[tier-1]
  press('KeyT');press('KeyQ');down('Mouse0')
  for(let j=0;j<1500&&boss.alive&&h.alive;j++){
    phase ||= boss.rage
    if(!c.lock.locked)press('KeyT')
    if(h.hp<h.power.maxHp*.38&&a.cultivation.pack.count('health')&&!a.cultivation.drinkCooldown)press('Digit1')
    if(!b.cooldown && boss.attacking && boss.windup-boss.timer<.214 && c.action!=='array'){
      if(['quake','enrage'].includes(boss.move)){
        if(b.grounded)press('Space')
      }else press('KeyC')
    }
    if(!c.action||c.action.startsWith('cut')){
      if(!c.cooldown.array&&h.qi>=54)press('KeyQ')
      else if(!c.cooldown.wave&&h.qi>=16)press('KeyE')
    }
    const walk=g.position.distanceTo(boss.pos)>2.94
    if(walk)down('KeyW');else up('KeyW')
    frame()
  }
  up('Mouse0');up('KeyW')
  console.log('echo',tier,'boss',boss.hp,'max',spec.hp,'player',Math.ceil(h.hp),'best',a.journal.timesBest[tier-1])
  assert.ok(h.alive&&!boss.alive&&phase)
  until(()=>!c.action&&!c.enemies.fighting&&b.grounded)
  frame(44)
  assert.equal(a.journal.tally.boss,1)
  assert.equal(a.journal.stage,6)
  assert.equal(a.growth.bag.mirror,1)
  assert.equal(a.growth.bag.heart,1)
  assert.ok(!a.trial.active)
}
try{
  click('begin')
  assert.ok(!a.trial.start(1).ok)
  q.accept()
  for(const o of g.interactions.plants)q.collect(o.id,o.type,140)
  for(const e of g.enemies.list)q.slain(e.kind)
  for(const chest of g.interactions.chests)q.open(chest.id,chest.data.reward)
  q.inspect();q.report()
  a.cultivation.equip('mirror');a.cultivation.study(1)
  a.trial.restore()
  for(const echo of echoes){
    const gate=a.cultivation.realm.gate
    assert.ok(a.cultivation.brew(gate.pill).ok)
    assert.ok(a.cultivation.breakthrough().ok)
    until(()=>g.ui.playing)
    const tier=echo.tier,toStart=a.growth.xp
    visit()
    if(tier<4)assert.ok(doc.querySelector('[data-do="trial-'+(tier+1)+'"]').hasAttribute('disabled'))
    click('trial-'+tier)
    assert.equal(boss.maxHp,echo.hp)
    assert.equal(a.trial.state.tier,tier)
    if(tier===1) {
      press('KeyR')
      assert.ok(!boss.alive&&!a.trial.active)
      assert.equal(a.journal.timesBest[0],0)
      visit();click('trial-1')
      press('KeyE')
      until(()=>boss.hp<boss.maxHp)
      const hp=boss.hp
      press('Escape');click('saves');click('write-two')
      click('load-two');click('yes')
      assert.equal(boss.hp,hp);assert.equal(a.trial.state.tier,1)
    }
    win(tier)
    assert.equal(a.growth.xp,toStart+echo.reward.xp)
    assert.ok(a.journal.timesBest[tier-1]>0)
    if(tier===1){
      const prior=a.growth.xp,oldBest=a.journal.timesBest[0]
      visit();click('trial-1');win(1)
      assert.ok(a.journal.timesBest[0]<=oldBest)
      assert.equal(a.growth.xp,prior)
    }
  }
  press('Escape');click('title');click('continue')
  assert.ok(a.journal.timesBest.every(t=>t>0))
  assert.equal(boss.hp,0)
  console.log('PASS · challenge gates, flight exit, saved trial, all tiers, no duplicated rewards')
}finally{await finish()}
