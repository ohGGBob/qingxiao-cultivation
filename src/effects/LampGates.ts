import * as T from 'three'
import { lampRadius } from '../data/lantern'
import { lampFrames, LanternRun } from '../quests/LanternRun'
import { Geo, Point, tint } from '../utils/Geometry'
import { TAU } from '../utils/math'
import type { CharacterController } from '../characters/CharacterController'

const gold=tint(0xffc867,2.17),warm=tint(0xff8134,2.28),jade=tint(0x52fce8,2.42)
const up=new T.Vector3(0,1,0),zero=new T.Vector3()
function light(g:Geo,x:number,y:number,size:number) {
  const p=(h:number):Point=>[x,y+size*h,0]
  const w=size
  g.beam(p(-.25),p(.25),w*.21,w*.21,warm,8,true,gold)
  g.beam(p(-.315),p(-.25),w*.185,w*.24,0x81362c,8,true,0xf5c271)
  g.beam(p(.25),p(.336),w*.24,w*.145,0xe4ab53,8,true,0x973427)
  g.beam(p(-.596),p(-.305),w*.018,w*.025,gold,5)
  g.orb(p(-.6),w*.048,w*.068,w*.048,jade,6,4)
  for(let j=0;j<8;j++){
    const a=j*TAU/8,v=w*.207*Math.cos(a),z=w*.207*Math.sin(a)
    g.beam([x+v,y-w*.24,z],[x+v,y+w*.24,z],w*.009,w*.009,0xed5623,4)
  }
}
function gateShape(){
  const g=new Geo(),r=lampRadius
  const at=(a:number,radius:number,z=0):Point=>[Math.cos(a)*radius,Math.sin(a)*radius,z]
  for(let k=0;k<8;k++){
    const a=k*TAU/8,b=a+TAU/8
    const arc=(u:number,v:number)=>at(a+(b-a)*u,r+.139*v)
    g.grid(16,1,arc,gold)
    g.grid(16,1,(u,v)=>at(a+.043+(b-a-.086)*u,r+.344+.118*v+.104*Math.sin(u*Math.PI)),jade)
    for(const s of [-1,1]){
      g.quad(at(a,r-.33),at(a+s*.031,r+.084),at(a,r+.746),at(a+s*.014,r+.12),gold,jade)
      g.triangle(at(a+s*.05,r+.16),at(a+s*.182,r+.51),at(a+s*.081,r+.38),gold)
    }
    if(k===0||k===4){
      const x=Math.cos(a)*(r+.76)
      g.beam([x,.08,0],[x,-.76,0],.036,.019,gold,5)
      light(g,x,-1.34,1.8)
    }
  }
  return g.build()
}
function luminous(opacity:number) {
  return new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,transparent:opacity<1,depthWrite:opacity===1,opacity,forceSinglePass:true})
}
export class LampGates {
  readonly group=new T.Group()
  private gates:T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>[]
  private light:T.Mesh
  private directions=lampFrames.map(({direction})=>new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(direction,zero,up)))
  private last=-1
  constructor(private run:LanternRun) {
    const shape=gateShape()
    this.gates=[1,.46,.21].map(value=>new T.Mesh(shape,luminous(value)))
    const g=new Geo()
    light(g,0,0,.804)
    this.light=g.mesh(luminous(1),false,false)
    this.group.name='长明引路'
    this.group.add(...this.gates,this.light)
    this.group.visible=false
  }
  update(body:CharacterController,hero:boolean) {
    const state=this.run.state
    this.group.visible=!!state
    if(!state){this.last=-1;return}
    if(state.gate!==this.last) {
      this.last=state.gate
      for(let k=0;k<this.gates.length;k++){
        const gate=this.gates[k],index=k+state.gate,frame=lampFrames[index]
        gate.visible=!!frame
        if(!frame)continue
        gate.position.copy(frame.gate.position)
        gate.quaternion.copy(this.directions[index])
      }
    }
    const t=state.time,yaw=body.yaw,s=Math.sin(yaw),c=Math.cos(yaw)
    this.gates[0].material.color.setScalar(1.13+Math.sin(t*4.41)*.154)
    this.light.visible=hero
    this.light.position.copy(body.position)
    this.light.position.x+=.87*c-s*.48
    this.light.position.y+=1.23+.112*Math.sin(t*4.723)
    this.light.position.z+=.87*s+c*.48
    this.light.rotation.set(.16*Math.sin(t*3.2)-body.flight.thrust*.55,-yaw,body.flight.bank*.86,'YXZ')
  }
}
