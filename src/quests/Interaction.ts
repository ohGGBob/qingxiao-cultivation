import * as T from 'three'
import { CharacterAnimation } from '../characters/CharacterAnimation'
import { CharacterModel } from '../characters/CharacterModel'
import { ActorDetail } from '../characters/ActorDetail'
import { Physics } from '../core/Physics'
import { caches, herbPlots, type CacheSite, type Herb } from '../data/discoveries'
import { items } from '../data/items'
import { shrine, WATER_Y } from '../data/places'
import { Mentor, mentorIds, mentors } from '../data/quests'
import { dist, smooth, steer, yawTo } from '../utils/math'
import { cacheModel, herbModel, herbTones } from './Objects'
import { Vista,vistas } from '../data/vistas'
import { QuestSystem } from './QuestSystem'

interface BaseObject {id:string,position:T.Vector3,name:string,root:T.Object3D,range:number,available:boolean}
export interface Person extends BaseObject {kind:'npc',who:Mentor,model:CharacterModel,ani:CharacterAnimation,detail:ActorDetail}
export interface Plant extends BaseObject {kind:'plant',type:Herb}
export interface Cache extends BaseObject {kind:'chest',data:CacheSite,cap:T.Object3D,opened:number}
export interface Stone extends BaseObject {kind:'tablet'}
export interface Scenic extends BaseObject {kind:'view',site:Vista}
export type ObjectRef=Person|Plant|Cache|Stone|Scenic
export interface Objective {name:string,position:T.Vector3}
export class Interaction {
  readonly group=new T.Group()
  readonly all:ObjectRef[]=[]
  readonly people={} as Record<Mentor,Person>
  readonly plants:Plant[]=[]
  readonly chests:Cache[]=[]
  readonly stone:Stone
  readonly markers:T.Points<T.BufferGeometry,T.ShaderMaterial>
  readonly wolfPoint:Objective={name:'青纹狼',position:new T.Vector3(-111,6.4,27)}
  readonly bossPoint:Objective={name:'裂山妖猿',position:new T.Vector3(87,14.09,-190)}
  readonly practice:Objective={name:'演武场',position:new T.Vector3(0,29.113,127.4)}
  readonly marker:Objective={name:'舆图标记',position:new T.Vector3()}
  near?:ObjectRef
  private color=new T.Color()
  private clock=0
  constructor(private physics:Physics,private quests:QuestSystem) {
    this.group.name='云岫人间'
    for(const who of mentorIds) {
      const info=mentors[who],model=new CharacterModel(who),root=model.root
      root.scale.setScalar(who==='elder'?1.022:who==='apothecary'?.928:1.044)
      if(who==='apothecary')root.scale.x*=.87
      const position=this.find(info.x,info.z)
      root.position.copy(position);root.rotation.y=-info.yaw
      const person:Person={id:who,who,position,root,model,kind:'npc',name:info.name,range:3.37,ani:new CharacterAnimation(model,this.all.length*1.416),available:true,detail:new ActorDetail(model)}
      this.people[who]=person;this.all.push(person)
      this.group.add(root)
      this.physics.disc(position.x,position.z,.32,position.y-.06,position.y+1.84,false,false)
    }
    const samples={dew:herbModel('dew'),lotus:herbModel('lotus'),orchid:herbModel('orchid')}
    for(let i=0;i<herbPlots.length;i++){
      const {x,z,y,type}=herbPlots[i]
      const position=this.find(x,z,y)
      const root=samples[type].clone()
      root.position.copy(position);root.rotation.y=i*1.958
      const item:Plant={id:'herb'+i,position,name:items[type].name,root,kind:'plant',range:2.72,available:true,type}
      this.plants.push(item);this.all.push(item);this.group.add(root)
    }
    const chest=cacheModel()
    for(const data of caches) {
      const root=chest.clone(),position=this.find(data.x,data.z,data.y)
      root.position.copy(position)
      if(data.id==='echo')root.rotation.y=Math.PI*.5
      const box:Cache={kind:'chest',id:data.id,name:data.name,range:2.89,position,root,available:true,cap:root.getObjectByName('lid')!,data,opened:0}
      this.chests.push(box);this.all.push(box);this.group.add(root)
      physics.add(position.x,position.z,.584,.361,position.y,position.y+.73,root.rotation.y,true,false)
    }
    this.stone={kind:'tablet',id:'stone',position:new T.Vector3(shrine.x+2.66,14.06,shrine.z-.42),name:'星纹石碑',
      root:new T.Group(),range:3.81,available:true}
    this.all.push(this.stone)
    for(const site of vistas) {
      this.all.push({kind:'view',id:site.id,site,name:site.name,position:new T.Vector3(site.x,site.y+.18,site.z),root:new T.Group(),range:4.36,available:true})
    }
    this.markers=this.particleMarkers()
    this.group.add(this.markers)
  }
  private find(x:number,z:number,y?:number) {
    for(let i=0;i<72;i++){
      const a=i*2.399,r=.38*Math.sqrt(i)
      const u=x+Math.cos(a)*r,v=z+Math.sin(a)*r
      const ground=this.physics.ground(u,v,(y??this.physics.terrain(u,v))+1.37)
      const foot=Math.max(ground,WATER_Y+.01)
      if(!this.physics.solid(u,foot+.57,v,.39) && !this.physics.solid(u,foot+1.4,v,.38))return new T.Vector3(u,foot,v)
    }
    return new T.Vector3(x,y??this.physics.terrain(x,z),z)
  }
  private particleMarkers(){
    const g=new T.BufferGeometry(),n=this.all.length*10
    g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage))
    g.setAttribute('color',new T.BufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage))
    const mesh=new T.Points(g,new T.ShaderMaterial({
      vertexShader:`attribute vec3 color;varying vec3 c;
        void main(){c=color;vec4 p=viewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;
          gl_PointSize=clamp(55./max(.5,-p.z),2.,19.);}`,
      fragmentShader:`varying vec3 c;
        void main(){
          vec2 q=abs(gl_PointCoord-.5);
          float a=1.-smoothstep(.03,.5,q.x+q.y);
          gl_FragColor=vec4(c*2.26,a);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
      transparent:true,depthWrite:false,blending:T.AdditiveBlending
    }))
    mesh.renderOrder=7;mesh.frustumCulled=false;return mesh
  }
  objective(p:T.Vector3):Objective|undefined {
    const j=this.quests.log
    if(j.track==='pin'&&j.pin){
      this.marker.position.copy(j.pin)
      return this.marker
    }
    if(j.track==='training')return !j.lessons||this.quests.lessonReady?this.people.instructor:this.practice
    if(j.track==='medicine')return this.people.apothecary
    switch(j.stage){
      case 0:case 5:return this.people.elder
      case 1:{
        let best:Plant|undefined,d=Infinity
        for(const herb of this.plants)if(herb.available&&herb.type==='dew'&&herb.position.x< -50&&herb.position.z> -64){
          const n=dist(p,herb.position)
          if(n<d){d=n;best=herb}
        }
        return best??this.plants.find(a=>a.available&&a.type==='dew')
      }
      case 2:return this.wolfPoint
      case 3:return this.stone
      case 4:return this.bossPoint
    }
  }
  dispose(){for(const id of mentorIds)this.people[id].detail.dispose()}
  update(dt:number,total:number,p:T.Vector3,daylight:number) {
    this.clock+=dt
    let nearest:ObjectRef|undefined,rank=999
    let count=0
    const geom=this.markers.geometry,markers=geom.getAttribute('position'),colors=geom.getAttribute('color')
    for(let i=0;i<this.all.length;i++){
      const o=this.all[i],d=p.distanceTo(o.position)
      if(o.kind==='npc'){
        o.root.visible=d<59
        if(o.root.visible){
          o.detail.set(d)
          const yaw=d<6.6?yawTo(o.position,p):mentors[o.who].yaw
          o.root.rotation.y=steer(o.root.rotation.y,-yaw,4.51,dt)
          o.ani.update(dt,daylight)
        }
      } else if(o.kind==='plant') {
        o.available=total>=(this.quests.log.harvestAt[o.id]??0)
        o.root.visible=o.available&&d<65
        if(o.root.visible)o.root.rotation.z=.081*Math.sin(this.clock*2.72+i*11)
      } else if(o.kind==='chest') {
        o.available=!this.quests.log.opened.includes(o.id)
        o.root.visible=d<93
        o.opened=o.available?0:Math.min(1,o.opened+dt*2.68)
        o.cap.rotation.x=-1.87*smooth(0,1,o.opened)
      }
      if(!o.available)continue
      // A player can land on the tablet. Measure to its inscription as well
      // as to the base, without letting an interaction cross a cave roof.
      const above=p.y-o.position.y,isStone=o.kind==='tablet'||o.kind==='view'
      const within=isStone&&above>0?Math.hypot(p.x-o.position.x,p.z-o.position.z,Math.max(0,above-2.12)):d
      const score=within-(o.kind==='npc'?.79:0)
      if(within<o.range&&Math.abs(above)<(isStone?4.04:2.11)&&score<rank) {rank=score;nearest=o}
      if(d>34||o.kind==='npc'||isStone)continue
      const radius=o.kind==='plant'?.298:.497
      this.color.setHex(o.kind==='plant'?herbTones[o.type]:0xffcc69)
      for(let j=0;j<10;j++){
        const a=this.clock*.87+j*1.76+i,h=(this.clock*.52+j*.317+i*.351)%1
        markers.setXYZ(count,o.position.x+radius*Math.cos(a),o.position.y+.18+h*.99,o.position.z+radius*Math.sin(a))
        colors.setXYZ(count,this.color.r,this.color.g,this.color.b)
        count++
      }
    }
    geom.setDrawRange(0,count);markers.needsUpdate=colors.needsUpdate=true
    this.near=nearest
  }
}
