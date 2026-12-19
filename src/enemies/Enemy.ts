import * as T from 'three'
import { creatures, Species } from '../data/enemies'
import { moves, EnemyMove, jumpHeight } from './Boss'
import type { Echo } from '../data/echoes'

export type EnemyState='idle'|'patrol'|'detect'|'chase'|'attack'|'hurt'|'retreat'|'death'
export class Enemy {
  readonly pos=new T.Vector3()
  readonly home=new T.Vector3()
  readonly target=new T.Vector3()
  readonly jumpStart=new T.Vector3()
  readonly force=new T.Vector3()
  readonly spec:typeof creatures[Species]
  state:EnemyState='idle'
  move:EnemyMove='bite'
  hp:number
  echo?:Echo
  timer=0
  yaw=0
  progress=0
  stride=0
  speed=0
  cooldown=0
  pursuit=0
  lastHit=99
  flash=0
  index=0
  rage=false
  enraging=false
  crossed=false
  recent=0
  stun=0
  active=false
  wait=0
  constructor(readonly id:number,readonly kind:Species,x:number,y:number,z:number) {
    this.spec=creatures[kind]
    this.hp=this.spec.hp
    this.pos.set(x,y,z);this.home.copy(this.pos)
    this.yaw=(id*2.399+Math.PI)%(Math.PI*2)
    this.wait=1+id%5*.38
    this.stride=id*1.87
  }
  get boss(){return this.kind==='boss'}
  get maxHp(){return this.echo?.hp??this.spec.hp}
  get attack(){return this.spec.damage*(this.echo?.force??1)}
  get alive(){return this.state!=='death' && this.hp>0}
  get windup(){return moves[this.move].windup*(this.rage && this.move!=='enrage'?.81:1)/(this.echo?.tempo??1)}
  get recovery(){return moves[this.move].recovery*(this.rage?.72:1)/(this.echo?.tempo??1)}
  get airborne() {return this.state==='attack' && this.move==='leap' && !this.crossed?jumpHeight(this.progress):0}
  get attacking(){return this.state==='attack' && !this.crossed}
  get aggro(){return this.alive && this.state!=='idle' && this.state!=='patrol'&&this.state!=='retreat'}
  change(state:EnemyState) {
    this.state=state;this.timer=0;this.progress=0;this.speed=0
  }
  reset(){
    this.hp=this.maxHp
    this.change('idle')
    this.pos.copy(this.home)
    this.force.setScalar(0)
    this.rage=this.enraging=this.crossed=false
    this.flash=this.pursuit=this.index=this.stun=this.cooldown=this.recent=0
    this.lastHit=99
  }
  startAttack(move:EnemyMove,player:T.Vector3){
    this.move=move
    this.change('attack')
    this.target.copy(player)
    this.jumpStart.copy(this.pos)
    this.crossed=false
    this.index++
  }
  receive(damage:number,from:T.Vector3,push:number) {
    if(!this.alive)return false
    this.hp=Math.max(0,this.hp-damage)
    this.lastHit=0;this.flash=.114
    this.force.subVectors(this.pos,from);this.force.y=0
    this.force.normalize().multiplyScalar(push*(this.boss?.113:this.kind==='brute'?.49:1))
    if(this.hp<=0) {this.change('death');return true}
    if(this.boss){
      if(this.hp<=this.maxHp*.5 && !this.rage)this.enraging=true
      if(this.state==='idle'||this.state==='patrol'||this.state==='retreat')this.change('detect')
    } else if(this.stun<=0 && (!this.attacking||this.progress<.54 || push>=5.45)) {
      this.change('hurt')
      this.stun=this.kind==='brute'?1.16:.669
    }
    return false
  }
}
