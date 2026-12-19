import * as T from 'three'
import { Geo, mix, Point, tint } from '../utils/Geometry'
import { rng, TAU, lerp } from '../utils/math'
import { blue, bronze, gold, granite, ink, jade, lacquer, paper, shadowWood, timber, white } from './Architecture'
import { scrollMap } from './InkScroll'

type Rect=(x:number,z:number,w:number,d:number,bottom:number,top:number,floor?:boolean,camera?:boolean)=>void
function vessel(g:Geo,x:number,y:number,z:number,r:number,h:number,glaze:number,lid=true){
  g.rings([[y,r*.5,r*.5,x,z],[y+.062*h,r*.73,r*.73,x,z],[y+.42*h,r,r,x,z],[y+.65*h,r*.94,r*.94,x,z],
    [y+.82*h,r*.58,r*.58,x,z],[y+.97*h,r*.47,r*.47,x,z],[y+h,r*.57,r*.57,x,z]],(_u,t)=>mix(0x245060,glaze,t*.83+.14),12)
  for(let j=0;j<2;j++){
    const v=y+(j?.89:.42)*h,w=(j?.577:1.014)*r
    g.beam([x,v,z],[x,v+.024*h,z],w,w,j?bronze:gold,12,false)
  }
  g.beam([x,y+.985*h,z],[x,y+1.022*h,z],r*.52,r*.53,ink,10)
  if(lid){
    g.beam([x,y+1.013*h,z],[x,y+1.088*h,z],r*.66,r*.19,bronze,12,true)
    g.orb([x,y+1.096*h,z],r*.128,r*.139,r*.128,gold,8,4)
  }
}
function incense(g:Geo,x:number,y:number,z:number,size:number){
  const burner=new Geo()
  for(let j=0;j<3;j++){
    const a=j*TAU/3
    burner.beam([Math.sin(a)*.24,.03,Math.cos(a)*.24],[Math.sin(a)*.168,.23,Math.cos(a)*.168],.06,.05,bronze,7)
  }
  burner.rings([[.16,.129],[.173,.227],[.278,.349],[.399,.368],[.501,.288],[.531,.371],[.586,.398]],(_u,v)=>mix(0x284c4c,0x916c3a,v),18)
  burner.beam([0,.512,0],[0,.556,0],.377,.397,gold,18)
  burner.beam([0,.556,0],[0,.568,0],.355,.354,0x6d6455,18)
  for(const k of [-1,1]){
    for(let i=0;i<10;i++){
      const point=(q:number):Point=>[k*(.347+.117*Math.cos((q-.5)*Math.PI*1.18)),.486+.155*Math.sin((q-.5)*Math.PI*1.18),0]
      burner.beam(point(i/10),point((i+1)/10),.024,.024,bronze,6,false)
    }
  }
  for(let j=-1;j<=1;j++){
    const top:Point=[j*.107,1.039-j*.046,0]
    burner.beam([j*.052,.551,0],top,.011,.007,lacquer,5)
    burner.orb(top,.012,.022,.012,tint(0xff7236,3.7),6,4)
  }
  g.append(burner,x,y,z,0,size)
}

