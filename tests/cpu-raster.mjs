// Deterministic software projection for model QA. Reads the real posed vertex
// buffers from Three, applies depth testing and a simple studio light. No GPU,
// native window, image file input, or system pointer is used.
import * as T from 'three'
import {createCanvas} from '@napi-rs/canvas'
import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'

const sat=v=>Math.max(0,Math.min(1,v))
const srgb=x=>x<=.0031308?12.92*x:1.055*Math.pow(x,.416666667)-.055
const gamma=new Uint8ClampedArray(65537)
for(let i=0;i<gamma.length;i++)gamma[i]=Math.round(255*srgb(Math.min(1,i/16384)))
const curve=x=>gamma[Math.max(0,Math.min(65536,Math.floor(16384*x)))]
const textures=new WeakMap()
function readTexture(t){
  if(!t?.image?.getContext)return
  if(textures.has(t))return textures.get(t)
  const w=t.image.width,h=t.image.height
  const map=t.image.getContext('2d').getImageData(0,0,w,h)
  const pixels=new Float32Array(w*h*4)
  for(let j=0;j<pixels.length;j++)pixels[j]=j%4===3?map.data[j]/255:(map.data[j]/255)**2.2
  const result={pixels,w,h};textures.set(t,result)
  return result
}
export function studio(subject,{width=620,height=704,angle=Math.PI,elevation=.065,y=.95,x=0,back=0,distance=3.16,fov=39,ss=1.5,background='#536970',rooted=true,outline=0}={}) {
  const w=Math.floor(width*ss),h=Math.floor(height*ss)
  const canvas=createCanvas(w,h),ctx=canvas.getContext('2d')
  const bg=ctx.createLinearGradient(0,0,0,h)
  bg.addColorStop(0,background);bg.addColorStop(1,'#c7d4ce')
  ctx.fillStyle=bg;ctx.fillRect(0,0,w,h)
  const image=ctx.getImageData(0,0,w,h),out=image.data
  const zbuf=new Float32Array(w*h);zbuf.fill(Infinity)
  const camera=new T.PerspectiveCamera(fov,w/h,.025,180)
  const pivot=new T.Vector3(x,y,back)
  if(rooted)pivot.add(subject.position)
  camera.position.set(Math.sin(angle)*distance,Math.sin(elevation)*distance,Math.cos(angle)*distance).add(pivot)
  camera.lookAt(pivot);camera.updateMatrixWorld()
  const view=camera.matrixWorldInverse
  const proj=camera.projectionMatrix.elements
  const v=new T.Vector3(),v0=new T.Vector3(),v1=new T.Vector3(),n=new T.Vector3(),f=new T.Vector3()
  subject.updateWorldMatrix(true,false)
  subject.updateMatrixWorld(true)
  let total=0,seen=0
  const records=[]
  subject.traverseVisible(o=>{if(o.isMesh && !o.isInstancedMesh)records.push(o)})
  records.sort((a,b)=>a.renderOrder-b.renderOrder)
  for(const obj of records){
    const g=obj.geometry,mat=obj.material
    if(mat.isShaderMaterial || !g.attributes.position||mat.opacity<.15)continue
    const {position:pos,uv,color:col}=g.attributes
    const texture=readTexture(mat.map)
    const world=new T.Matrix4().multiplyMatrices(view,obj.matrixWorld)
    const vertices=new Float32Array(pos.count*13)
    const ix=g.index?.array
    const num=ix?.length??pos.count
    if(obj.isSkinnedMesh)obj.skeleton.update()
    for(let k=0;k<pos.count;k++){
      const j=k*13
      obj.getVertexPosition(k,v).applyMatrix4(world)
      const z=-v.z
      vertices[j]=w*(.5+v.x*proj[0]/(2*z))
      vertices[j+1]=h*(.5-v.y*proj[5]/(2*z))
      vertices[j+2]=z
      vertices[j+3]=v.x;vertices[j+4]=v.y;vertices[j+5]=v.z
      vertices[j+6]=mat.color.r*(col?col.getX(k):1)
      vertices[j+7]=mat.color.g*(col?col.getY(k):1)
      vertices[j+8]=mat.color.b*(col?col.getZ(k):1)
      if(uv){vertices[j+9]=uv.getX(k);vertices[j+10]=uv.getY(k)}
    }
    const normals=new Float32Array(pos.count*3)
    for(let t=0;t<num;t+=3) {
      const a=ix?ix[t]:t,b=ix?ix[t+1]:t+1,c=ix?ix[t+2]:t+2
      v.fromArray(vertices,a*13+3)
      v0.fromArray(vertices,b*13+3).sub(v)
      v1.fromArray(vertices,c*13+3).sub(v)
      n.crossVectors(v0,v1)
      for(const k of [a,b,c]){normals[k*3]+=n.x;normals[k*3+1]+=n.y;normals[k*3+2]+=n.z}
    }
    for(let k=0;k<pos.count;k++){
      const j=k*13
      n.fromArray(normals,k*3).normalize()
      f.fromArray(vertices,j+3).normalize()
      if(n.dot(f)>0)n.negate()
      const cosine=n.x*-.45+n.y*.607+n.z*.655
      const edge=(1-Math.abs(n.dot(f)))**3
      let brightness=.52+.47*sat(.3+cosine*.83)
      if(mat.isMeshBasicMaterial)brightness=1
      vertices[j+6]*=brightness;vertices[j+7]*=brightness;vertices[j+8]*=brightness
      const rim=edge*(.14+.64*sat(cosine))
      vertices[j+6]+=.029*rim;vertices[j+7]+=.082*rim;vertices[j+8]+=.098*rim
    }
    const q=vertices
    for(let t=0;t<num;t+=3){
      const a=(ix?ix[t]:t)*13,b=(ix?ix[t+1]:t+1)*13,c=(ix?ix[t+2]:t+2)*13
      total++
      const az=q[a+2],bz=q[b+2],cz=q[c+2]
      if(Math.min(az,bz,cz)<=.02 || Math.max(az,bz,cz)>180)continue
      const ax=q[a],ay=q[a+1],bx=q[b],by=q[b+1],cx=q[c],cy=q[c+1]
      const x0=Math.max(0,Math.floor(Math.min(ax,bx,cx))),x1=Math.min(w-1,Math.ceil(Math.max(ax,bx,cx)))
      const y0=Math.max(0,Math.floor(Math.min(ay,by,cy))),y1=Math.min(h-1,Math.ceil(Math.max(ay,by,cy)))
      if(x1<x0||y1<y0)continue
      const area=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy)
      if(Math.abs(area)<.01)continue
      if(mat.side===T.FrontSide&&area>0)continue
      seen++
      const u1=(by-cy)/area,u2=(cx-bx)/area,v1=(cy-ay)/area,v2=(ax-cx)/area
      for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
        const i=y*w+x,dx=x+.5-cx,dy=y+.5-cy
        const u=(u1*dx+u2*dy),v=(v1*dx+v2*dy),z=1-u-v
        if(u<-.0001||v<-.0001||z<-.0001)continue
        const depth=1/(u/az+v/bz+z/cz)
        if(depth>zbuf[i]+.000005)continue
        const wi=u*depth/az,wj=v*depth/bz,wk=z*depth/cz
        let r=wi*q[a+6]+wj*q[b+6]+wk*q[c+6],gg=wi*q[a+7]+wj*q[b+7]+wk*q[c+7],bb=wi*q[a+8]+wj*q[b+8]+wk*q[c+8]
        let alpha=mat.opacity
        if(texture&&uv){
          const tx=Math.round(sat(wi*q[a+9]+wj*q[b+9]+wk*q[c+9])*(texture.w-1))
          const ty=Math.round((1-sat(wi*q[a+10]+wj*q[b+10]+wk*q[c+10]))*(texture.h-1))
          const px=texture.pixels,id=(ty*texture.w+tx)*4
          alpha*=px[id+3]
          if(alpha<.02||alpha<mat.alphaTest)continue
          r*=px[id];gg*=px[id+1];bb*=px[id+2]
        }
        const o=i*4
        out[o]=curve(r)*alpha+out[o]*(1-alpha)
        out[o+1]=curve(gg)*alpha+out[o+1]*(1-alpha)
        out[o+2]=curve(bb)*alpha+out[o+2]*(1-alpha)
        if(mat.depthWrite)zbuf[i]=depth
      }
    }
  }
  if(outline>0)for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
    const j=y*w+x,d=zbuf[j]
    if(Number.isFinite(d)&&Math.max(zbuf[j+1],zbuf[j-1],zbuf[j+w],zbuf[j-w])>d+.025){
      for(let k=0;k<3;k++)out[j*4+k]*=1-outline
    }
  }
  ctx.putImageData(image,0,0)
  const final=createCanvas(width,height)
  final.getContext('2d').drawImage(canvas,0,0,width,height)
  final.report={seen,total}
  return final
}
export function panel(name,images,columns=images.length) {
  const w=images[0].width,h=images[0].height
  const c=createCanvas(w*columns,h*Math.ceil(images.length/columns)),ctx=c.getContext('2d')
  for(let i=0;i<images.length;i++)ctx.drawImage(images[i],i%columns*w,Math.floor(i/columns)*h)
  mkdirSync('.qa',{recursive:true})
  writeFileSync(resolve('.qa',name+'.png'),c.toBuffer('image/png'))
  console.log('CPU studio',name,c.width,c.height)
}
