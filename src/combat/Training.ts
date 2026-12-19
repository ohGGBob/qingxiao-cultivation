import * as T from 'three'
import { SECT_Y } from '../data/places'
import { attacks, Attack } from '../data/skills'
import { Geo, tint } from '../utils/Geometry'
import { angleDiff, dist, TAU, yawTo } from '../utils/math'
import { CombatSystem } from './CombatSystem'
import { StrikeType } from './DamageSystem'
import { bronze, gold, granite, lacquer, timber } from '../world/Architecture'
import { Physics } from '../core/Physics'

interface Post {
  at:T.Vector3
  pivot:T.Group
  age:number
  force:number
  yaw:number
}

function sparringPost(material:T.Material) {
  const g=new Geo()
  g.beam([0,0,0],[0,1.85,0],.162,.125,0x895437,12)
  g.beam([-.697,1.21,0],[.697,1.21,0],.089,.082,timber,9)
  for(let j=0;j<13;j++){
    const y=.49+j*.069
    g.beam([0,y,0],[0,y+.068,0],.214,.218,j%2?0xd2a465:0xb58453,12,false)
  }
  for(const h of [.52,.56,1.271,1.318,1.609])g.beam([0,h,0],[0,h+.041,0],.224,.224,lacquer,12)
  for(const s of [-1,1]){
    for(let j=0;j<3;j++){
      const x=s*(.421+.08*j)
      g.beam([x,1.21,0],[x+.059*s,1.21,0],.106,.106,j===2?gold:bronze,8)
    }
    g.beam([0,1,.179*s],[0,1,.267*s],.251,.25,0xc2925b,24)
    for(let j=0;j<4;j++){
      const r=.221-j*.047,z=s*(.271+j*.006)
      g.beam([0,1,z],[0,1,z+s*.009],r,r,j%2?lacquer:0xf3d79e,24)
    }
  }
  for(let i=0;i<7;i++){
    const a=i*TAU/7
    g.beam([Math.sin(a)*.115,1.719,Math.cos(a)*.115],[Math.sin(a)*.192,1.88+.068*Math.cos(a*31),Math.cos(a)*.19],.019,.003,0xf7c482,5)
  }
  g.beam([0,1.698,0],[0,1.74,0],.166,.164,tint(bronze,1.14),10)
  return g.mesh(material)
}
export class Training {
  readonly group=new T.Group()
  private posts:Post[]=[]
  private last=-100
  hits=0
  total=0
  best=0
  onHit=(_point:T.Vector3,_damage:number,_type:StrikeType,_crit:boolean)=>{}
  constructor(private combat:CombatSystem,physics:Physics,material:T.Material) {
    this.group.name='试剑木人'
    const mesh=sparringPost(material)
    const base=new Geo().block([0,.092,0],.713,.183,.713,granite,.054)
      .beam([0,.15,0],[0,.27,0],.225,.221,bronze,10).mesh(material)
    for(const s of [-1,1])for(let i=0;i<2;i++) {
      const x=s*(12.07+i*2.66),z=125.23+i*.31
      const at=new T.Vector3(x,SECT_Y+.113,z)
      const pivot=new T.Group(),body=mesh.clone(),foot=base.clone()
      pivot.position.copy(at);pivot.position.y+=.184
      body.rotation.y=-s*1.28
      pivot.add(body);foot.position.copy(at)
      this.group.add(pivot,foot)
      this.posts.push({at,pivot,age:8,force:0,yaw:0})
      physics.disc(x,z,.29,SECT_Y,SECT_Y+2.14)
    }
    const action=combat.onAction
    combat.onAction=(id,p,yaw,charge)=>{
      action(id,p,yaw,charge)
      this.strike(id,p,yaw,charge)
    }
    const block=combat.onBlock
    combat.onBlock=(p,k)=>{
      block(p,k)
      if(k==='heavy'||k==='wave'){
        const item=combat.projectiles.pool.find(s=>s.pos===p)
        for(const post of this.posts){
          if(dist(post.at,p)<.49&&Math.abs(post.at.y-p.y)<2.14) {
            this.hit(post,item?.power??1,k,combat.body.position)
            break
          }
        }
      }
    }
    const impact=combat.onImpact
    combat.onImpact=(p,last)=>{
      impact(p,last)
      for(const post of this.posts){
        if(dist(post.at,p)<(last?combat.array.radius:2.57)&&Math.abs(p.y-post.at.y)<2.22)
          this.hit(post,last?2.45:attacks.array.power/12,last?'burst':'array',p)
      }
    }
  }
  get active(){return this.combat.time-this.last<4.93}
  reset(){this.hits=this.total=0;this.last=-100}
  private strike(id:Attack,p:T.Vector3,yaw:number,charge:number) {
    if(id==='array'||id==='wave'||Math.abs(p.z-125)>6)return
    const info=attacks[id]
    for(const post of this.posts){
      const d=dist(p,post.at)
      if(d>info.range+.29||Math.abs(p.y-post.at.y)>2.01)continue
      if(Math.abs(angleDiff(yaw,yawTo(p,post.at)))<=info.arc+Math.atan2(.29,d))
        this.hit(post,info.power*(id==='heavy'?1+.944*charge:1),id==='heavy'?'heavy':'melee',p)
    }
  }
  private hit(post:Post,ratio:number,type:StrikeType,from:T.Vector3) {
    const c=this.combat
    if(!this.active){this.total=0;this.hits=0}
    const result=c.damage.roll(ratio,type)
    this.hits++
    this.total+=result.value;this.best=Math.max(this.best,result.value)
    this.last=c.time
    post.age=0;post.force=type==='array'?.072:type==='heavy'?.324:.17
    post.yaw=yawTo(from,post.at)
    if(type==='melee'||type==='heavy'){
      c.damage.hitStop=.035
      c.onShake(.048)
    }
    this.onHit(post.at,result.value,type,result.critical)
    if(type!=='array')c.onCue('hit')
  }
  update(dt:number) {
    this.group.visible=Math.abs(this.combat.body.position.z-125)<110&&Math.abs(this.combat.body.position.x)<112
    if(!this.group.visible)return
    for(const post of this.posts){
      if(post.age>1.2)continue
      post.age+=dt
      const recoil=Math.sin(post.age*25)*post.force*Math.exp(-post.age*5.65)
      post.pivot.rotation.x=-Math.cos(post.yaw)*recoil
      post.pivot.rotation.z=-Math.sin(post.yaw)*recoil
    }
  }
}
