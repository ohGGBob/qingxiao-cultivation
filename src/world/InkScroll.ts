import * as T from 'three'
import { rng, TAU } from '../utils/math'
import { noise } from './Noise'

type Context=CanvasRenderingContext2D
function calligraphicPine(c:Context,sx:number,sy:number,h:number,seed:number,color:string) {
  const random=rng(seed)
  c.save();c.translate(sx,sy);c.scale(h/280,h/280)
  c.strokeStyle=color;c.lineCap='round';c.fillStyle=color
  c.beginPath();c.moveTo(-11,7);c.bezierCurveTo(-3,-70,-33,-124,-13,-174)
  c.quadraticCurveTo(10,-240,0,-279);c.bezierCurveTo(23,-250,-9,-153,-6,-122)
  c.quadraticCurveTo(-5,-71,5,0);c.fill()
  for(let i=0;i<8;i++){
    const sign=i%2?1:-1
    const width=(92-i*7)*(.8+.52*random())
    const x=-9+Math.sin(i*2.5)*8,y=-97-i*22
    c.lineWidth=3.9-i*.33;c.beginPath();c.moveTo(x,y)
    c.bezierCurveTo(x+sign*30,y-19,x+sign*width*.73,y+3,x+sign*width,y-11);c.stroke()
    for(let j=0;j<17;j++) {
      c.save()
      c.globalAlpha=.46+random()*.42
      const tx=x+sign*width*(.32+.82*random()),ty=y-9-random()*12
      c.lineWidth=.92
      for(let k=0;k<12;k++){
        const t=random()*TAU
        c.beginPath();c.moveTo(tx,ty)
        c.lineTo(tx+(8+random()*24)*Math.cos(t),ty+(7+random()*13)*Math.sin(t));c.stroke()
      }
      c.restore()
    }
  }
  c.restore()
}

/** A unique painted hanging scroll in each open hall. */
export function scrollMap(name:string,seed:number) {
  const canvas=document.createElement('canvas')
  canvas.width=960;canvas.height=960
  const c=canvas.getContext('2d')!
  const rand=rng(seed)
  const sky=c.createLinearGradient(0,0,97,930)
  sky.addColorStop(0,'#efe2bb');sky.addColorStop(.54,'#f6ecd0');sky.addColorStop(1,'#d8decd')
  c.fillStyle=sky;c.fillRect(0,0,960,960)
  for(let i=0;i<25000;i++) {
    c.fillStyle=i%2?'#927f5022':'#fffee634'
    c.fillRect(rand()*960,rand()*960,rand()*6+.2,rand()*.96+.1)
  }
  // Red sun, gathering geese and layers of ink wash.
  const sun=335+rand()*330
  c.fillStyle='#cd6446';c.beginPath();c.arc(sun,267,68,0,TAU);c.fill()
  const palette=['#a7b7ab','#789c98','#5c8785','#306363','#15414a']
  for(let j=0;j<5;j++){
    const y=382+98*j
    const ridge=(x:number)=>{
      const a=noise(x*.00471,j*3.277+seed*.013)
      const detail=noise(x*.0217,j+seed)*42+noise(x*.084,j*2.33)*12
      const steep=Math.abs(x-480)/480
      return y-(.26+.74*steep)*a*(235+j*21)-detail+9*Math.cos(x*.0092)
    }
    const wash=c.createLinearGradient(0,y-157,0,y+38)
    wash.addColorStop(0,palette[j]);wash.addColorStop(1,j===4?'#759784':'#efe9cd')
    c.fillStyle=wash
    c.beginPath();c.moveTo(0,y+46)
    for(let i=0;i<=960;i++)c.lineTo(i,ridge(i))
    c.lineTo(960,y+46);c.closePath();c.fill()
    c.save()
    for(let i=0;i<900;i++){
      const x=rand()*960,h=ridge(x)
      c.globalAlpha=.06+.07*rand()
      c.strokeStyle=palette[j];c.lineWidth=.3+rand()*2
      c.beginPath();c.moveTo(x,h);c.lineTo(x-18*rand(),h+rand()*64);c.stroke()
    }
    c.restore()
    for(let k=0;k<7;k++) {
      const x=rand()*960
      if(Math.abs(x-480)>229)calligraphicPine(c,x,ridge(x)+7,16+rand()*36,seed+k,palette[j])
    }
  }
  c.fillStyle='#cbd5bf';c.fillRect(0,824,960,136)
  c.strokeStyle='#5f8580'
  for(let k=0;k<114;k++){
    c.globalAlpha=rand()*.38
    c.lineWidth=.25+rand()*1.8
    const x=rand()*960,y=829+rand()*132
    c.beginPath();c.moveTo(x,y);c.lineTo(x+89*rand(),y);c.stroke()
  }
  c.globalAlpha=1
  c.fillStyle='#234e51'
  c.beginPath();c.moveTo(0,778);c.quadraticCurveTo(222,738,492,960);c.lineTo(0,960);c.fill()
  c.beginPath();c.moveTo(960,694);c.quadraticCurveTo(847,819,593,960);c.lineTo(960,960);c.fill()
  calligraphicPine(c,154,806,289,seed*7,'#153b41')
  calligraphicPine(c,846,778,244,seed*13,'#213f42')
  for(let i=0;i<7;i++) {
    const x=321+rand()*384,y=134+rand()*197
    c.beginPath();c.lineWidth=2.47;c.strokeStyle='#21414a';c.moveTo(x-19,y-6)
    c.quadraticCurveTo(x-10,y-8,x,y+4);c.quadraticCurveTo(x+7,y-6,x+17,y-2);c.stroke()
  }
  const caption=name==='凌霄殿'?'清风入怀':name==='丹霞阁'?'一叶知春':name==='藏经楼'?'观山问道':name==='听松居'?'松泉有声':'行舟万里'
  c.font='67px STXingkai, STKaiti, KaiTi, serif';c.fillStyle='#203b3a';c.textAlign='center'
  for(let j=0;j<caption.length;j++)c.fillText(caption[j],808,121+j*71)
  c.fillStyle='#a93a27';c.fillRect(789,365,38,59)
  c.fillStyle='#f9e8c9';c.font='24px STKaiti, KaiTi, serif';c.fillText('青',808,390);c.fillText('岚',808,415)
  c.strokeStyle='#917046';c.lineWidth=3;c.strokeRect(12,12,936,936);c.lineWidth=1;c.strokeRect(22,22,916,916)
  const texture=new T.CanvasTexture(canvas)
  texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4
  return texture
}
