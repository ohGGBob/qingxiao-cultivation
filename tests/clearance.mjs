import {start} from './browser.mjs'
import assert from 'node:assert/strict'
const {page,done}=await start(1000,630)
try{
  const stats=await page.evaluate(()=>{
    const g=window.__game,b=g.body,physics=g.physics,cam=g.camera
    const targets=g.interactions.all
    const data={low:400,high:-40,targets:targets.length,unreachable:[],badCamera:0,totalCamera:0,badLanding:[],landings:0,edgeEscapes:0,badFoot:0,steps:0}
    for(let z=-399;z<=399;z++)for(let x=-399;x<=399;x++) {
      const h=physics.terrain(x,z)
      data.low=Math.min(h,data.low);data.high=Math.max(data.high,h)
    }
    const surface=(x,z,y)=>Math.max(3.202,physics.ground(x,z,y))
    for(const obj of targets){
      const origin=obj.position
      let clear=0
      for(let i=0;i<16;i++) {
        const a=i*Math.PI/8,x=origin.x+1.71*Math.sin(a),z=origin.z+1.71*Math.cos(a),y=surface(x,z,origin.y+.75)
        if(Math.abs(y-origin.y)>1.28||physics.solid(x,y+.45,z,.31)||physics.solid(x,y+1.32,z,.3))continue
        clear++
        b.place(x,z,y)
        g.input.yaw=a+2.8
        for(const pitch of [-.91,-.28,0,.28,.57,1.21]){
          g.input.pitch=pitch
          cam.reset();cam.follow(b.position,1/60)
          const p=cam.camera.position
          if(!Number.isFinite(p.y)||p.y<physics.terrain(p.x,p.z)+.06||p.y<3.285)data.badCamera++
          data.totalCamera++
        }
      }
      if(clear<3)data.unreachable.push([obj.id,obj.name,clear,origin.toArray()])
    }
    const empty={sprint:false,ctrl:false,pitch:.14,heldKey:()=>false}
    const sites=[[0,153],[0,96],[87,-187],[-132,-5],[-186,30],[148,-183],[0,-40],[399,399],[83,-59],[-137,-201],[197,1],[285,-84],[116,-216]]
    for(const [x,z] of sites){
      for(const offset of [1,2,3.8,6.82,18.37,30.1,40.06,56,101,212]){
        const top=surface(x,z,Infinity)
        b.place(x,z,Math.min(258,top+offset))
        b.flight.mode='descend'
        for(let j=0;j<716&&b.flight.active;j++)b.flight.update(1/60,empty,0,0,1)
        if(!b.grounded || b.flight.active || Math.abs(b.position.y-top)>.018)data.badLanding.push([x,z,offset,b.position.y,top])
        data.landings++
      }
    }
    const p=b.position.clone()
    for(let i=0;i<600;i++){
      const a=i*2.399
      const h=physics.terrain(Math.sin(a)*370,Math.cos(a)*370)
      p.set(Math.sin(a)*370,h,Math.cos(a)*370)
      for(let j=0;j<340;j++){
        const heading=a+.53*Math.sin(j*.05)
        physics.move(p,.18*Math.sin(heading),.18*Math.cos(heading))
        if(Math.abs(p.x)>399.01||Math.abs(p.z)>399.01)data.edgeEscapes++
        if(p.y<physics.terrain(p.x,p.z)-.001)data.badFoot++
        data.steps++
      }
    }
    return data
  })
  console.log(JSON.stringify({...stats,badLanding:stats.badLanding.slice(0,4)}))
  assert.ok(!stats.badCamera&&!stats.badLanding.length&&!stats.unreachable.length&&!stats.badFoot&&!stats.edgeEscapes)
}finally{await done()}
