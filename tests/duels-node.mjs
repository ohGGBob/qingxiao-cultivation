import assert from 'node:assert/strict'
import {nodeStage} from './node-stage.mjs'
const {g,click,press,down,up,until,frame,finish}=await nodeStage()
const a=g.adventure,c=g.combat,h=c.damage,b=g.body,enemy=g.enemies
const hits=[],warns=[]
const contact=c.onContact,warn=c.onWarn
c.onContact=e=>{contact(e);hits.push({kind:e.type,damage:e.value,enemy:e.target?.kind,action:c.action})}
c.onWarn=e=>{warn(e);warns.push(e.move)}
const reset=(x=87,z=-181)=>{
  c.reset();g.input.clear();g.effects.clear();g.battleUI.clear()
  hits.length=warns.length=0
  b.place(x,z)
  g.input.yaw=0;g.input.pitch=.15;g.camera.reset();h.grace=0;frame(2)
}
const opponent=(id,d)=>{
  reset()
  for(const e of enemy.list){
    if(e.id===id){e.home.set(87,14.09,-187);e.pos.copy(e.home);e.reset()}
    else if(e.id===22||e.id===4||e.id===5){e.home.set(300,120,300);e.pos.copy(e.home);e.reset()}
  }
  b.place(87,-187+d);frame(2)
}
try {
  click('begin')
  reset(-111,29.5)
  down('Mouse0')
  until(()=>!enemy.list[0].alive)
  up('Mouse0')
  assert.ok(hits.some(e=>e.action==='cut3'))
  assert.equal(a.growth.bag.fang,1)
  console.log('PASS · three-hit chain, strike costs, wolf reward',hits.map(v=>v.damage))
  reset(87,-178)
  press('KeyT');assert.ok(c.lock.locked?.boss)
  press('KeyE');until(()=>enemy.boss.hp<enemy.boss.spec.hp)
  assert.ok(c.cooldown.wave>0)
  assert.ok(h.qi<h.power.maxQi)
  const shotTime=c.lastStrike
  press('KeyE');frame(6)
  assert.equal(c.lastStrike,shotTime)
  until(()=>enemy.boss.move==='leap'&&enemy.boss.crossed)
  until(()=>h.hurt===0&&!c.action)
  down('Mouse2');until(()=>c.charge>.58);up('Mouse2')
  until(()=>hits.some(v=>v.kind==='heavy'))
  until(()=>!c.action&&h.hurt===0)
  press('KeyQ');until(()=>c.array.active);until(()=>!c.array.active)
  assert.ok(c.cooldown.array>10)
  assert.equal(hits.filter(v=>v.kind==='array').length,12)
  assert.equal(hits.filter(v=>v.kind==='burst').length,1)
  console.log('PASS · target lock, projectile, charging, sword array, cooldown and burst')
  for(const [id,name] of [[4,'maul'],[5,'throw']]){
    opponent(id,id===4?2.65:10)
    until(()=>hits.some(e=>e.kind==='enemy'))
    assert.ok(warns.includes(name))
    press('KeyQ');until(()=>c.array.active);until(()=>!c.array.active)
    if(enemy.list[id].alive)press('KeyE')
    until(()=>!enemy.list[id].alive)
    console.log('PASS ·',enemy.list[id].kind,name,hits[0].damage)
  }
  reset(3.76,101)
  const e=enemy.list[0];e.pos.set(3.76,29.105,93.7)
  let blocked=0
  c.onBlock=()=>{blocked++}
  c.projectiles.sword(0,false,2.24)
  for(let j=0;j<64;j++)c.projectiles.update(1/60)
  assert.equal(e.hp,109);assert.equal(blocked,1)
  console.log('PASS · projectile intercepted by gate post')
  const prior=structuredClone(a.growth)
  opponent(22,10)
  until(()=>!h.alive,950);until(()=>g.ui.mode==='defeat')
  assert.ok(!b.flight.active)
  assert.ok(!a.save('one').ok)
  click('revive')
  assert.equal(g.ui.mode,'play');assert.equal(h.hp,h.power.maxHp)
  assert.deepEqual(a.growth,prior)
  assert.equal(b.position.z,121)
  console.log('PASS · guardian kills player, no dead save, revival and retained items')
}finally{await finish()}
