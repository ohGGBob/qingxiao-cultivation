import assert from 'node:assert/strict'
import {nodeStage} from './node-stage.mjs'
const {g,frame,down,up,press,click,until,finish}=await nodeStage()
const a=g.adventure,c=a.cultivation,d=a.growth
const near=(id,dx=0,dz=1.21)=>{
  const o=g.interactions.all.find(e=>e.id===id)
  const p=o.position
  g.body.place(p.x+dx,p.z+dz,p.y)
  g.camera.reset()
  frame(3)
  assert.equal(g.interactions.near?.id,id)
  press('KeyF')
}
try{
  click('begin')
  near('apothecary',1.71,0);click('side-1')
  press('KeyF');click('trade');click('trade-dew-1');click('trade-dew-1')
  assert.equal(d.stones,18);assert.equal(c.pack.count('dew'),2)
  click('sell');click('trade-dew-1');assert.equal(d.stones,21)
  click('close');press('Tab');click('alchemy');click('recipe-health');click('brew-health')
  assert.equal(d.bag.health,4)
  click('close');press('KeyF');click('submit-1')
  assert.equal(a.journal.medicine,2);assert.equal(d.bag.health,3)
  near('instructor',-1.91,0);click('speak-instructor-sky');click('speak-instructor')
  click('speak-instructor-combat');click('speak-instructor');click('side-0')
  g.body.place(0,128);g.camera.reset()
  down('Mouse0');until(()=>a.journal.practiced===1);up('Mouse0')
  until(()=>!g.combat.action)
  press('KeyE');until(()=>a.journal.practiced===3)
  near('instructor',-1.61,0);click('submit-0')
  assert.equal(a.journal.lessons,2)
  const earned=d.xp
  g.body.place(-12.07,127.66);g.input.yaw=0;frame(9)
  down('Mouse0');until(()=>g.training.hits>=3);up('Mouse0');until(()=>!g.combat.action)
  assert.ok(g.training.total>70)
  assert.equal(d.xp,earned)
  const total=g.training.total
  until(()=>g.combat.cooldown.wave===0)
  press('KeyE');until(()=>g.training.total>total)
  assert.ok(g.training.active&&g.training.best>0)
  assert.equal(d.xp,earned)
  console.log('PASS · practice posts receive melee and projectile hits, no farming XP',g.training.hits,g.training.total)
  press('KeyB');click('item-amulet');click('equip-amulet');assert.equal(d.relic,'amulet')
  click('growth');click('attune-1');click('attune-2');click('cancel');assert.equal(d.affinity,1)
  click('attune-2');click('yes');assert.equal(d.affinity,2)
  click('close')
  console.log('PASS · buy, sell, brew, two teachings, relic and affinity')
  for(const id of ['walk','sword','echo','cloud','moon','vault','shallow','altar']){
    const box=g.interactions.chests.find(box=>box.id===id)
    const p=box.position
    let found=false
    for(let j=0;j<12;j++){
      const a=j*Math.PI/6
      g.body.place(p.x+1.36*Math.cos(a),p.z+1.36*Math.sin(a),p.y)
      frame(2)
      if(g.interactions.near?.id===id){found=true;break}
    }
    assert.ok(found,'inaccessible chest '+id)
    press('KeyF');assert.equal(g.ui.mode,'story')
    click('close');assert.equal(box.available,false)
    const before=d.xp
    assert.equal(g.adventure.quests.open(id,box.data.reward).ok,false)
    assert.equal(d.xp,before)
  }
  assert.equal(a.journal.opened.length,8)
  assert.equal(c.pack.count('bell'),1)
  const oldQi=c.power.maxQi,oldRegen=c.power.regen
  press('KeyB');click('item-bell');click('equip-bell');click('close')
  assert.equal(c.power.maxQi,oldQi+24)
  assert.equal(c.power.regen,oldRegen+2.5)
  assert.equal(a.saves.read('auto').growth.relic,'bell')
  console.log('PASS · spring cave bell acquired once, equipped and saved, Qi +24, regen +2.5')
  assert.ok(c.pack.count('highSword')===1)
  press('Tab');click('manuals');click('study-3');assert.equal(d.manual,3)
  click('skills');click('upgrade-array');assert.equal(d.ranks.array,2)
  console.log('PASS · eight caches and one-time rewards, sword manual and ultimate rank')
}finally{await finish()}
