import { Vector3 } from 'three'
import { Physics } from '../core/Physics'
import { WATER_Y } from '../data/places'
import { Enemy } from '../enemies/Enemy'
import { DamageSystem } from './DamageSystem'
import { clamp, dist } from '../utils/math'

export type ShotKind='wave'|'heavy'|'ember'|'pulse'
export class Shot {
  readonly pos=new Vector3()
  readonly start=new Vector3()
  readonly dir=new Vector3()
  readonly hit=new Set<number>()
  type:ShotKind='wave'
  life=0
  time=0
  radius=0
  speed=0
  reach=0
  power=0
  owner?:Enemy
  serial=0
  fire(type:ShotKind,origin:Vector3,speed:number,range:number,radius:number,power:number,owner?:Enemy) {
    this.pos.copy(origin);this.start.copy(origin)
    this.type=type;this.speed=speed;this.reach=range;this.life=range/speed
    this.radius=radius;this.power=power;this.time=0
    this.hit.clear();this.owner=owner;this.serial++
  }
}
export class Projectiles {
  readonly pool=Array.from({length:28},()=>new Shot())
  private cursor=0
  private temp=new Vector3()
  onCollide=(_p:Vector3,_type:ShotKind)=>{}
  onThreat=(_damage:number,_origin:Vector3,_push:number)=>{}
  constructor(private physics:Physics,private damage:DamageSystem,private enemies:Enemy[]){}
  private allocate(){
    for(let i=0;i<this.pool.length;i++){
      const shot=this.pool[this.cursor++%this.pool.length]
      if(shot.life<=0)return shot
    }
    return this.pool[this.cursor++%this.pool.length]
  }
  sword(yaw:number,heavy:boolean,power:number,charge=0) {
    const p=this.damage.body.position
    const shot=this.allocate(),dir=shot.dir.set(Math.sin(yaw),0,-Math.cos(yaw))
    this.temp.copy(p).addScaledVector(dir,.43);this.temp.y+=1.072
    shot.fire(heavy?'heavy':'wave',this.temp,heavy?23+charge*9:31,heavy?8+13*charge:28,heavy?1.32+charge*.81:1.41,power)
    return shot
  }
  ember(enemy:Enemy) {
    const p=this.damage.body.position
    this.temp.copy(enemy.pos);this.temp.y+=1.36
    const shot=this.allocate()
    shot.dir.copy(p);shot.dir.y+=.95;shot.dir.sub(this.temp).normalize()
    shot.fire('ember',this.temp,11.17,24,.36,enemy.spec.damage,enemy)
  }
  pulse(enemy:Enemy,distance:number,power:number) {
    const shot=this.allocate()
    this.temp.copy(enemy.pos);this.temp.y+=.162
    shot.fire('pulse',this.temp,enemy.rage?15.45:12.93,distance,.57,power,enemy)
  }
  clear(){for(const s of this.pool)s.life=0}
  update(dt:number) {
    const p=this.damage.body.position
    for(const s of this.pool){
      if(s.life<=0)continue
      s.life-=dt;s.time+=dt
      if(s.type==='pulse'){
        const d=dist(s.start,p),r=s.time*s.speed
        if(Math.abs(r-d)<.71 && p.y-s.start.y<.87 && p.y-s.start.y>-1.8 && !s.hit.has(-1)) {
          s.hit.add(-1)
          this.onThreat(s.power,s.start,7)
        }
        continue
      }
      const steps=Math.max(1,Math.ceil(s.speed*dt/.24))
      for(let i=0;i<steps;i++) {
        const amount=s.speed*dt/steps
        s.pos.addScaledVector(s.dir,amount)
        const q=s.pos
        if(s.type!=='ember') {
          const ground=Math.max(WATER_Y,this.physics.ground(q.x,q.z,q.y-.26))
          q.y+=clamp(ground+.991-q.y,-amount*.67,amount*.61)
        }
        if(this.physics.solid(q.x,q.y,q.z,.139)) {
          this.onCollide(q,s.type);s.life=0;break
        }
        if(s.type==='ember') {
          if(dist(p,q)<.68 && q.y>p.y-.16&&q.y<p.y+1.94) {
            this.onThreat(s.power,s.start,3.6);this.onCollide(q,s.type);s.life=0;break
          }
          continue
        }
        for(const e of this.enemies){
          if(!e.alive||s.hit.has(e.id))continue
          const y=e.pos.y+e.airborne
          if(q.y<y-.19 || q.y>y+e.spec.height+.7)continue
          const rx=e.pos.x-q.x,rz=e.pos.z-q.z
          const across=Math.abs(rx*s.dir.z-rz*s.dir.x),ahead=Math.abs(rx*s.dir.x+rz*s.dir.z)
          if(across<s.radius+e.spec.radius && ahead<e.spec.radius+.34) {
            this.damage.strike(e,s.power,s.type==='wave'?5.8:7.2,s.type==='heavy'?'heavy':'wave',s.start)
            s.hit.add(e.id)
            if(s.hit.size>=3){s.life=0;break}
          }
        }
        if(s.life<=0)break
      }
    }
  }
}
