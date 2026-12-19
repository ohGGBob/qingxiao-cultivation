import * as T from 'three'
import { Geo, mix, paint, Point, tint } from '../utils/Geometry'
import { rng, TAU, clamp, smooth } from '../utils/math'
import { Physics } from '../core/Physics'
import { atmospheric, Air } from './Surface'
import { Model, WorldStreaming } from './WorldStreaming'
import { HeightField } from './HeightField'
import { noise } from './Noise'
import { nearVista } from '../data/vistas'
import { streamZ, WATER_Y, arena, cave, vault } from '../data/places'

/** Cut faces share a striated material, with fractured shoulders, inclined caps and moss. */
export function crag(seed:number,res=9,green=true,base=0x667682) {
  const rand=rng(seed)
  const g=new Geo(), a=rand()*.62-.31, b=rand()*.5-.25
  const profile=[[.98,-.36],[1,.13],[.89,.66],[.69,.98],[.49,1.03]]
  const sides=Array.from({length:res},(_,i)=>{
    const t=(i+rand()*.37)*TAU/res,r=.79+rand()*.37
    return [r*Math.sin(t),r*Math.cos(t),rand()*.24-.12]
  })
  const cap=green?mix(0x699540,0x567755,rand()):mix(base,0xbdbeb1,.45)
  const rows:Point[][]=profile.map(([width,y],j)=>sides.map(([x,z,v])=>{
    const w=width*(1+(rand()-.5)*.145)
    return [x*w+a*y*.67,y+x*a*.59+z*b*.38+v+(j===2?(rand()-.5)*.28:0),z*w+b*y*.67]
  }))
  for(let i=0;i<res;i++) {
    const next=(i+1)%res, shade=.83+rand()*.24
    for(let j=0;j<rows.length-1;j++){
      const l=rows[j],r=rows[j+1]
      const c=tint(base,shade*(.5+j*.26))
      g.quad(l[i],l[next],r[next],r[i],j===3?mix(c,cap,.45):c,j>=3?cap:tint(c,1.1))
    }
    g.triangle(rows[4][i],rows[4][next],[a*.69,1.09,b*.69],cap)
    g.triangle(rows[0][next],rows[0][i],[0,-.36,0],tint(base,.61))
  }
  return g
}

export function stoneMaterial(air:Air) {
  return atmospheric(paint({roughness:1,flatShading:true,side:T.DoubleSide}),'schist',s=>{
    s.uniforms.brush=air.noise
    s.fragmentShader='uniform sampler2D brush;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 p=vLandscapePosition;
      vec4 broad=texture2D(brush,(p.xz+p.y*.55)*.031);
      vec2 uv=vec2(p.x+p.z*.76,p.y*1.47+p.x*.22-p.z*.21);
      vec4 grain=texture2D(brush,uv*.124+broad.rg*.12);
      vec4 flecks=texture2D(brush,p.xz*.21+p.y*.08+grain.r*.05);
      diffuseColor.rgb*=.72+.32*grain.r+.18*flecks.g+.14*broad.r;
      diffuseColor.rgb*=1.-.21*(1.-smoothstep(.028,.071,broad.b));
      diffuseColor.rgb+=.036*smoothstep(.66,.75,grain.g)*flecks.b;
      diffuseColor.rgb*=.68+.32*smoothstep(3.14,3.64,p.y);
    `)
  })
}

export function reserved(x:number,z:number,r=0) {
  if(Math.abs(x)<41+r && z>85-r && z<166+r) return true
  if(Math.abs(x-51)<14+r && Math.abs(z-120)<8+r) return true
  if(Math.abs(x-196)<18+r && Math.abs(z-2)<17+r) return true
  if(Math.abs(x-arena.x)<33+r && Math.abs(z+182)<41+r) return true
  if(Math.abs(x-vault.x)<11+r && Math.abs(z-vault.z)<17+r) return true
  if(Math.abs(x-cave.x)<16+r && Math.abs(z-cave.z)<10+r) return true
  if(Math.abs(x+132)<5+r && Math.abs(z+5)<18+r) return true
  return false
}
export class Boulders {
  readonly stone:T.MeshStandardMaterial
  readonly boulder:Model
  readonly slab:Model
  constructor(field:HeightField,private physics:Physics,private cells:WorldStreaming,air:Air) {
    this.stone=stoneMaterial(air)
    this.boulder={name:'苔石',near:crag(341,10).build(),far:crag(341,5).build(),material:this.stone,detail:53,range:174}
    this.slab={name:'岩壁',near:crag(603,12,false,0x697987).build(),far:crag(603,7,false,0x697987).build(),material:this.stone,detail:64,range:395,size:112}
    const rand=rng(889)
    for(let i=0;i<6900;i++){
      const x=rand()*810-405,z=rand()*810-405
      if(reserved(x,z,2) || field.path(x,z)>.07)continue
      const y=field.height(x,z),s=field.slope(x,z)
      if(y<WATER_Y-.5)continue
      const wet=y<5.12,steep=s>.87
      if(!wet&&!steep && noise(x*.043,z*.043)<.72)continue
      if(steep && (noise(x*.021+16,z*.022)<.56 || s>2.36 || y>115))continue
      const size=steep ? 2.6+rand()**2*8 : .16+rand()**2*(wet?1.7:1.18)
      if(field.roadDistance(x,z)<size*1.43+2.2 || steep && reserved(x,z,size*1.24))continue
      const height=steep ? size*(.85+rand()*1.56) : size*(.34+rand()*.62)
      const yaw=rand()*TAU
      this.place(steep?this.slab:this.boulder,x,y-height*(steep?.66:.23),z,size,height,yaw,.87+rand()*.42,.72+.45*rand(),!steep||size>2)
      if(steep) {
        const u=x+size*.51,v=z+size*.42
        this.place(this.slab,u,field.height(u,v)-height*.51,v,size*.77,height*.74,yaw+.36,1.16,.72,true)
      }
    }
    for(let i=0;i<196;i++) {
      const x=-209+rand()*116, z=streamZ(x)+(rand()>.5?1:-1)*(4.3+rand()*3)
      if(Math.abs(x+132)<5) continue
      const r=.18+rand()**2*1.12
      this.place(this.boulder,x,field.height(x,z)-.08,z,r,r*(.44+rand()*.42),rand()*TAU,1,.8,r>.65)
    }
    for(let i=0;i<44;i++) {
      const x=-216+rand()*17,z=-5+(rand()>.5?1:-1)*(7.5+rand()*10.7)
      const h=field.height(x,z),r=2.1+rand()*4.2
      const height=clamp((35-h)*smooth(-195,-212,x)+rand()*7,3,19)
      this.place(this.slab,x,h-2,z,r,height,rand()*TAU,.85+rand()*.24,.69)
    }
    for(const sign of [-1,1]){
      this.place(this.slab,-211,22,sign*8-5,6,17,.1,.8,.78)
      this.place(this.slab,-207,8,sign*11-5,5.8,28,.1,.84,.68)
      this.place(this.boulder,-201,3,sign*9-5,4.5,6,.1,.83)
    }
  }
  place(kind:Model,x:number,y:number,z:number,r:number,h:number,angle:number,brightness=1,depth=.86,collide=true) {
    if(nearVista(x,z,r))return
    this.cells.add(kind,x,y,z,r,angle,brightness,0,0,h/r,depth)
    if(collide && r>.48 && h>.35) this.physics.disc(x,z,r*Math.min(.83,depth),y-h*.29,y+h*.94,true)
  }
}
