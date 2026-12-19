import * as T from 'three'
import { Geo, Point, Tint, tint } from '../utils/Geometry'
import { clamp, rng, TAU } from '../utils/math'
import { Air, atmospheric } from './Surface'

export const enum Leaf { Wood, Pine, Bamboo, Willow, Blossom, Bush, Reed, Broad }

/** Draw botanical silhouettes once. Each card is a small twig, not an entire tree. */
export function leafAtlas() {
  const size=384
  const canvas=document.createElement('canvas')
  canvas.width=4*size;canvas.height=2*size
  const ctx=canvas.getContext('2d')!
  const rand=rng(9127)
  function tone(v:number) {
    const c=Math.round(clamp(v)*255)
    ctx.fillStyle='rgb('+c+','+c+','+c+')'
    ctx.strokeStyle=ctx.fillStyle
  }
  function leaf(x:number,y:number,angle:number,length:number,width:number,val:number,bend=0) {
    ctx.save();ctx.translate(x,y);ctx.rotate(angle)
    tone(val)
    ctx.beginPath();ctx.moveTo(0,0)
    ctx.quadraticCurveTo(length*.38,-width+bend*.25,length,bend)
    ctx.quadraticCurveTo(length*.54,width*.82+bend*.64,0,0)
    ctx.fill()
    if(width>4) {
      tone(val*.84)
      ctx.beginPath();ctx.moveTo(0,0)
      ctx.quadraticCurveTo(length*.58,bend*.23,length,bend)
      ctx.quadraticCurveTo(length*.54,width*.82+bend*.64,0,0)
      ctx.fill()
    }
    ctx.restore()
  }
  function line(x:number,y:number,u:number,v:number,w:number,val=.64) {
    tone(val);ctx.beginPath();ctx.lineWidth=w;ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke()
  }
  for(let tile=0;tile<8;tile++) {
    ctx.save()
    ctx.translate((tile%4)*size,Math.floor(tile/4)*size)
    ctx.beginPath();ctx.rect(5,5,size-10,size-10);ctx.clip()
    if(tile===Leaf.Wood){tone(1);ctx.fillRect(0,0,size,size)}
    if(tile===Leaf.Pine) {
      for(let i=0;i<94;i++){
        const a=rand()*TAU,r=rand()**.57*134
        const x=192+Math.cos(a)*r,y=192+Math.sin(a)*r*.85
        line(192,192,x,y,4)
        const val=.69+rand()*.25
        for(let j=0;j<28;j++){
          const d=rand()*32,b=a+(rand()-.5)*3.5
          leaf(x+Math.cos(b)*d,y+Math.sin(b)*d,b,12+rand()*22,3+rand()*6,val*(.9+rand()*.2),5)
        }
      }
    }
    if(tile===Leaf.Bamboo) {
      for(let i=0;i<7;i++) {
        const a=-Math.PI*.89+i*.405
        const x=192+Math.cos(a)*123,y=298+Math.sin(a)*210
        line(192,369,x,y,3.2)
        for(let j=0;j<10;j++){
          const t=.28+rand()*.75,dir=a+(rand()-.5)*2.15
          leaf(192+(x-192)*t,369+(y-369)*t,dir,48+rand()*71,8+rand()*10,.69+rand()*.3,21)
        }
      }
    }
    if(tile===Leaf.Willow) {
      for(let i=0;i<14;i++){
        const x=31+i*24,span=187+rand()*168
        const offset=(rand()-.5)*67
        let lx=x,ly=8
        for(let j=0;j<27;j++){
          const t=j/27,u=x+t*offset+Math.sin(t*5+i)*12,v=8+t*span
          line(lx,ly,u,v,1.8)
          leaf(u,v,1.57+(j%2?.7:-.7)*rand(),21+rand()*25,5+rand()*6,.67+rand()*.33,7)
          lx=u;ly=v
        }
      }
    }
    if(tile===Leaf.Blossom) {
      for(let i=0;i<86;i++){
        const a=rand()*TAU,r=rand()**.53*157
        const x=192+Math.cos(a)*r,y=192+Math.sin(a)*r*.81
        const val=.67+rand()*.28
        for(let k=0;k<9;k++) {
          const u=x+rand()*54-27,v=y+rand()*46-23
          const s=6+rand()*12
          for(let j=0;j<5;j++) leaf(u,v,j*TAU/5+k,s,s*.82,val*(.92+rand()*.21))
        }
      }
    }
    if(tile===Leaf.Bush || tile===Leaf.Broad) {
      const bush=tile===Leaf.Bush
      for(let i=0;i<(bush?17:42);i++){
        const a=(bush?-.5:0)*Math.PI+(rand()-.5)*(bush?2.48:TAU),r=rand()*(bush?142:94)+46
        const ox=192,oy=bush?361:192
        const x=ox+Math.cos(a)*r,y=oy+Math.sin(a)*r*(bush?1.57:.86)
        line(ox,oy,x,y,3)
        for(let j=0;j<17;j++){
          const t=.32+rand()*.83
          leaf(ox+(x-ox)*t,oy+(y-oy)*t,a+(rand()-.5)*2.7,22+rand()*28,8+rand()*12,.67+rand()*.33,9)
        }
      }
    }
    if(tile===Leaf.Reed) {
      for(let j=0;j<32;j++) {
        const x=73+rand()*238,len=97+rand()*220
        leaf(x,375,-1.57+(rand()-.5)*.99,len,4+rand()*9,.65+rand()*.35,(x-192)*.39)
      }
    }
    ctx.restore()
  }
  const atlas=new T.CanvasTexture(canvas)
  atlas.colorSpace=T.SRGBColorSpace
  atlas.anisotropy=2
  return atlas
}
export function woodUV(g:Geo) {
  for(let i=0;i<g.uv.length;i+=2){g.uv[i]=.125;g.uv[i+1]=.75}
}
/** Pitch 0 is upright. Pitch PI/2 points the twig away from the observer. */
export function card(g:Geo,kind:Leaf,center:Point,w:number,h:number,angle:number,pitch:number,color:Tint,gradient=.68) {
  const [x,y,z]=center
  const c=Math.cos(angle),s=Math.sin(angle),cp=Math.cos(pitch),sp=Math.sin(pitch)
  const idx=g.n,col=kind%4,row=1-Math.floor(kind/4)
  const point=(i:number,j:number)=>{
    const u=(i-.5)*w,v=(j-.5)*h
    g.point([x+c*u-s*sp*v,y+cp*v,z-s*u-c*sp*v],j?color:tint(color,gradient),(col+.018+i*.964)*.25,(row+.018+j*.964)*.5)
  }
  point(0,0);point(1,0);point(1,1);point(0,1)
  g.indices.push(idx,idx+1,idx+2,idx,idx+2,idx+3)
}
export function leafMaterial(air:Air) {
  const material=new T.MeshLambertMaterial({map:leafAtlas(),vertexColors:true,alphaTest:.34,side:T.DoubleSide})
  return atmospheric(material,'trees',s=>{
    s.uniforms.breeze=air.time
    s.uniforms.eyeTarget=air.focus
    s.uniforms.brush=air.noise
    s.uniforms.sunUp=air.daylight
    s.vertexShader='uniform float breeze;varying float isLeaf;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      isLeaf=step(.001,abs(uv.x-.125)+abs(uv.y-.75));
      vec3 origin=instanceMatrix[3].xyz;
      float wave=sin(origin.x*.51+origin.z*.33+breeze*1.26);
      float tremble=sin(position.x*2.6+position.z*3.2+breeze*3.3+origin.x);
      float flex=clamp(position.y*.1,0.,1.);
      transformed.x+=wave*flex*flex*.18+isLeaf*.071*tremble*flex;
      transformed.z+=sin(breeze+origin.x)*flex*flex*.13;
      transformed.y+=isLeaf*.052*wave*cos(position.z*2.+breeze*3.);
    `)
    s.fragmentShader='varying float isLeaf;uniform vec3 eyeTarget;uniform sampler2D brush;uniform float sunUp;\n'+s.fragmentShader.replace('#include <alphatest_fragment>',`
      #include <alphatest_fragment>
      vec3 toFocus = eyeTarget+vec3(0.,1.15,0.)-cameraPosition;
      vec3 relative = vLandscapePosition-cameraPosition;
      float along = dot(relative,toFocus)/max(.01,dot(toFocus,toFocus));
      if (along < 1.18) {
        vec3 closest = toFocus*clamp(along,0.,1.);
        float d = length(relative-closest);
        float fade = smoothstep(.74,1.38,d+.28*along);
        vec2 pixel=floor(gl_FragCoord.xy);
        if(fade < fract(dot(vec2(.7548777,.5698403),pixel))) discard;
      }
      if (isLeaf < .5) {
        vec2 barkUv=vec2((vLandscapePosition.x+.61*vLandscapePosition.z)*.95,vLandscapePosition.y*.075);
        vec3 groove=textureLod(brush,barkUv,0.).rgb;
        diffuseColor.rgb*=.83+.44*groove.r+.16*groove.b;
      }
    `).replace('#include <normal_fragment_begin>',`
      #include <normal_fragment_begin>
      vec3 upwards=normalize(mat3(viewMatrix)*vec3(0.,1.,0.));
      normal=normalize(mix(normal,upwards,isLeaf*.69));
    `).replace('#include <opaque_fragment>',`
      outgoingLight+=diffuseColor.rgb*(.09+.285*isLeaf)*(.18+.82*sunUp);
      #include <opaque_fragment>
    `)
  })
}
