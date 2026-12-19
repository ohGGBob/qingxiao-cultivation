import * as T from 'three'
import { Physics } from '../core/Physics'
import { paint } from '../utils/Geometry'
import { damp, rng, smooth, steer, TAU, yawTo } from '../utils/math'
import { atmospheric } from './Surface'
import { WATER_Y } from '../data/places'
import { CraneRoute } from './CraneRoutes'
import { crane } from './Crane'
import { deerFactory } from './Deer'

export class Wildlife {
  readonly group=new T.Group()
  private birds:ReturnType<typeof crane>[]=[]
  private routes:CraneRoute[]=[]
  private deer:(ReturnType<ReturnType<typeof deerFactory>>&{base:T.Vector3,yaw:number,phase:number,speed:number})[]=[]
  private clock=0
  constructor(private physics:Physics) {
    const material=atmospheric(paint({side:T.DoubleSide})),rand=rng(55829)
    this.group.name='灵鹿与白鹤'
    const bird=crane(material)
    for(let i=0;i<3;i++)this.routes.push(new CraneRoute(75+i*23,47+i*16,physics))
    for(let i=0;i<15;i++) {
      const root=bird.root.clone(),wings=root.children.slice(1) as typeof bird.wings
      root.scale.setScalar(.88+rand()*.58)
      this.group.add(root)
      this.birds.push({root,wings})
    }
    const fawn=deerFactory(material)
    for(const [x,z] of [[-92,28],[-98,27],[-111,15],[-141,23],[-155,20],[-79,52],[-65,56],[36,51],[54,38],[-108,-67],[-118,-69]]) {
      const animal=fawn(rand()>.46)
      animal.root.scale.setScalar(.84+rand()*.28)
      const base=new T.Vector3(x,physics.terrain(x,z),z)
      animal.root.position.copy(base);this.group.add(animal.root)
      this.deer.push({...animal,base,yaw:rand()*TAU,phase:rand()*TAU,speed:0})
    }
  }
  update(dt:number,player:T.Vector3){
    this.clock+=dt
    const t=this.clock
    for(let i=0;i<this.birds.length;i++) {
      const {root,wings}=this.birds[i],flock=Math.floor(i/5)
      this.routes[flock].pose(root,t,flock,i%5)
      root.visible=root.position.distanceToSquared(player)<287*287
      if(!root.visible)continue
      const flap=.07+Math.sin(t*5.9+i*.837)*(.16+.46*smooth(-.3,.5,Math.cos(t*.85+i)))
      wings[0].rotation.z=-flap;wings[1].rotation.z=flap
    }
    for(const a of this.deer){
      const p=a.root.position,d=p.distanceTo(player)
      a.root.visible=d<91
      if(!a.root.visible)continue
      const spooked=d<8,returning=p.distanceTo(a.base)>10
      const target=spooked?yawTo(player,p):returning?yawTo(p,a.base):a.yaw
      a.yaw=steer(a.yaw,target,5,dt)
      a.speed=damp(a.speed,spooked?5.3:returning?1.45:0,4,dt)
      a.phase+=dt*(1+a.speed*2.72)
      if(a.speed>.04) {
        const dx=Math.sin(a.yaw)*a.speed*dt,dz=-Math.cos(a.yaw)*a.speed*dt
        const y=this.physics.terrain(p.x+dx,p.z+dz)
        if(y>WATER_Y+.2 && Math.abs(y-p.y)<.47) this.physics.move(p,dx,dz,.24,1.1)
        else a.yaw+=1.69
      }
      a.root.rotation.y=-a.yaw
      const gait=smooth(.06,3.3,a.speed)
      a.spine.position.y=.821+gait*.089*Math.abs(Math.sin(a.phase))
      const graze=spooked||returning?0:smooth(-.76,.47,Math.sin(t*.71+a.base.x))
      const bow=spooked?.051:-.173-graze*(1.83+Math.sin(t*3.43)*.052)
      a.neck.rotation.x=damp(a.neck.rotation.x,bow,spooked?10:4,dt)
      a.head.rotation.x=-.53*a.neck.rotation.x-.023+Math.sin(t*3.12)*.061
      a.head.rotation.y=Math.sin(t*.83+a.base.x)*.253
      for(const limb of a.legs) {
        const q=limb.pair*limb.side*Math.sin(a.phase)
        limb.knee.rotation.x=q*gait*.61
        limb.hoof.rotation.x=-gait*(.32+Math.max(0,q)*.35)
      }
    }
  }
}
