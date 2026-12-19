import {start} from './browser.mjs'
import assert from 'node:assert/strict'
const {page,done,shot}=await start(1024,666)
try{
  await page.evaluate(()=>{
    const g=window.__game
    g.testPlay?.()
    const c=g.combat
    window.threats=[];window.contacts=[]
    const a=c.onWarn,b=c.onContact
    c.onWarn=e=>{window.threats.push(e.move);a(e)}
    c.onContact=e=>{window.contacts.push([e.type,e.value,e.target?.kind]);b(e)}
    window.bout=(id,d)=>{
      c.reset()
      window.threats.length=window.contacts.length=0
      g.effects.clear();g.battleUI.clear()
      for(const e of g.enemies.list){
        if(e.id===22) {e.home.set(87,14.09,-190);e.pos.copy(e.home)}
        if(e.id===id){e.home.set(87,14.09,-187);e.pos.copy(e.home)}
        else if(e.id===22||e.id===4||e.id===5){e.home.set(300,120,300);e.pos.copy(e.home)}
      }
      g.body.place(87,-187+d)
      c.damage.grace=0
      g.input.yaw=0;g.input.pitch=.131;g.camera.reset()
    }
    window.bout(4,2.69)
  })
  for (const [id,name,expected] of [[4,'brute-battle','maul'],[5,'spirit-battle','throw']]){
    if(id===5)await page.evaluate(()=>window.bout(5,10))
    await page.waitForFunction(()=>window.threats.length>0,undefined,{timeout:5000})
    await shot(name)
    await page.waitForFunction(()=>window.contacts.some(e=>e[0]==='enemy'),undefined,{timeout:6500})
    const log=await page.evaluate(()=>[window.threats,window.contacts])
    console.log(name,log)
    assert.ok(log[0].includes(expected));assert.ok(log[1][0][1]>0)
    await page.keyboard.press('q')
    await page.waitForFunction(()=>window.__game.combat.array.active,undefined,{timeout:4500})
    await page.waitForFunction(()=>!window.__game.combat.array.active)
    if(id===4 && await page.evaluate(()=>window.__game.enemies.list[4].alive)) {
      await page.keyboard.press('e')
    }
    await page.waitForFunction(id=>!window.__game.enemies.list[id].alive,id,{timeout:3800})
  }
  // Arrange a hostile beyond a physical gate post. An energy blade must stop at the post.
  const result=await page.evaluate(()=>{
    const g=window.__game,c=g.combat
    c.reset()
    const bossPillarX=3.76,e=g.enemies.list[0]
    g.body.place(bossPillarX,101)
    e.pos.set(bossPillarX,29.105,93.7)
    const full=e.hp
    let blocked=0
    const old=c.onBlock;c.onBlock=(p,k)=>{blocked++;old(p,k)}
    c.projectiles.sword(0,false,2.24)
    for(let i=0;i<64;i++)c.projectiles.update(1/60)
    return [full,e.hp,blocked]
  })
  console.log('pillar intercept',result)
  assert.deepEqual(result,[109,109,1])
}finally{await done()}
