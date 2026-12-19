import {start} from './browser.mjs'
import assert from 'node:assert/strict'
const {page,shot,done}=await start()
const key=page.keyboard
const mouse=page.mouse
const input={forward:false,swings:false}
let seenPhase=false
try {
  await page.evaluate(()=>{
    const g=window.__game
    g.testPlay?.()
    const b=g.enemies.boss
    g.body.place(b.pos.x,b.pos.z+10)
    g.input.yaw=0;g.input.pitch=.154;g.camera.reset()
    window.details={damage:0,reward:0,dodges:0,patterns:[],hp:g.combat.damage.hp}
    const c=g.combat,old=c.onContact,warn=c.onWarn,kill=c.onKill
    c.onContact=h=>{old(h);if(h.type==='dodge')window.details.dodges++;if(h.target===b)window.details.damage+=h.value}
    c.onWarn=e=>{warn(e);if(e===b)window.details.patterns.push(e.move)}
    c.onKill=e=>{kill(e);if(e===b)window.details.reward++}
  })
  await key.press('t');await key.press('q')
  const began=Date.now()
  let lastAction='',lastMove='',prevDodged=false
  let reported=0
  while(Date.now()-began<90000) {
    const v=await page.evaluate(()=>{
      const g=window.__game,c=g.combat,b=g.enemies.boss,h=c.damage,p=g.position
      return {boss:b.hp,hp:h.hp,qi:h.qi,rage:b.rage,d:Math.hypot(b.pos.x-p.x,b.pos.z-p.z),pose:c.action||'free',
        move:b.move,remaining:b.windup-b.timer,attack:b.attacking,cd:g.body.cooldown,ew:c.cooldown.wave,q:c.cooldown.array,
        lock:c.lock.locked?.boss,cc:h.hurt,state:b.state}
    })
    if (!v.hp || !v.boss)break
    if(v.rage&&!seenPhase){seenPhase=true;await shot('boss-phase2')}
    if(v.attack && lastMove!==v.move) {
      console.log('boss',v.move,'HP',v.boss,'player',v.hp)
      lastMove=v.move
    }
    if(v.attack&&v.remaining<.198&&v.remaining>-.01&&!v.cd&&v.pose!=='array') {
      if(v.move==='quake'||v.move==='enrage')await key.press('Space')
      else await key.press('Control')
      prevDodged=true
    } else if(!v.attack)prevDodged=false
    if(!v.lock)await key.press('t')
    const walk=v.d>2.89
    if (walk!==input.forward){
      if(walk)await key.down('w');else await key.up('w')
      input.forward=walk
    }
    if(!input.swings){await mouse.down();input.swings=true}
    if(v.pose==='free'||v.pose.startsWith('cut')) {
      if(v.q<.01&&v.qi>=54&&v.d<14)await key.press('q')
      else if(v.ew<.01&&v.qi>=16&&v.d<17)await key.press('e')
    }
    if (v.attack && v.move==='smash' && !reported && v.remaining>.79){reported++;await shot('duel-warning')}
    await page.waitForTimeout(39)
  }
  if(input.swings)await mouse.up()
  if(input.forward)await key.up('w')
  await shot('duel-end')
  const result=await page.evaluate(()=>({...window.details,end:window.__game.combat.damage.hp,boss:window.__game.enemies.boss.hp}))
  console.log({result,seenPhase,elapsed:Date.now()-began})
  assert.ok(result.end>0&&result.boss===0&&seenPhase&&result.reward===1)
  await page.waitForTimeout(1950)
  assert.equal(await page.evaluate(()=>window.__game.enemies.visuals[22].root.visible),false)
} finally {await done()}
