// Deterministic input replay with real game systems, no native browser.
// Observes position to steer. Never directly assigns game coordinates or stats.
import {nodeStage} from './node-stage.mjs'
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
const keyboard=new URL(import.meta.url).searchParams.has('keyboard')
const stage=await nodeStage()
const {g,frame,until,finish,doc,win}=stage
const bind=code=>keyboard&&code==='Mouse0'?'KeyK':code
const down=code=>stage.down(bind(code)),up=code=>stage.up(bind(code)),press=code=>stage.press(bind(code))
let focus=null,traversed=0
if(keyboard){
  // linkedom supplies the elements but no browser default focus/activation.
  Object.defineProperty(doc,'activeElement',{configurable:true,get:()=>focus?.isConnected?focus:null})
  win.HTMLElement.prototype.focus=function(){focus=this}
}
function click(command,selector=''){
  if(!keyboard)return stage.click(command,selector)
  if(command==='close'){press('Escape');return}
  const target=doc.querySelector(selector+'[data-do="'+command+'"]')
  assert.ok(target&&!target.disabled,command)
  const limit=doc.querySelectorAll('button,input,select').length+1
  for(let k=0;k<limit&&doc.activeElement!==target;k++){press('ArrowDown');traversed++}
  assert.ok(doc.activeElement===target,'Cannot select '+command+' with arrows')
  const evt=Object.assign(new win.Event('keydown',{bubbles:true,cancelable:true}),{code:'Enter'})
  target.dispatchEvent(evt)
  if(!evt.defaultPrevented&&target.isConnected)target.click()
  stage.up('Enter');frame(2)
}
const a=g.adventure,b=g.body,p=b.position,c=g.combat
const points=[]
function mark(label){
  const row={label,t:+a.elapsed.toFixed(2),stage:a.journal.stage,realm:a.growth.realm,xp:a.growth.xp,coins:a.growth.stones,
    hp:Math.ceil(c.damage.hp),boss:g.enemies.boss.hp,position:p.toArray().map(n=>+n.toFixed(2))}
  points.push(row);console.log(label,row.stage,row.realm,row.xp,row.coins,row.position)
}
const delta=(u,v)=>Math.atan2(Math.sin(v-u),Math.cos(v-u))
const aim=(x,z)=>Math.atan2(x-p.x,p.z-z)
const diff=(x,z)=>Math.hypot(x-p.x,z-p.z)
function face(x,z){
  for(let i=0;i<42;i++){
    const d=delta(g.input.yaw,aim(x,z))
    if(Math.abs(d)<.067)return
    const k=d>0?'ArrowRight':'ArrowLeft'
    down(k);frame();up(k)
  }
}
function walk(x,z,r=1.3,flying=false){
  if(diff(x,z)<r)return
  face(x,z)
  down('KeyW')
  let fast=false,best=Infinity,stuck=0
  for(let i=0;i<720&&diff(x,z)>r;i++){
    const d=diff(x,z),boost=d>(flying?36:4.3)
    if(boost!==fast){(boost?down:up)('ShiftLeft');fast=boost}
    const turn=delta(g.input.yaw,aim(x,z)),k=turn>0?'ArrowRight':'ArrowLeft'
    if(Math.abs(turn)>.084)down(k)
    frame()
    up(k)
    if(d<best-.05){best=d;stuck=0}else if(++stuck>38)break
  }
  up('KeyW');up('ShiftLeft')
  assert.ok(diff(x,z)<=r+.1,'Blocked from '+p.toArray()+' to '+[x,z])
}
function elder(){
  walk(0,113.3,1.09)
  until(()=>g.interactions.near?.id==='elder')
  press('KeyF');assert.equal(g.ui.mode,'talk')
}
function bossDuel(){
  const boss=g.enemies.boss
  let phase=false,dodges=0
  press('KeyT');press('KeyQ')
  down('Mouse0')
  for(let j=0;j<1040 && boss.alive && c.damage.alive;j++){
    if(!phase&&boss.rage){phase=true;mark('phase-two')}
    if(!c.lock.locked)press('KeyT')
    if(c.damage.hp<140&&!a.cultivation.drinkCooldown&&a.cultivation.pack.count('health'))press('Digit1')
    if(!b.cooldown && boss.attacking && boss.windup-boss.timer<.19 && c.action!=='array'){
      press(boss.move==='quake'||boss.move==='enrage'?'Space':'KeyC')
      dodges++
    }
    if(!c.action||c.action.startsWith('cut')){
      if(!c.cooldown.array&&c.damage.qi>=54)press('KeyQ')
      else if(!c.cooldown.wave&&c.damage.qi>=16)press('KeyE')
    }
    const shouldWalk=p.distanceTo(boss.pos)>2.94
    if(shouldWalk)down('KeyW');else up('KeyW')
    frame()
  }
  up('Mouse0');up('KeyW')
  assert.ok(phase && dodges>0 && !boss.alive && c.damage.alive)
  until(()=>!g.enemies.fighting && b.grounded && !c.action)
  assert.equal(a.journal.tally.boss,1)
  assert.equal(a.growth.bag.mirror,1)
}
try{
  click('begin');mark('new')
  elder();click('accept');mark('accepted')
  for(const [x,z] of [[0,86],[-9,79],[-28,70],[-53,66]])walk(x,z,1.52)
  for(let j=0;j<3;j++){
    const o=g.interactions.objective(p)
    assert.equal(o.name,'凝露草')
    walk(o.position.x,o.position.z,1.26)
    until(()=>g.interactions.near?.kind==='plant')
    press('KeyF')
    assert.equal(a.journal.harvested,j+1)
  }
  mark('harvest')
  walk(-94.1,36.7,1.32)
  const wolf=g.enemies.list[0]
  face(wolf.pos.x,wolf.pos.z)
  press('KeyT');press('KeyE')
  down('KeyW');until(()=>wolf.pos.distanceTo(p)<3.29);up('KeyW')
  down('Mouse0');until(()=>a.journal.stage===3);up('Mouse0')
  until(()=>!g.enemies.fighting&&!c.action)
  mark('wolf')
  if(c.lock.locked)press('KeyT')
  press('Tab');click('recipe-foundation');click('brew-foundation');click('growth','.book-nav ')
  click('ascend');click('yes');until(()=>g.ui.playing)
  mark('foundation')
  assert.equal(a.growth.realm,1);assert.equal(a.growth.xp,21);assert.equal(a.growth.stones,21)
  press('KeyR');until(()=>b.flight.mode==='glide')
  down('Space');down('ShiftLeft');until(()=>p.y>51);up('Space');up('ShiftLeft')
  const tablet=g.interactions.stone.position
  walk(tablet.x,tablet.z+1.11,6.15,true)
  until(()=>b.speed<.57)
  mark('over-ruins')
  press('KeyR');until(()=>b.grounded&&!b.flight.active)
  walk(tablet.x,tablet.z+1.16,1.79)
  until(()=>g.interactions.near?.id==='stone')
  press('KeyF');click('read');mark('inspected')
  walk(87,-150.91,1.29);walk(87,-175,1.24)
  bossDuel();mark('defeated')
  assert.equal(a.journal.stage,5)
  press('KeyM');click('site-sect');click('teleport-sect');elder();click('report')
  assert.equal(a.journal.stage,6)
  assert.equal(a.growth.bag.jadeWind,1)
  press('KeyB');click('item-mirror');click('equip-mirror');click('manuals');click('study-1');click('close')
  mark('reward')
  press('Escape');click('title');click('continue')
  mark('restored')
  assert.equal(a.journal.stage,6);assert.equal(a.growth.realm,1);assert.equal(a.growth.manual,1)
  assert.equal(a.growth.relic,'mirror');assert.equal(a.growth.bag.mirror,1)
  assert.equal(a.growth.xp,531);assert.equal(a.growth.stones,281);assert.equal(g.enemies.boss.hp,0)
  mkdirSync('.qa',{recursive:true})
  writeFileSync(keyboard?'.qa/key-journey.json':'.qa/node-journey.json',JSON.stringify(points,null,2))
  if(keyboard){
    assert.ok(traversed>10)
    down('KeyL');until(()=>c.charge>.75);up('KeyL');until(()=>c.action==='heavy')
    console.log('PASS · keyboard menu focus changes',traversed,'K chain and L charged attack')
  }
  console.log('PASS · uninterrupted simulation through all five stages and title restore')
} finally {await finish()}
