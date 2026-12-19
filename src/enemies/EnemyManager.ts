import * as T from 'three'
import { Physics } from '../core/Physics'
import { spawns, Species } from '../data/enemies'
import { Enemy } from './Enemy'
import { EnemyAI, EnemyBrainEvents } from './EnemyAI'
import { EnemyVisual } from './EnemyVisual'
import { dist } from '../utils/math'
import { WATER_Y } from '../data/places'

export class EnemyManager {
  readonly group=new T.Group()
  readonly list:Enemy[]=[]
  readonly visuals:EnemyVisual[]=[]
  readonly boss:Enemy
  private ai:EnemyAI
  private prefabs=new Map<Species,T.Group>()
  constructor(private physics:Physics,events:EnemyBrainEvents) {
    this.ai=new EnemyAI(physics,events)
    for(let j=0;j<spawns.length;j++){
      const [kind,x,z]=spawns[j]
      const r=kind==='boss'?.81:kind==='brute'?.48:.37
      let u=x,v=z,ground=0
      for(let k=0;k<60;k++){
        u=x+Math.cos(k*2.4)*Math.sqrt(k)*.58;v=z+Math.sin(k*2.4)*Math.sqrt(k)*.58
        const h=physics.terrain(u,v)
        ground=Math.max(WATER_Y,physics.ground(u,v,h+.57))
        if(h>=WATER_Y && !physics.solid(u,ground+1.01,v,r) && !physics.solid(u,ground+.43,v,.29))break
      }
      const enemy=new Enemy(j,kind,u,ground,v)
      this.list.push(enemy)
      const skin=new EnemyVisual(kind,this.prefabs)
      skin.root.name=enemy.spec.name+'·'+j
      this.visuals.push(skin);this.group.add(skin.root)
    }
    this.boss=this.list.find(e=>e.boss)!
  }
  get fighting() {return this.list.some(e=>e.aggro)}
  update(dt:number,p:T.Vector3,alive:boolean) {
    for(const e of this.list) {
      this.ai.update(e,p,alive,dt)
      if(!e.alive||!e.active || e.airborne>0)continue
      for(const other of this.list) {
        if(!other.alive||!other.active||other.id>=e.id)continue
        const d=dist(e.pos,other.pos),target=e.spec.radius+other.spec.radius+.15
        if(d>target||d<.001)continue
        const push=(target-d)*.46/d,x=(e.pos.x-other.pos.x)*push,z=(e.pos.z-other.pos.z)*push
        this.physics.move(e.pos,x,z,e.spec.radius*.65,e.spec.height*.89,true)
        this.physics.move(other.pos,-x,-z,other.spec.radius*.65,other.spec.height*.89,true)
      }
    }
  }
  render(t:number,daylight:number) {
    for(const e of this.list)this.visuals[e.id].update(e,t,daylight)
  }
  reset(){
    for(const e of this.list){e.echo=undefined;e.reset()}
  }
}
