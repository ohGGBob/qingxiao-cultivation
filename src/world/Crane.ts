import * as T from 'three'
import { Geo, mix, Point } from '../utils/Geometry'
import { smooth } from '../utils/math'

const ivory=0xfffae7, slate=0x172635, ink=0x122130
export function crane(material:T.Material) {
  const g=new Geo(),root=new T.Group()
  root.name='丹顶鹤'
  g.orb([0,0,0],.134,.118,.33,ivory,12,8)
  const neck:[number,number,number][]=[
    [.015,-.177,.091],[.031,-.306,.061],[.039,-.493,.045],
    [.067,-.671,.041],[.118,-.8,.04],[.126,-.861,.052]
  ]
  g.grid(8,neck.length-1,(u,_v,_i,j)=>{
    const [y,z,r]=neck[j],a=u*Math.PI*2
    return [r*Math.sin(a),y+Math.cos(a)*r,z]
  },(u,_v,_i,j)=>Math.cos(u*2*Math.PI)<.05&&j>=2?slate:ivory)
  g.orb([0,.137,-.888],.062,.059,.105,slate,10,6)
  g.orb([0,.179,-.884],.051,.023,.07,0xe63b32,8,5)
  g.beam([0,.134,-.949],[0,.129,-1.211],.024,.001,0xb59a6b,6,true,0x4d422d)
  for(const s of [-1,1]){
    g.orb([s*.052,.144,-.925],.008,.011,.011,0xe2c875,6,4)
    g.orb([s*.059,.145,-.924],.005,.006,.007,ink,5,3)
    g.beam([s*.035,-.044,.211],[s*.048,-.084,.622],.017,.011,ink,5)
    g.beam([s*.048,-.084,.622],[s*.04,-.061,.982],.012,.006,slate,5)
    for(let j=-1;j<=1;j++)g.beam([s*.04,-.061,.953],[s*.043+j*.026,-.059,1.067-.035*Math.abs(j)],.006,.001,slate,4)
    for(let j=0;j<4;j++){
      const x=j*.029
      g.quad([s*x,.081,.161],[s*(x+.039),.064,.143],
        [s*(x+.046),.032,.495-.038*j],[s*x,.046,.526-.038*j],ivory,0xb9c4c1)
    }
  }
  root.add(g.mesh(material,false,false))
  const wings=[]
  for(const s of [-1,1]){
    const wing=new Geo()
    const point=(u:number,v:number):Point=>{
      const bend=Math.sin(u*Math.PI)
      const chord=.29+.145*bend-.16*u*u
      return [s*(.062+u*.902+v*v*u*.068),.096*bend+.072-u*u*.124-.085*v*v+.046*Math.sin(v*Math.PI),
        -.197-.086*bend+.18*u**3+v*chord]
    }
    wing.grid(12,4,point,(u,v)=>mix(ivory,0xb3c1c1,v*(.31+u*.16)))
    // Overlapping primaries are broader at the wrist and diverge at the tips.
    for(let j=0;j<16;j++){
      const u=(j+.41)/16
      const root=point(u,.56),spread=smooth(.39,.98,u)
      const length=.176+Math.sin(.67+u*2.35)*.104+spread*.061
      const angle=.08+1.08*spread
      const dx=Math.sin(angle),dz=Math.cos(angle)
      const color=j<5?mix(ivory,0x939d99,.17+j*.106):mix(slate,0x344758,(j%3)*.14)
      wing.grid(2,4,(x,t)=>{
        const width=(x-.5)*.099*(.76+.37*Math.sin(t*3)-.49*t**5)
        const radius=t*(length+.013*Math.cos(j*2))
        return [root[0]+s*(dx*radius+dz*width),root[1]-.052*t-.078*t*t*(.45+u)+.011*(1-2*Math.abs(x-.5)),
          root[2]+dz*radius-dx*width+.048*t*t]
      },(x,t)=>mix(color,ink,(.06+.14*t)*Math.abs(x*2-1)))
    }
    const flap=wing.mesh(material,false,false)
    root.add(flap);wings.push(flap)
  }
  return {root,wings}
}
