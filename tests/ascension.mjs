import {nodeStage} from './node-stage.mjs'
import {studio,panel} from './cpu-raster.mjs'
import assert from 'node:assert/strict'
const {g,click,press,frame,until,finish,load}=await nodeStage()
const {adventure:a,body:b,combat:c}=g
const poses=[]
const realmCheck=index=>{
  assert.equal(a.growth.realm,index)
  assert.equal(c.damage.power.realm,index)
  assert.equal(g.model.insignia.emblem.visible,index>0)
  assert.equal(c.damage.power.extraSwords,[0,2,2,4,8][index])
  const events=[]
  const prev=b.onEvent
  b.onEvent=e=>{events.push(e);prev(e)}
  press('Space');frame(3)
  assert.equal(events[0],'jump')
  const extra=[0,1,1,1,2][index]
  for(let k=0;k<3;k++){press('Space');frame(3)}
  assert.equal(events.filter(e=>e==='airStep').length,extra,'extra jumps at realm '+index)
  until(()=>b.grounded)
  frame(11)
  events.length=0
  press('Space');frame(3);press('KeyC')
  assert.equal(events.includes('dodge'),index>=2)
  if(index>=2)assert.ok(Math.abs((index>=3?.58:.7667)-b.cooldown)<.119)
  until(()=>b.grounded&&!b.cooldown)
  b.onEvent=prev
  // Reset the test location only, to keep the successive air dodges clear of the gate.
  b.place(0,121);g.input.yaw=0;g.animation.reset()
  frame(13)
  poses.push(studio(g.model.root,{width:260,height:396,y:1.16,elevation:.055,distance:2.49,angle:.05,ss:1.36}))
  c.array.cast(0)
  assert.equal(c.array.count,[12,14,14,16,20][index])
  c.array.reset()
  console.log('realm',index,'air steps',extra,'swords',c.array.count,'stats',c.damage.power.maxHp,c.damage.power.attack)
}
try{
  click('begin')
  realmCheck(0)
  // Content budget: one visit to each production plant/cache/spawn. Simulate reward
  // events only. No manually added XP, stones, ingredients or instant realm transition.
  const q=a.quests
  assert.ok(q.accept().ok)
  for(const plant of g.interactions.plants)q.collect(plant.id,plant.type,140)
  for(const chest of g.interactions.chests)q.open(chest.id,chest.data.reward)
  for(const e of g.enemies.list)q.slain(e.kind)
  q.inspect();assert.ok(q.report().ok)
  console.log('one pass yield',a.growth.xp,a.growth.stones,a.growth.bag)
  assert.equal(q.log.stage,6)
  const seen=new Set(Object.keys(a.growth.bag))
  const {itemIds}=await load('data/items')
  for(let i=1;i<5;i++){
    const gate=a.cultivation.realm.gate
    press('Tab')
    click('recipe-'+gate.pill);click('brew-'+gate.pill)
    assert.ok(a.cultivation.pack.count(gate.pill)>0)
    seen.add(gate.pill)
    click('growth','.book-nav ')
    click('ascend');assert.equal(g.ui.mode,'confirm')
    click('yes');assert.equal(g.ui.mode,'ascend');until(()=>g.ui.playing)
    realmCheck(i)
    press('Tab');click('skills')
    assert.ok(g.ui.overlay.textContent.includes((12+c.damage.power.extraSwords)+' 柄飞剑'))
    click('close')
  }
  assert.equal(a.cultivation.realm.name,'化神期')
  assert.ok(!a.cultivation.breakthrough().ok)
  assert.equal(a.saves.read('auto').growth.realm,4)
  console.log('PASS · configured reward supply covers all realm gates. Remaining',a.growth.xp,a.growth.stones)
  assert.ok(q.signUp(0).ok)
  for(const action of ['cut3','wave'])q.train(action,b.position)
  assert.ok(q.submit(0).ok)
  for(const [id,n] of Object.entries(a.growth.bag))if(n>0)seen.add(id)
  assert.deepEqual(itemIds.filter(id=>!seen.has(id)),[])
  console.log('PASS · all',itemIds.length,'items have acquisition paths through production rewards or recipes')
  panel('stages',poses)
}finally{await finish()}
