import {createServer} from 'vite'
import assert from 'node:assert/strict'
const vite=await createServer({configFile:false,optimizeDeps:{noDiscovery:true,include:[]},server:{middlewareMode:true,hmr:false,watch:null},appType:'custom',logLevel:'error'})
try {
  const load=file=>vite.ssrLoadModule('/src/'+file+'.ts')
  const {freshGrowth,CultivationSystem}=await load('cultivation/CultivationSystem')
  const {QuestSystem,freshJournal}=await load('quests/QuestSystem')
  const {SaveStore,parseSave}=await load('core/SaveStore')
  const {DamageSystem}=await load('combat/DamageSystem')
  const {Physics}=await load('core/Physics')
  const {CharacterController}=await load('characters/CharacterController')
  const {realms}=await load('data/realms')
  const {formulae,items}=await load('data/items')
  const color={setHex(){}}
  const actor={light:{glow:{value:color},rim:{value:0}},charm:{children:[{material:{emissive:color}}]}}
  const g=freshGrowth(),h=new DamageSystem({position:{x:0,y:0,z:0}}),c=new CultivationSystem(g,h,actor)
  const j=freshJournal(),q=new QuestSystem(j,c,()=>41)
  const before=structuredClone(g)
  assert.ok(!c.breakthrough().ok)
  assert.ok(!c.brew('foundation').ok)
  assert.ok(!c.trade('lotus','buy',100).ok)
  assert.ok(!c.trade('jade','sell',1).ok)
  assert.ok(!c.drink('health').ok)
  assert.deepEqual(g,before)
  console.log('PASS · insufficient balance / materials / full health preserve state')
  assert.ok(q.accept().ok)
  assert.ok(!q.report().ok)
  assert.ok(q.collect('herb0','dew',110).ok)
  assert.ok(!q.collect('herb0','dew',110).ok)
  q.collect('herb1','dew',110);q.collect('herb2','dew',110)
  assert.equal(j.stage,2)
  q.slain('wolf')
  assert.equal(j.stage,3)
  const earned=structuredClone(g)
  assert.ok(c.brew('foundation').ok)
  assert.equal(g.stones,earned.stones-formulae.foundation.cost)
  assert.equal(c.pack.count('dew'),0);assert.equal(c.pack.count('fang'),0)
  assert.equal(c.pack.count('foundation'),1)
  assert.ok(c.breakthrough().ok)
  assert.equal(g.realm,1)
  assert.equal(g.xp,earned.xp-120);assert.equal(c.pack.count('foundation'),0)
  assert.equal(h.power.extraSwords,2)
  console.log('PASS · collected three dew, defeated wolf, brewed and spent foundation pill',g.stones,g.xp)
  assert.ok(q.inspect().ok)
  assert.equal(j.stage,4)
  q.slain('boss');assert.equal(j.stage,5)
  const once=structuredClone(g)
  q.slain('boss');assert.deepEqual(once,g)
  assert.equal(c.pack.count('mirror'),1)
  assert.ok(q.report().ok);assert.equal(j.stage,6)
  assert.ok(!q.report().ok)
  assert.ok(c.study(1).ok)
  assert.equal(c.pack.count('jadeWind'),0);assert.equal(g.manual,1)
  assert.ok(c.upgrade('array').ok)
  assert.ok(q.signUp(0).ok)
  q.train('wave',{x:91,z:115});assert.equal(j.practiced,0)
  q.train('cut3',{x:0,z:126});q.train('wave',{x:0,z:126})
  assert.ok(q.submit(0).ok);assert.ok(!q.submit(0).ok)
  assert.ok(q.signUp(1).ok);assert.ok(q.submit(1).ok)
  assert.ok(!q.submit(1).ok)
  console.log('PASS · ordered quest, side stories, learning and duplicate reward checks')
  h.hp=105;const ratio=h.hp/h.power.maxHp
  c.equip('amulet');c.equip('mirror');c.equip('mirror')
  assert.ok(Math.abs(h.hp/h.power.maxHp-ratio)<1e-7)
  assert.ok(c.drink('health').ok);assert.ok(!c.drink('health').ok)
  const amount=g.stones
  assert.ok(c.trade('dew','buy',2).ok);assert.ok(c.trade('dew','sell').ok)
  assert.equal(g.stones,amount-items.dew.price*2+items.dew.sell)
  assert.ok(c.attune(1).ok);assert.ok(!c.attune(1).ok)
  console.log('PASS · swap relics preserves health fraction, potion cooldown, trade, affinity')
  const stored=new Map()
  const store=new SaveStore(()=>({getItem:k=>stored.get(k)??null,setItem:(k,v)=>stored.set(k,v)}))
  const snap={version:1,when:Date.now(),playtime:55,hour:8.2,growth:g,journal:j,
    player:{x:10,y:32,z:53,hp:h.hp,qi:h.qi,yaw:0,pitch:.198,facing:1.2,flight:true},enemies:[],cooldown:{wave:2.6,array:3.5,potion:2.4}}
  assert.ok(store.write('one',snap).ok)
  const restored=store.read('one')
  assert.equal(restored.journal.stage,6)
  assert.equal(restored.journal.tally.boss,1)
  assert.equal(restored.growth.realm,1)
  assert.equal(restored.growth.manual,1)
  assert.equal(restored.player.flight,true)
  const early=structuredClone(snap)
  early.journal.opened=['echo']
  delete early.growth.bag.bell
  delete early.journal.lampTime
  const migrated=parseSave(JSON.stringify(early))
  assert.equal(migrated.growth.bag.bell,1)
  assert.equal(migrated.journal.lampTime,0)
  assert.equal(parseSave(store.serialize(migrated)).growth.bag.bell,1)
  assert.deepEqual(parseSave(store.serialize(snap)),restored)
  assert.equal(parseSave(JSON.stringify({...snap,player:{...snap.player,x:5000}})),null)
  assert.equal(parseSave(JSON.stringify({...snap,growth:{...snap.growth,realm:1.1}})),null)
  assert.equal(restored.cooldown.wave,2.6)
  const old=snap.when
  assert.ok(store.write('one',{...snap,when:old+10}).ok)
  const id=Array.from(stored.keys())[0]
  stored.set(id,'invalid json')
  assert.equal(store.read('one').when,old)
  assert.equal(parseSave('{}'),null);assert.equal(parseSave('null'),null)
  assert.ok(!store.write('one',{...snap,player:null}).ok)
  const unavailable=new SaveStore(()=>{throw new Error('blocked')})
  assert.equal(unavailable.latest(),null)
  assert.ok(!unavailable.write('auto',snap).ok)
  console.log('PASS · valid snapshot, corrupt primary fallback, malformed save and disabled storage')
  const j2=freshJournal(),q2=new QuestSystem(j2,c,()=>41)
  q2.slain('boss');q2.inspect();q2.slain('wolf')
  for(let i=0;i<3;i++)q2.collect('herb'+i,'dew',120)
  assert.equal(j2.stage,0);q2.accept();assert.equal(j2.stage,5)
  q2.report();assert.equal(j2.stage,6)
  console.log('PASS · exploration before accepting still completes the five stages')
  while(g.realm<4){
    const idx=g.realm,gate=realms[idx].gate,recipe=formulae[gate.pill]
    c.gain({xp:gate.xp,stones:recipe.cost+gate.stones,items:recipe.materials})
    assert.ok(c.brew(gate.pill).ok)
    const atk=h.power.attack
    assert.ok(c.breakthrough().ok)
    assert.ok(h.power.attack>atk)
    assert.equal(g.realm,idx+1)
  }
  assert.ok(!c.breakthrough().ok);assert.equal(h.power.extraSwords,8)
  console.log('PASS · all five realm transitions with test supplies, final cap')
  const field=new Physics(()=>6.11),body=new CharacterController(field)
  const idle={pitch:.17,sprint:false,ctrl:false,heldKey:()=>false}
  let trials=0
  for(const dt of [1/60,1/75,1/120]){
    for(const elevation of [.165,.168,.179,.19,.192,.206,.22,.33,.8,1,2,3.2,5,9.72,15,20,29,33,65,76,119,151,198,245]){
      for(const vy of [-32,-4,0,2.6,15]){
        body.place(0,0,6.11+elevation)
        body.velocity.y=vy
        body.flight.mode='descend'
        for(let n=0;n<12/dt&&body.flight.active;n++)body.flight.update(dt,idle,0,0,1)
        assert.ok(body.grounded&&!body.flight.active&&Math.abs(body.position.y-6.11)<.001,JSON.stringify({elevation,vy,dt}))
        trials++
      }
    }
  }
  console.log('PASS · landing around the clearance threshold',trials)
} finally {await vite.close()}
