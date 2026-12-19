import {nodeStage} from './node-stage.mjs'
import {studio,panel} from './cpu-raster.mjs'
import assert from 'node:assert/strict'
const {g,doc,click,press,frame,load,until,finish}=await nodeStage()
const {vistas,allVistasReward}=await load('data/vistas')
const b=g.body,a=g.adventure,j=a.journal
try{
  click('begin')
  const shots=[]
  let xp=0
  for(let i=0;i<vistas.length;i++){
    const v=vistas[i]
    press(i%2===0?'KeyM':'KeyJ')
    click('mark-'+v.id)
    assert.equal(g.ui.mode,'play')
    assert.equal(j.track,'pin')
    assert.equal(j.pin.y,v.y)
    // Start above the plateau and use normal controlled landing to the foot of the stele.
    const x=v.x-Math.sin(v.heading)*2.673,z=v.z+Math.cos(v.heading)*2.673
    b.place(x,z,v.y+26,v.heading)
    b.flight.mode='glide';b.flight.blend=1
    g.input.yaw=v.heading;g.camera.reset()
    press('KeyR');until(()=>b.grounded)
    assert.ok(Math.abs(b.position.y-v.y-.177)<.08)
    assert.equal(g.interactions.near?.id,v.id)
    press('KeyF')
    assert.equal(g.ui.mode,'story');assert.ok(g.ui.overlay.textContent.includes(v.verse))
    click('observe-'+v.id)
    assert.equal(j.seen.length,i+1)
    assert.equal(j.pin,undefined)
    xp+=v.reward.xp+(i===vistas.length-1?allVistasReward.xp:0)
    assert.equal(a.growth.xp,xp)
    press('KeyF');assert.equal(doc.querySelector('[data-do="observe-'+v.id+'"]'),null)
    click('close');frame(6)
    const site=g.world.vistas.group.children[i]
    if(process.argv.includes('views'))shots.push(studio(site,{angle:-v.heading+.46,elevation:.161,y:2.2,distance:12.7,width:710,height:421,fov:48,ss:1.24}))
    console.log(v.name,'height',b.position.y,'granted',v.reward.xp)
  }
  press('Escape');click('title');click('continue')
  assert.equal(j.seen.length,4);assert.equal(a.growth.xp,xp);assert.equal(j.stage,0)
  for(const v of vistas)assert.ok(!a.quests.observe(v).ok)
  assert.equal(a.growth.xp,xp)
  console.log('PASS · four outlooks, independent notes, single collection reward, saved progress',xp)
  if(shots.length)panel('viewpoints',shots,2)
} finally {await finish()}
