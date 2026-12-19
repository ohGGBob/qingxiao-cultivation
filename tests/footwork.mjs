import {nodeStage} from './node-stage.mjs'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
const {g,click,down,up,frame,finish}=await nodeStage()
const c=g.body,a=g.animation,r=g.model.rig
const reports=[]
try{
  click('begin')
  const gait=(name,x,z,yaw,speed,walk=false,frames=32,angle=0)=>{
    c.place(x,z,undefined,yaw)
    a.reset()
    c.walk=walk
    g.input.yaw=yaw
    const last=[null,null]
    const sample=[]
    if(speed)down('KeyW')
    if(speed>8)down('ShiftLeft')
    for(let i=0;i<frames;i++) {
      if(i>6)g.input.yaw+=angle
      frame(1)
      r.root.updateMatrixWorld(true)
      const k=Math.max(0,Math.min(1,(c.speed-2.14)/(4.93-2.14)))
      const sprint=Math.max(0,Math.min(1,(c.speed-5.31)/(9.74-5.31)))
      const contact=.568-.227*k*k*(3-2*k)-.054*sprint*sprint*(3-2*sprint)
      for(let j=0;j<2;j++) {
        const limb=r.limbs[j],u=(a.stride+(j?0:.5))%1
        if(i<6||c.speed>.2&&(u<.023||u>contact-.028)){last[j]=null;continue}
        const heel=limb.foot.localToWorld(new Vector3(0,-.088,.029)),toe=limb.foot.localToWorld(new Vector3(0,-.088,-.146))
        const h=p=>p.y-c.floor(p.x,p.z,c.position.y+.37)
        const drift=last[j]?Math.hypot(heel.x-last[j].x,heel.z-last[j].z):null
        sample.push({heel:h(heel),toe:h(toe),drift})
        last[j]=heel
      }
    }
    up('KeyW');up('ShiftLeft');c.walk=false
    const avg=a=>a.reduce((p,q)=>p+Math.abs(q),0)/a.length
    const heights=sample.flatMap(r=>[r.heel,r.toe])
    const slide=sample.map(r=>r.drift).filter(x=>x!==null)
    const report={name,n:sample.length,meanCM:+(avg(heights)*100).toFixed(2),minCM:+(Math.min(...heights)*100).toFixed(2),
      maxCM:+(Math.max(...heights)*100).toFixed(2),avgDriftCM:+(avg(slide)*100).toFixed(2)}
    reports.push(report)
    assert.ok(sample.length>0)
  }
  gait('idle',0,121,0,0)
  gait('walk',0,130,0,2,true,66)
  gait('run',0,133,0,5,false,63)
  gait('sprint',0,135,0,10,false,61)
  gait('slope',-30,69.68,-1.41,5,false,51)
  gait('turn',0,132,0,5,false,28,.036)
  console.table(reports)
  if(!process.argv.includes('baseline')) {
    for(const r of reports){
      assert.ok(r.n>=12&&r.meanCM<1&&r.minCM> -2.5&&r.maxCM<3,'foot height '+JSON.stringify(r))
      assert.ok(r.avgDriftCM<1,'sliding support foot '+JSON.stringify(r))
    }
  }
}finally{await finish()}
