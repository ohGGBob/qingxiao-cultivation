import { start,artifacts } from './browser.mjs'
import { writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
const {page,done}=await start(900,540)
try{
  await page.evaluate(()=>{
    const audio=window.__game.audio.bus
    const local=audio.ctx.createMediaStreamDestination()
    audio.meter.connect(local)
    const track=new MediaRecorder(local.stream,{mimeType:'audio/webm;codecs=opus',audioBitsPerSecond:96000})
    const data=[]
    track.ondataavailable=e=>data.push(e.data)
    window.soundTake=()=>new Promise(res=>{
      track.onstop=async()=>{
        const reader=new FileReader()
        reader.onload=()=>res(reader.result)
        reader.readAsDataURL(new Blob(data))
        audio.meter.disconnect(local)
        local.stream.getTracks().forEach(t=>t.stop())
      }
      track.stop()
    })
    track.start()
  })
  await page.waitForTimeout(7800)
  await page.keyboard.down('w');await page.waitForTimeout(1100);await page.keyboard.up('w')
  await page.mouse.down();await page.waitForTimeout(1700);await page.mouse.up()
  await page.waitForTimeout(1000)
  await page.keyboard.press('e');await page.waitForTimeout(1000)
  await page.keyboard.press('q');await page.waitForTimeout(3500)
  const data=await page.evaluate(()=>window.soundTake())
  const bytes=Buffer.from(data.slice(data.indexOf(',')+1),'base64')
  writeFileSync(resolve(artifacts,'mix.webm'),bytes)
  console.log('recording',bytes.length)
}finally{await done()}
