import * as T from 'three'
import { Geo, tint } from '../utils/Geometry'
import { TAU, clamp } from '../utils/math'
import { realms } from '../data/realms'
import { Rig } from './Rig'

/** Each breakthrough adds a jade finial and an orbiting component to the
 *  scabbard charm. The design stays compact in the gameplay camera. */
export class Insignia {
  readonly emblem=new T.Group()
  readonly glow=new T.MeshBasicMaterial({transparent:true,opacity:.89,side:T.DoubleSide,
    vertexColors:true,blending:T.AdditiveBlending,depthWrite:false,forceSinglePass:true})
  private layers:T.Mesh[]=[]
  private level=0
  constructor(rig:Rig) {
    this.emblem.name='境界印'
    this.emblem.position.set(0,.017,.252)
    rig.chest.add(this.emblem)
    for(let level=1;level<5;level++){
      const g=new Geo(),r=.053+.021*level
      if(level===1) {
        for(const s of [-1,1]){
          const u=s*.048
          g.quad([0,.016,0],[u,.001,0],[0,-.098,0],[u*.34,-.005,0],0xbafffc)
          g.triangle([s*.034,-.048,0],[s*.072,.012,0],[s*.12,.037,-.009],0xe8ffff)
        }
      }else{
        const arms=level===2?3:level===3?4:6
        for(let j=0;j<arms;j++){
          const a=j*TAU/arms
          const point=(angle:number,k:number):[number,number,number]=>[Math.cos(a+angle)*k,Math.sin(a+angle)*k,.007*level]
          g.grid(17,1,(t,v)=>point(.082+t*TAU*.83/arms,r+v*.0041),0xccfffd)
          g.quad(point(0,r*.78),point(.083,r),point(0,r*1.25),point(-.083,r),tint(0xfff4d2,1.43))
        }
      }
      const layer=g.mesh(this.glow,false,false)
      layer.name=realms[level].art
      layer.renderOrder=6
      this.emblem.add(layer);this.layers.push(layer)
    }
    this.set(0)
  }
  set(level:number) {
    this.level=level
    this.emblem.visible=level>0
    this.glow.color.setHex(realms[level].color).multiplyScalar(1.49)
    for(let j=0;j<this.layers.length;j++)this.layers[j].visible=j<level
  }
  update(t:number,power:number) {
    if(!this.level)return
    for(let i=1;i<this.level;i++)this.layers[i].rotation.z=(i%2?1:-1)*t*(.61+i*.26)
    this.glow.opacity=.57+.116*Math.sin(t*2.73)+clamp(power)*.27
    this.emblem.scale.setScalar(1+.27*power)
  }
}
