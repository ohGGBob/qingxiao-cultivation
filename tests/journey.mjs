// Full journey. Only observes game state and sends keyboard/mouse input.
// The player, enemies, inventory and camera are never repositioned by the harness.
import { start, artifacts } from './browser.mjs'
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
const {page,shot,done}=await start(1280,720)
const key=page.keyboard,mouse=page.mouse
const click=id=>page.locator('[data-do="'+id+'"]').first().click({timeout:4500})
const until=(fn,arg,timeout=5500)=>page.waitForFunction(fn,arg,{timeout})
const wait=m=>until(m=>window.__game.ui.mode===m,m)
const state=()=>page.evaluate(()=>{
  const g=window.__game,c=g.combat,a=g.adventure,p=g.position,b=g.body,enemy=g.enemies.boss
  const q=g.interactions.objective(p)
  const target=q?{x:q.position.x,z:q.position.z,name:q.name}:null
  const e=g.enemies.list[0]
  return {stage:a.journal.stage,realm:a.growth.realm,herbs:a.journal.harvested,xp:a.growth.xp,money:a.growth.stones,manual:a.growth.manual,
    relic:a.growth.relic,mirror:a.cultivation.pack.count('mirror'),bossCount:a.journal.tally.boss,bag:a.growth.bag,chapter:a.quests.chapter.heading,
    hp:Math.ceil(c.damage.hp),qi:Math.floor(c.damage.qi),boss:enemy.hp,angry:enemy.rage,move:enemy.move,wind:enemy.windup-enemy.timer,attacking:enemy.attacking,
    mode:g.ui.mode,flight:b.flight.mode,near:g.interactions.near?.id,elapsed:a.elapsed,
    x:p.x,y:p.y,z:p.z,yaw:g.input.yaw,speed:b.speed,target,lock:c.lock.locked?.id,
    wolfx:e.pos.x,wolfz:e.pos.z,wolf:e.hp,ew:c.cooldown.wave,q:c.cooldown.array,action:c.action,cd:b.cooldown,hurt:c.damage.hurt,
    bossDist:p.distanceTo(enemy.pos),combat:g.enemies.fighting,auto:g.input.enabled}
})
const milestones=[]
async function mark(label,screenshot=true) {
  const s=await state()
  milestones.push({label,...s})
  console.log(label,JSON.stringify({stage:s.stage,realm:s.realm,items:s.bag,xp:s.xp,money:s.money,health:s.hp,boss:s.boss,pos:[s.x,s.y,s.z].map(v=>+v.toFixed(2)),seconds:+s.elapsed.toFixed(2)}))
  if(screenshot)await shot('quest-'+label)
}
const sleep=n=>page.waitForTimeout(n)
const delta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
const angle=(s,x,z)=>Math.atan2(x-s.x,s.z-z)
const distance=(s,x,z)=>Math.hypot(s.x-x,s.z-z)
let turnKey=''
async function steer(turn){
  if(turnKey===turn)return
  if(turnKey)await key.up(turnKey)
  turnKey=turn
  if(turn)await key.down(turn)
}
async function face(x,z,tolerance=.066){
  const began=Date.now()
  while(Date.now()-began<3800) {
    const s=await state(),diff=delta(s.yaw,angle(s,x,z))
    if(Math.abs(diff)<tolerance)break
    await steer(diff>0?'ArrowRight':'ArrowLeft')
    await sleep(12)
  }
  await steer('')
}
async function approach(x,z,radius=1.07,air=false) {
  if (distance(await state(),x,z)<radius)return
  await face(x,z)
  const began=Date.now()
  let sprint=false,ok=false,min=1e4,changed=Date.now()
  await key.down('w')
  while(Date.now()-began<30000) {
    const s=await state(),d=distance(s,x,z)
    if (d<radius){ok=true;break}
    if(s.mode!=='play'||s.hp<=0)throw new Error('unintended mode '+s.mode)
    if(d<min-.2){min=d;changed=Date.now()}
    if(Date.now()-changed>1700)break
    const diff=delta(s.yaw,angle(s,x,z))
    await steer(Math.abs(diff)>(d>14?.059:.119)?diff>0?'ArrowRight':'ArrowLeft':'')
    const boost=d>(air?39:3.95)
    if(boost!==sprint){
      if(boost)await key.down('Shift');else await key.up('Shift')
      sprint=boost
    }
    await sleep(29)
  }
  await key.up('w');if(sprint)await key.up('Shift');await steer('')
  if(!ok)throw new Error('route blocked on approach '+[x,z]+' closest '+min)
}
async function landAt(x,z){
  await key.press('r')
  await until(()=>window.__game.body.flight.mode==='glide')
  await key.down('Space');await key.down('Shift')
  await until(()=>window.__game.position.y>48,undefined,7500)
  await key.up('Space');await key.up('Shift')
  await approach(x,z,6.17,true)
  await until(()=>window.__game.body.speed<.76)
  await mark('above-ruins')
  await key.press('r')
  await until(()=>window.__game.body.flight.mode==='ground'&&window.__game.body.grounded,undefined,10000)
  await approach(x,z,1.83)
}
async function elder() {
  await approach(0,113.38,1.19)
  await until(()=>window.__game.interactions.near?.id==='elder')
  await key.press('f');await wait('talk')
}
async function battle(){
  let walk=false,phase=false,cd=false,first=true
  const t=Date.now()
  await key.press('t');await key.press('q');await mouse.down()
  while(Date.now()-t<75000){
    const s=await state()
    if(s.boss<=0||s.hp<=0)break
    if(s.angry&&!phase){phase=true;await mark('phase2')}
    if(s.lock!==22)await key.press('t')
    if(s.hp<162&&s.bag.health>0)await key.press('1')
    if(!s.cd&&s.attacking&&s.wind<.221&&s.wind>0&&s.action!=='array') {
      if(s.move==='quake'||s.move==='enrage')await key.press('Space')
      else await key.press('Control')
    }
    const walking=s.bossDist>2.99
    if (walking!==walk) {if(walking)await key.down('w');else await key.up('w');walk=walking}
    if(!s.action||s.action.startsWith('cut')){
      if(s.q<=0&&s.qi>=54)await key.press('q')
      else if(s.ew<=0&&s.qi>=16)await key.press('e')
    }
    if(first&&s.boss<1220){first=false;await mark('attack')}
    await sleep(40)
  }
  if(walk)await key.up('w')
  await mouse.up()
  const end=await state()
  assert.ok(phase && end.boss===0 && end.hp>0,'boss challenge failed')
}
try {
  if(await page.locator('[data-do="begin"]').count())await click('begin')
  await wait('play')
  await mark('start')
  await elder();await click('accept');await wait('play')
  await mark('accepted',false)
  for(const [x,z] of [[0,86],[-9,79],[-28,70],[-53,66]])await approach(x,z,1.52)
  await mark('path')
  for(let j=0;j<3;j++) {
    const s=await state()
    assert.equal(s.target?.name,'凝露草')
    await approach(s.target.x,s.target.z,1.36)
    await until(()=>window.__game.interactions.near?.kind==='plant')
    if(j===0)await mark('harvesting')
    await key.press('f')
    await until(n=>window.__game.adventure.journal.harvested===n,j+1)
  }
  await mark('herbs',false)
  await approach(-94.1,36.72,1.21)
  let s=await state()
  await face(s.wolfx,s.wolfz)
  await key.press('t');await key.press('e')
  await key.down('w')
  await until(()=>window.__game.enemies.list[0].pos.distanceTo(window.__game.position)<3.41,undefined,5600)
  await key.up('w');await mouse.down()
  await until(()=>window.__game.adventure.journal.stage===3)
  await mouse.up()
  await until(()=>!window.__game.enemies.fighting&&!window.__game.combat.action)
  if((await state()).lock!==undefined)await key.press('t')
  await mark('wolf')
  await key.press('Tab');await wait('book')
  await click('recipe-foundation')
  await click('brew-foundation');await page.locator('.book-nav [data-do="growth"]').click()
  await click('ascend');await click('yes')
  await wait('ascend');await sleep(1050);await mark('foundation')
  await wait('play')
  s=await state()
  assert.equal(s.realm,1);assert.equal(s.xp,21);assert.equal(s.money,21)
  await landAt(89.66,-149.34)
  await until(()=>window.__game.interactions.near?.id==='stone')
  await key.press('f');await wait('story');await sleep(300);await mark('tablet')
  await click('read');await wait('play')
  await approach(87,-150.91,1.36)
  await approach(87,-175,1.22)
  await battle()
  await mark('defeated')
  s=await state()
  assert.equal(s.stage,5);assert.equal(s.bossCount,1);assert.equal(s.mirror,1)
  await until(()=>!window.__game.enemies.fighting&&window.__game.body.grounded&&!window.__game.combat.action)
  await key.press('m');await wait('book');await click('site-sect');await click('teleport-sect')
  await wait('play')
  await elder();await sleep(300);await mark('home');await click('report');await wait('play')
  s=await state()
  assert.equal(s.stage,6);assert.equal(s.bag.jadeWind,1);assert.ok(s.xp>=500)
  await key.press('b');await wait('book')
  await click('item-mirror');await click('equip-mirror')
  await click('manuals');await click('study-1')
  await click('journal');await sleep(280);await mark('complete')
  await click('close');await wait('play')
  await page.reload()
  await page.waitForSelector('html[data-ready=true]',{state:'attached'})
  if(await page.locator('[data-do="continue"]').count())await click('continue')
  await wait('play')
  const restored=await state()
  assert.equal(restored.stage,6);assert.equal(restored.manual,1);assert.equal(restored.relic,'mirror')
  assert.equal(restored.mirror,1);assert.equal(restored.boss,0);assert.equal(restored.bossCount,1)
  await mark('restored')
  writeFileSync(resolve(artifacts,'journey.json'),JSON.stringify(milestones,null,2))
  console.log('PASS · new game to quest turn-in and reload with keyboard and mouse')
}catch(e){
  console.error('journey interrupted',await state())
  await shot('journey-failure')
  throw e
}finally{await done()}
