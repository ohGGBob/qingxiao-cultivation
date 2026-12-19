import {createCanvas,loadImage} from '@napi-rs/canvas'
import {createServer} from 'vite'
import assert from 'node:assert/strict'
import {writeFileSync,mkdirSync} from 'node:fs'
const server=await createServer({configFile:false,optimizeDeps:{noDiscovery:true,include:[]},appType:'custom',server:{middlewareMode:true,hmr:false,watch:null},logLevel:'error'})
try{
  const {itemIllustration}=await server.ssrLoadModule('/src/ui/ItemArt.ts')
  const {items,itemIds}=await server.ssrLoadModule('/src/data/items.ts')
  const cvs=createCanvas(1050,555),ctx=cvs.getContext('2d')
  ctx.fillStyle='#f6f1df';ctx.fillRect(0,0,cvs.width,cvs.height)
  const seen=new Set()
  for(let j=0;j<itemIds.length;j++){
    const key=itemIds[j],svg=itemIllustration(key,129)
    const image=await loadImage(Buffer.from(svg))
    const x=(j%7)*150+10,y=Math.floor(j/7)*180+8
    ctx.drawImage(image,x,y)
    const data=ctx.getImageData(x,y,129,129).data
    let filled=0
    for(let i=0;i<data.length;i+=4)if(data[i]<225||data[i+1]<212||data[i+2]<195)filled++
    assert.ok(filled>870,key+' insufficient detail')
    seen.add(Buffer.from(data).toString('base64'))
    ctx.fillStyle='#253f45';ctx.font='20px STKaiti, KaiTi, sans-serif';ctx.textAlign='center';ctx.fillText(items[key].name,x+64,y+148)
  }
  assert.equal(seen.size,itemIds.length)
  mkdirSync('.qa',{recursive:true})
  writeFileSync('.qa/item-art.png',cvs.toBuffer('image/png'))
  console.log('PASS · distinct inventory illustrations',seen.size)
}finally{await server.close()}
