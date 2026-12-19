import {start} from './browser.mjs'
const w=Number(process.env.WIDTH||1366),h=Number(process.env.HEIGHT||768)
const {page,shot,done}=await start(w,h)
const key=page.keyboard
const click=v=>page.locator('[data-do="'+v+'"]').first().click({timeout:6500})
const mode=name=>page.waitForFunction(name=>window.__game.ui.mode===name,name,{timeout:6000})
const destination=process.argv.slice(2)
const snap=async name=>{
  await page.waitForTimeout(270)
  const overs=await page.evaluate(()=>{
    const root=document.querySelector('.overlay')
    const info=Array.from(root.querySelectorAll('*')).filter(e=>!e.hidden&&e.clientWidth>0&&e.scrollWidth-e.clientWidth>6&&e.tagName!=='svg').map(e=>[e.tagName,e.className,e.scrollWidth-e.clientWidth]).slice(0,10)
    return {mode:window.__game.ui.mode,x:info,overflow:Math.max(0,...Array.from(root.querySelectorAll('.book-page,.story-note,.pause-panel,.shop-panel')).map(e=>e.scrollHeight-e.clientHeight))}
  })
  console.log(name,JSON.stringify(overs))
  if(!destination.length||destination.includes(name))await shot('ui'+w+'-'+name)
}
try{
  await page.evaluate(()=>window.__game.testPlay?.())
  await snap('play')
  await key.press('w')
  await key.press('Tab')
  await mode('book')
  for(const name of ['growth','bag','manuals','skills','alchemy','journal','map']){
    await click(name);await snap(name)
  }
  await click('close')
  await mode('play')
  await key.press('Escape')
  await mode('pause')
  await snap('pause')
  await click('saves');await snap('saves')
  await click('close');await click('resume')
  await key.down('w')
  await page.waitForFunction(()=>window.__game.interactions.near?.id==='elder',undefined,{timeout:6100})
  await key.up('w');await snap('near')
  await key.press('f');await mode('talk');await snap('elder')
  await click('accept')
  await mode('play')
  for(const id of ['instructor','apothecary']){
    await page.evaluate(id=>{
      const g=window.__game,p=g.interactions.people[id].position
      g.body.place(p.x+(id==='apothecary'?1.91:-1.91),p.z)
      g.input.yaw=id==='apothecary'?-1.59:1.53;g.camera.reset()
    },id)
    await page.waitForFunction(id=>window.__game.interactions.near?.id===id,id)
    await key.press('f');await mode('talk');await snap(id)
    if(id==='apothecary'){
      await click('trade');await mode('shop');await snap('shop')
    }
    await key.press('Escape');await mode('play')
  }
} catch(e) {console.log(await page.evaluate(()=>document.querySelector('#ui').innerText.slice(0,1200)));await shot('screen-failure');throw e}
finally{await done()}