function rack(name:string,seed:number){
  const g=new Geo(),rand=rng(seed)
  g.block([0,1.28,-.274],2.81,2.47,.102,shadowWood)
  for(const s of [-1,1]) {
    g.block([s*1.36,1.29,0],.127,2.59,.672,timber,.016)
    g.block([s*1.36,2.4,0],.156,.054,.692,bronze)
  }
  for(let j=0;j<5;j++) {
    const sy=.112+.579*j
    g.block([0,sy,0],2.74,.091,.642,timber,.02)
    if(j===4)continue
    for(let k=0;k<4;k++){
      const x=(k-1.5)*.646
      if(name==='丹霞阁'&&j>0){
        const h=.216+rand()*.185
        vessel(g,x,sy+.051,.06,h*.47,h,rand()>.45?0x8bc4a2:0x8face3)
      } else {
        const n=3+Math.floor(rand()*3)
        const tone=[0x2f505e,0x38786e,0x754233,0x91623c][Math.floor(rand()*4)]
        for(let m=0;m<n;m++){
          const x1=x+(rand()-.5)*.066,h=sy+.083+m*.086
          g.block([x1,h,.067],.52,.078,.364,tint(tone,.65+rand()*.65))
          g.block([x1,h,.252],.489,.048,.012,paper)
          g.block([x1-.166,h,.265],.011,.074,.012,bronze)
        }
      }
    }
  }
  g.block([0,2.56,0],3.048,.127,.771,timber,.026)
  return g
}
export function furnish(name:string,g:Geo,group:T.Group,add:Rect,w:number,d:number,base:number,h:number,grand:boolean){
  const z=-d*.5,seed=name.charCodeAt(0),size=h*.674
  const scroll=new T.Mesh(new T.PlaneGeometry(size,size),new T.MeshBasicMaterial({map:scrollMap(name,seed)}))
  scroll.name=name+' · 题画'
  scroll.position.set(0,base+h*.546,z+.414)
  group.add(scroll)
  for(const s of [-1,1]){
    const cy=base+h*.546+s*(size*.5+.031)
    g.beam([-size*.589,cy,z+.418],[size*.589,cy,z+.418],.049,.049,bronze,9)
    for(const k of [-1,1])g.orb([k*size*.59,cy,z+.418],.072,.069,.069,gold,8,5)
    // Open sides of the room have furniture but leave a clear central path.
    const cx=s*(w*.5-.662)
    const shelf=rack(name,seed+s*17)
    const rz=grand?-1.66:-.391
    g.append(shelf,cx,base,rz,-s*Math.PI*.5,grand?1.31:1)
    add(cx,rz,.71,grand?3.83:2.86,base,base+(grand?3.45:2.67))
    if(grand) {
      g.append(shelf,cx,base,2.25,-s*Math.PI*.5,1.31)
      add(cx,2.25,.71,3.83,base,base+3.39)
      const u=s*w*.324
      g.beam([u,base+.07,1.82],[u,base+h,1.82],.224,.203,lacquer,12)
      add(u,1.82,.47,.47,base,base+h,false)
      for(const y of [.19,.32,h-.43])g.beam([u,base+y,1.82],[u,base+y+.086,1.82],.247,.247,bronze,10)
    }
    const pot=w*(grand?.221:.254)
    vessel(g,s*pot,base+.01,z+1.231,grand?.411:.248,grand?1.21:.77,0x679b95,false)
    for(let j=0;j<6;j++){
      const x=s*pot,py=base+(grand?1.187:.741),pz=z+1.264
      const tip:Point=[x+Math.sin(j*2.17)*.48,py+.73+.39*Math.sin(j*4.56),pz+Math.cos(j)*.331]
      g.beam([x,py-.12,pz],tip,.019,.007,0x438165,6)
      const leaf:Point=[(x+tip[0])*.5,(py+tip[1])*.5,pz+.041]
      g.triangle(leaf,[x+.334,py+.083,pz+.164],[x+.211,py+.247,pz+.18],0x568b53)
      g.orb(tip,.069,.065,.063,j%2?0xf7c375:0xe39280,7,4)
    }
    const x=s*w*.158
    g.block([x,base+.52,z+2.066],.036,.486,.014,bronze)
    g.block([x,base+.793,z+2.066],.461,.042,.023,bronze)
  }
  const altar=base+.939
  incense(g,0,altar,z+1.457,grand?1.14:.67)
  for(let j=-3;j<=3;j++) {
    if(!j)continue
    const x=j*(grand?.613:.323)
    g.block([x,base+.347,z+2.077],grand?.47:.23,.428,.041,shadowWood,.013)
    g.block([x,base+.524,z+2.102],grand?.391:.189,.026,.022,bronze)
    g.orb([x,base+.389,z+2.122],.042,.056,.023,gold,7,4)
  }
  const half=w*.5-.26
  for(let k=0;k<8;k++) {
    const u=lerp(-half,half,(k+.5)/8),v=base+h-.21
    g.block([u,v,0],.136,.318,d-.23,timber)
    if(grand)g.block([u,v-.171,0],.097,.026,d-.31,gold)
  }
  const rugWidth=w*.392,rugDepth=d*.48
  g.block([0,base+.012,0],rugWidth,.022,rugDepth,blue)
  for(const k of [-1,1]){
    g.block([k*(rugWidth*.5-.096),base+.028,0],.034,.012,rugDepth-.131,gold)
    g.block([0,base+.028,k*(rugDepth*.5-.096)],rugWidth-.131,.012,.033,gold)
    const x=k*(rugWidth*.5+.423)
    for(let j=0;j<(grand?3:1);j++){
      const zc=(j-(grand?1:0))*1.53
      g.beam([x,base+.014,zc],[x,base+.099,zc],.416,.369,0x906349,16)
      g.beam([x,base+.099,zc],[x,base+.111,zc],.373,.36,white,16)
    }
    for(let j=0;j<3;j++){
      const a=(j-1)*.141,x=k*(w*.251+a)
      g.beam([x,base+.16,z+.138],[x,base+h-.13,z+.138],.038,.033,j===1?granite:bronze,5)
    }
  }
  for(let j=0;j<8;j++){
    const a=j*TAU/8,b=a+TAU/16
    const point=(theta:number,r:number):Point=>[Math.sin(theta)*r,base+.031,Math.cos(theta)*r]
    g.triangle(point(a-.182,.24),point(a,.976),point(a+.182,.24),j%2?gold:jade)
    g.triangle(point(b-.241,.49),point(b,.19),point(b+.232,.49),0x3f8288)
  }
}
