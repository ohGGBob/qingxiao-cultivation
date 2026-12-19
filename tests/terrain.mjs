import {nodeStage} from './node-stage.mjs'
import assert from 'node:assert/strict'
const {g,load,frame,click,press,finish}=await nodeStage()
try {
  click('begin')
  const {Physics}=await load('core/Physics')
  const {trails}=await load('data/places')
  const b=g.body,ph=g.physics,p=b.position.clone()
  const routes=[
    [[0,121],[0,86]], [[0,122],[0,155]], [[-18,111],[-30,111]],
    [[-132,11],[-132,-21]], [[37,121],[60,121]], [[-164,30],[-186,30]],[[148,-168],[148,-186]],
    ...trails
  ]
  let worst=0,high=0
  for(const line of routes){
    b.place(...line[0].slice(0,2))
    p.copy(b.position)
    for(let j=1;j<line.length;j++){
      const [x,z]=line[j],[x0,z0]=line[j-1]
      const n=Math.ceil(Math.hypot(x-x0,z-z0)/.109)
      for(let i=1;i<=n;i++){
        const tx=x0+(x-x0)*i/n,tz=z0+(z-z0)*i/n
        const yaw=Math.atan2(tx-p.x,tz-p.z),y=p.y
        const d=Math.min(.113,Math.hypot(tx-p.x,tz-p.z))
        ph.move(p,Math.sin(yaw)*d,Math.cos(yaw)*d,.31,1.79)
        const floor=ph.ground(p.x,p.z,y+.46)
        if (floor<p.y)p.y=floor
        worst=Math.max(worst,Math.hypot(p.x-tx,p.z-tz))
        high=Math.max(high,Math.abs(y-p.y))
        assert.ok(worst<.35&&high<.5,'unexpected step at '+p.toArray())
        assert.ok(!ph.solid(p.x,p.y+1.66,p.z,.04))
      }
    }
  }
  console.log('PASS · routes',routes.length,'max deviation',worst.toFixed(3),'max step',high.toFixed(3))
  const objects=g.interactions.all
  let samples=0,landings=0
  const idle={pitch:.15,sprint:false,ctrl:false,heldKey:()=>false}
  for(const o of objects){
    let safe=0
    const pt=o.position
    for(let j=0;j<16;j++) {
      const a=j*Math.PI/8,x=pt.x+1.7*Math.cos(a),z=pt.z+1.7*Math.sin(a)
      const y=b.floor(x,z,pt.y+.75)
      if(Math.abs(y-pt.y)>1.28||ph.solid(x,y+.45,z,.31)||ph.solid(x,y+1.32,z,.3))continue
      b.place(x,z,y)
      g.interactions.update(0,0,b.position,1)
      if(g.interactions.near===o)safe++
      for(const pitch of [-.91,-.28,0,.28,.57,1.21]){
        g.input.pitch=pitch;g.input.yaw=a+2.75
        g.camera.reset();g.camera.follow(b.position,1/60)
        const pos=g.render.camera.position
        assert.ok(Number.isFinite(pos.y)&&pos.y>=ph.terrain(pos.x,pos.z)+.06&&pos.y>=3.285,'camera penetrates at '+o.id)
        samples++
      }
    }
    assert.ok(safe>0,'object unreachable: '+o.id)
  }
  console.log('PASS · interactions',objects.length,'camera locations',samples)
  const sites=[[0,153],[0,96],[87,-187],[-132,-5],[-186,30],[148,-183],[0,-40],[399,399],[83,-59],[-137,-201],[197,1],[285,-84],[116,-216],[89.7,-152.05]]
  for(const [x,z] of sites){
    for(const d of [1,2,3.8,6.82,18.37,30.1,40.06,56,101,212]){
      const top=b.floor(x,z,Infinity)
      b.place(x,z,Math.min(258,top+d))
      b.flight.mode='descend'
      for(let j=0;j<716&&b.flight.active;j++)b.flight.update(1/60,idle,0,0,1)
      assert.ok(b.grounded&&!b.flight.active&&Math.abs(b.position.y-top)<.018,[x,z,d,b.position.y,top].toString())
      landings++
    }
  }
  frame();assert.equal(g.interactions.near?.id,'stone')
  press('KeyF');assert.equal(g.ui.mode,'story')
  click('close')
  console.log('PASS · landings',landings,'including interaction on top of the tablet')
  let steps=0
  for(let j=0;j<600;j++){
    const a=j*2.399,x=Math.sin(a)*370,z=Math.cos(a)*370
    p.set(x,ph.terrain(x,z),z)
    for(let i=0;i<340;i++){
      const heading=a+.53*Math.sin(i*.05)
      ph.move(p,.18*Math.sin(heading),.18*Math.cos(heading))
      assert.ok(Math.abs(p.x)<=399.01&&Math.abs(p.z)<=399.01)
      assert.ok(p.y>=ph.terrain(p.x,p.z)-.0001)
      steps++
    }
  }
  const wall=new Physics(x=>Math.max(0,x-.05)*3.5)
  for(const dx of [.016,.05,.096,.16]){
    p.set(-.5,0,0)
    for(let i=0;i<180;i++)wall.move(p,dx,0)
    assert.ok(p.x<.18,'too steep to climb at step length '+dx+', reached '+p.x)
  }
  console.log('PASS · map boundary, terrain sweep steps',steps,'and four speeds against 3.5:1 incline')
} finally {await finish()}
