import assert from 'node:assert/strict'
import {nodeStage} from './node-stage.mjs'
import {studio,panel} from './cpu-raster.mjs'

const {g,load,click,press,down,up,until,frame,finish}=await nodeStage()
const {lamps,lampReward}=await load('data/lantern')
const {parseSave}=await load('core/SaveStore')
const a=g.adventure,run=a.lantern,b=g.body,p=b.position
function begin(){
  assert.equal(g.ui.mode,'play')
  down('KeyD');until(()=>p.x>8.47);up('KeyD')
  down('KeyS');until(()=>p.z>123);up('KeyS')
  until(()=>g.interactions.near?.id==='instructor')
  press('KeyF')
  assert.equal(g.ui.mode,'talk')
  click('lamps')
  assert.equal(g.ui.mode,'story')
  click('launch')
  assert.ok(run.state&&run.state.gate===0&&g.gates.group.visible&&b.flight.active)
  until(()=>b.flight.mode==='glide')
}
function home(){
  if(b.flight.active)press('KeyR')
  until(()=>b.grounded,235)
  assert.ok(!run.state)
  press('KeyM');click('site-sect');click('teleport-sect')
  assert.ok(p.x===0&&p.z===121)
}
function fly(testRestore){
  const visited=[]
  let saved=false
  const key=(code,state)=>state?down(code):up(code)
  for(let n=0;n<2200&&run.state;n++){
    const target=run.target.position,gate=run.state.gate
    if(visited.at(-1)!==gate){
      visited.push(gate)
      console.log('aim',gate+1,run.state.time.toFixed(1),'at',p.toArray().map(v=>+v.toFixed(1)))
    }
    if(gate===4&&testRestore&&!saved) {
      for(const k of ['KeyW','KeyT','Space','KeyC','ShiftLeft'])up(k)
      press('KeyM')
      const atPause=run.state.time
      frame(25)
      assert.equal(run.state.time,atPause)
      press('KeyM')
      press('Escape');click('saves');click('write-one')
      const snap=a.saves.read('one')
      assert.ok(snap.player.flight&&snap.flightRun.gate===4)
      assert.ok(!parseSave(JSON.stringify({...snap,flightRun:{gate:555,time:19}})).flightRun)
      click('load-one');click('yes')
      assert.ok(b.flight.active&&run.state.gate===4&&run.state.time>=snap.flightRun.time)
      saved=true
    }
    const h=Math.hypot(p.x-target.x,p.z-target.z)
    const dy=target.y-p.y
    const error=dy-b.velocity.y*.154
    const desired=Math.atan2(target.x-p.x,p.z-target.z)
    const d=Math.cos(desired-g.input.yaw)
    down('KeyT')
    key('KeyW',d>.52&&h>2.04&&Math.abs(dy)<.81*h+4.9)
    key('ShiftLeft',!testRestore&&h>30&&d>.91)
    key('Space',error>2.1)
    key('KeyC',error< -2.1)
    frame()
  }
  for(const k of ['KeyW','KeyT','Space','KeyC','ShiftLeft'])up(k)
  assert.equal(run.state,undefined,'stuck near '+p.toArray())
  assert.equal(visited.length,lamps.length)
  if(testRestore)assert.ok(saved)
  assert.ok(a.journal.lampTime>0)
  assert.ok(!g.gates.group.visible)
  console.log('PASS · arrived',p.toArray().map(v=>+v.toFixed(1)),'best',a.journal.lampTime)
}
try{
  click('begin')
  const initial=structuredClone(a.growth)
  begin()
  const gate=g.gates.group.children[0].clone()
  gate.quaternion.identity()
  panel('lamp-gate',[studio(gate,{width:510,height:440,y:0,angle:0,distance:33.9,ss:1.5}),
    studio(gate,{width:510,height:440,y:0,angle:.81,distance:33.9,ss:1.5})])
  press('KeyX')
  assert.ok(!run.state&&b.flight.active&&!g.gates.group.visible)
  home()
  begin()
  home()
  assert.equal(a.journal.lampTime,0)
  assert.deepEqual(a.growth,initial)
  begin()
  fly(true)
  assert.equal(a.growth.xp,initial.xp+lampReward.xp)
  assert.equal(a.growth.stones,initial.stones+lampReward.stones)
  const after=structuredClone(a.growth),first=a.journal.lampTime
  home()
  begin()
  fly(false)
  assert.ok(a.journal.lampTime<=first)
  assert.deepEqual(a.growth,after)
  press('Escape');click('title');click('continue')
  assert.equal(a.journal.stage,0)
  assert.ok(a.journal.lampTime>0&&!run.state)
  console.log('PASS · in-game approach, two exits, 13 gates twice, paused time, in-flight restore, single reward, saved best')
}finally{await finish()}
