import * as T from 'three'
import { Physics } from '../core/Physics'
import type { Geo } from '../utils/Geometry'
import { rng, TAU } from '../utils/math'
import { Air } from './Surface'
import { leafMaterial } from './Leaves'
import { bamboo, floweringTree, pine, shrub } from './Trees'
import { reserved } from './Boulders'
import { HeightField } from './HeightField'
import { Model, WorldStreaming } from './WorldStreaming'
import { noise } from './Noise'
import { WATER_Y } from '../data/places'
import { nearVista } from '../data/vistas'

export class Vegetation {
  private allowVistaPlanting=false
  readonly material:T.MeshLambertMaterial
  readonly cherry:Model
  readonly pine:Model
  readonly willow:Model
  readonly bamboo:Model
  readonly bush:Model
  readonly broad:Model
  readonly reed:Model
  constructor(private field:HeightField,private physics:Physics,private cells:WorldStreaming,air:Air) {
    this.material=leafMaterial(air)
    const model=(name:string,make:(far:boolean)=>Geo,detail:number,range:number,size=74,shadows=true):Model=>({
      name,near:make(false).build(),far:make(true).build(),material:this.material,detail,range,size,shadows
    })
    this.cherry=model('绯樱',f=>floweringTree(f),63,252)
    this.pine=model('青松',pine,44,348,96)
    this.willow=model('垂柳',f=>floweringTree(f,true),47,189)
    this.bamboo=model('翠竹',bamboo,26,217,43)
    this.bush=model('矮丛',shrub,32,112,54,false)
    this.reed=model('湖苇',f=>shrub(f,true),42,97,64,false)
    this.broad=model('青栎',f=>floweringTree(f,false,true),37,185)
    this.grow()
    this.gardens()
    this.allowVistaPlanting=true
  }
  place(kind:Model,x:number,z:number,scale:number,yaw=0,y=this.field.height(x,z),brightness=1,lean=0,collide=true) {
    if(nearVista(x,z)&&!this.allowVistaPlanting)return
    this.cells.add(kind,x,y-.08,z,scale,yaw,brightness,lean,0)
    if(collide && kind!==this.bush && kind!==this.reed) {
      const r=kind===this.bamboo?.24:kind===this.pine?.29:.45
      this.physics.disc(x,z,scale*r,y-.28,y+5.66*scale,false,kind!==this.bamboo)
    }
  }
  private grow() {
    const {field}=this,rand=rng(72801)
    for(let i=0;i<9860;i++) {
      const x=rand()*818-409,z=rand()*818-409
      if(reserved(x,z,1.3)||field.path(x,z)>.02||field.slope(x,z)>1.19)continue
      const altitude=field.height(x,z)
      if(altitude<WATER_Y+.29 || altitude>140)continue
      const domain=noise(x*.017,z*.017), grove=noise(x*.052,z*.052)
      if (x<-55 && x>-214 && z>-62 && z<90) continue
      if(domain*.62+grove*.38<.5+rand()*.21)continue
      const type=altitude<5.67&&rand()<.54?this.willow:altitude<24&&rand()<.43?this.broad:rand()<.047?this.cherry:this.pine
      this.place(type,x,z,.62+rand()*.81,rand()*TAU,altitude,.73+rand()*.45,(rand()-.5)*.19)
    }
    for(let i=0;i<2490;i++) {
      const x=-211+rand()*159,z=-76+rand()*162
      if(reserved(x,z,1.2)||field.path(x,z)>.06||field.slope(x,z)>.82)continue
      const y=field.height(x,z)
      if (y<WATER_Y+.38 || y>44 || noise(x*.038,z*.038)<.28 || (x<-163 && x>-199 && Math.abs(z+3)<10))continue
      const k=rand()
      if(k<.074 && y<7.8) this.place(this.willow,x,z,.73+rand()*.46,rand()*TAU,y,.93)
      else if(k<.11) this.place(this.pine,x,z,.67+rand()*.71,rand()*TAU,y,.88)
      else if (k>.24) this.place(this.bamboo,x,z,.59+rand()*.84,rand()*TAU,y,.84+rand()*.4,(rand()-.47)*.25)
    }
    for(let i=0;i<14230;i++) {
      const x=rand()*695-345,z=rand()*690-345
      if (reserved(x,z)||field.path(x,z)>.65||field.slope(x,z)>.86)continue
      const y=field.height(x,z)
      if(y<WATER_Y-.3||y>130)continue
      if(y>4.35 && noise(x*.075,z*.075)<.53)continue
      const type=y<4.35?this.reed:this.bush,k=y<4.35?5:2
      for(let j=0;j<k;j++) {
        const u=x+rand()*2-1,v=z+rand()*2-1
        this.place(type,u,v,.43+rand()*.89,rand()*TAU,field.height(u,v),rand()*.39+.75)
      }
    }
  }
  private gardens() {
    const r=rng(113)
    // The red and white crowns frame the gate, leaving the central sightline free.
    for(const [x,z,s] of [[-9.4,112,1.2],[12.5,106,1.01],[-15,95,1.12],[18.4,128,.94],[-17.5,138,1.07],[14,151,1.12],[-15,155,.87],[34,94,.85],[-35,93,1.05]]) {
      this.place(this.cherry,x,z,s,r()*TAU,29,1.12)
    }
    for(const [x,z,s] of [[-17,101,1.55],[18,98,1.5],[8,87,1.37],[-25,91,1.04],[36,155,1.42],[21,163,1.3],[-19,163,1.16],[-36,147,1.44],[-32,141,1.18],[37,115,1.05]]) {
      this.place(this.pine,x,z,s,r()*TAU)
    }
    for(const [x,z,w,d,n] of [[-15,91,6,3,10],[15,94,9,6,9],[-32,132,7,6,8],[34,145,6,9,12],[21,156,3,8,7],[-31,157,12,5,10],[-23,103,7,7,8]]) {
      for(let j=0;j<n;j++)this.place(this.bamboo,x+(r()-.5)*w,z+(r()-.5)*d,.61+r()*.41,r()*TAU)
    }
    for(const [x,z,w,d,n] of [[-10,112,6,6,21],[13,105,6,5,17],[-16,91,16,6,32],[17,93,15,6,34],[-17,140,8,6,15],[15,149,7,4,15],[-33,133,7,8,16],[29,143,8,6,10]]) {
      for(let j=0;j<n;j++)this.place(this.bush,x+(r()-.5)*w,z+(r()-.5)*d,.4+r()*.64,r()*TAU)
    }
    for(let j=0;j<11;j++){
      const a=j*1.74
      this.place(this.willow,Math.sin(a)*(89+r()*3)+3,Math.cos(a)*62-34,.86+r()*.53,a)
    }
  }
}
