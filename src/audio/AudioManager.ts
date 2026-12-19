import type { Cue } from '../combat/CombatSystem'
import type { CharacterController, MotionEvent } from '../characters/CharacterController'
import type { Settings } from '../core/Settings'
import { streamZ, WATER_Y } from '../data/places'
import { smooth } from '../utils/math'
import { level, looping, noiseBuffer, roomImpulse, VoicePool } from './Synthesis'
import { ScoreSource } from './ScoreSource'

type InterfaceCue='accept'|'close'|'alert'|'ascend'|'collect'|'reward'|'brew'
interface Bus {
  ctx:AudioContext
  master:GainNode
  ambient:GainNode
  music:GainNode
  sfx:GainNode
  wind:GainNode
  rush:GainNode
  leaves:GainNode
  windFilter:BiquadFilterNode
  combat:VoicePool
  birds:VoicePool
  sources:AudioBufferSourceNode[]
  meter:AnalyserNode
}
const param=(node:AudioParam,value:number,time:number,fade=.15)=>node.setTargetAtTime(value,time,fade)
export class AudioManager {
  private bus?:Bus
  private timer=0
  private sinceBird=0
  private sinceWood=0
  private beat=0
  private dropIndex=0
  private scope=new AbortController()
  private unready=false
  private hidden=false
  unavailable=()=>{}
  constructor(private settings:Settings,private score:ScoreSource) {
    const sync=()=>{
      this.hidden=document.hidden||typeof document.hasFocus==='function'&&!document.hasFocus()
      const ctx=this.bus?.ctx
      if(!ctx)return
      if(this.hidden)void ctx.suspend().catch(()=>{})
      else if(!this.settings.mute)void ctx.resume().catch(()=>{})
    }
    const opts={signal:this.scope.signal}
    document.addEventListener('visibilitychange',sync,opts)
    window.addEventListener('blur',sync,opts)
    window.addEventListener('focus',sync,opts)
  }
  stats() {
    const b=this.bus
    if(!b)return {state:'idle',voices:0,events:0,peak:0}
    const data=new Float32Array(b.meter.fftSize)
    b.meter.getFloatTimeDomainData(data)
    let peak=0
    for(const n of data)peak=Math.max(peak,Math.abs(n))
    return {state:b.ctx.state,voices:b.combat.size+b.birds.size,events:b.combat.totalPlayed+b.birds.totalPlayed,peak,
      loops:b.sources.length,wind:b.wind.gain.value,stream:b.rush.gain.value,bamboo:b.leaves.gain.value,master:b.master.gain.value}
  }
  start() {
    if(this.unready||this.settings.mute)return
    if(this.bus) {
      if(this.bus.ctx.state==='suspended')void this.bus.ctx.resume().catch(()=>{})
      return
    }
    try {
      if(import.meta.env.DEV)performance.mark('qx:play')
      const ctx=new AudioContext({latencyHint:'interactive'})
      const meter=ctx.createAnalyser()
      meter.fftSize=1024;meter.connect(ctx.destination)
      const limiter=ctx.createDynamicsCompressor()
      limiter.threshold.value=-14;limiter.ratio.value=6;limiter.attack.value=.004;limiter.release.value=.24
      limiter.connect(meter)
      const master=level(ctx,limiter,0)
      const ambient=level(ctx,master),music=level(ctx,master),sfx=level(ctx,master)
      const convolver=ctx.createConvolver()
      convolver.buffer=roomImpulse(ctx)
      convolver.connect(level(ctx,master,.21))
      sfx.connect(convolver);music.connect(convolver)
      const pink=noiseBuffer(ctx,6.34,552,true),white=noiseBuffer(ctx,5.57,91)
      const wind=level(ctx,ambient,0),rush=level(ctx,ambient,0),leaves=level(ctx,ambient,0)
      const windFilter=ctx.createBiquadFilter()
      windFilter.type='lowpass';windFilter.frequency.value=530;windFilter.Q.value=.42;windFilter.connect(wind)
      const creek=ctx.createBiquadFilter()
      creek.type='bandpass';creek.frequency.value=1840;creek.Q.value=.52;creek.connect(rush)
      const boughs=ctx.createBiquadFilter()
      boughs.type='bandpass';boughs.frequency.value=4300;boughs.Q.value=1.26;boughs.connect(leaves)
      const air=looping(ctx,pink,windFilter),water=looping(ctx,white,creek),bamboo=looping(ctx,white,boughs)
      water.playbackRate.value=.79;bamboo.playbackRate.value=1.12
      const combat=new VoicePool(ctx,sfx,white,24,7),birds=new VoicePool(ctx,ambient,white,6,2)
      if(import.meta.env.DEV)performance.mark('qx:sound')
      this.bus={ctx,master,ambient,music,sfx,wind,rush,leaves,windFilter,combat,birds,sources:[air,water,bamboo],meter}
      this.score.play(ctx,buffer=>{
        if(this.bus?.ctx===ctx)this.bus.sources.push(looping(ctx,buffer,music))
      })
      this.settingsChanged(this.settings)
      if(ctx.state==='suspended')void ctx.resume().catch(()=>{})
    } catch {
      this.unready=true
      this.unavailable()
    }
  }
  settingsChanged(s:Settings){
    this.settings=s
    const bus=this.bus
    if(!bus) {if(!s.mute)this.start();return}
    const t=bus.ctx.currentTime
    param(bus.master.gain,s.mute?0:s.volume,t,.041)
    param(bus.sfx.gain,s.sound,t,.056)
    param(bus.music.gain,s.music,t,.12)
    param(bus.ambient.gain,s.ambience,t,.112)
    if(!s.mute&&bus.ctx.state==='suspended'&&!this.hidden)void bus.ctx.resume().catch(()=>{})
  }
  update(dt:number,body:CharacterController,daylight:number,fight:boolean,playing:boolean) {
    const b=this.bus
    if(!b||this.settings.mute||this.hidden||b.ctx.state!=='running')return
    this.timer+=dt
    if(this.timer<.116)return
    const sec=this.timer
    this.timer=0
    const p=body.position,t=b.ctx.currentTime
    const speed=body.flight.active?body.flight.thrust:body.speed*.012
    const surge=.89+.16*Math.sin(t*.79)+.09*Math.sin(t*1.83)
    const wind=(.064+speed*.17+smooth(31,137,p.y)*.058)*surge
    const valley=smooth(106,28,Math.hypot(p.x+126,p.z-9))*(1-smooth(17,56,p.y))
    const lake=1-smooth(1,1.31,Math.hypot((p.x-3)/94,(p.z+34)/62))
    const river=smooth(-232,-205,p.x)*smooth(-54,-84,p.x)*(1-smooth(3.6,22,Math.abs(p.z-streamZ(p.x))))
    const spray=1-smooth(2,49,Math.hypot(p.x+199,p.z+5))
    const stream=(Math.max(lake*.123,river*.216)+spray*.26)*(1-smooth(1,28,p.y-WATER_Y))
    const quiet=playing?1:.41
    param(b.wind.gain,wind*quiet,t,.32)
    param(b.windFilter.frequency,276+surge*224+speed*1280,t,.41)
    param(b.leaves.gain,valley*.136*surge*quiet,t,.45)
    param(b.rush.gain,stream*quiet,t,.31)
    param(b.music.gain,this.settings.music*(fight?.36:1),t,.73)
    this.sinceBird-=sec;this.sinceWood-=sec
    if(this.sinceBird<=0&&playing&&daylight>.36&&!fight&&p.y<111){
      const hz=1690+Math.random()*1420,pan=Math.random()*1.69-.844
      b.birds.note(hz,hz*1.387,.193,.045,0,.06,pan)
      b.birds.note(hz*1.212,hz*.89,.218,.034,.216,.064,pan)
      if(Math.random()<.6)b.birds.note(hz*.88,hz*1.339,.138,.027,.49,.038,pan)
      this.sinceBird=4.39+Math.random()*10.63
    }
    if(this.sinceWood<=0&&valley>.23&&playing){
      const pan=Math.random()*1.4-.7
      b.birds.note(415,299,.282,.11*valley,0,.003,pan)
      b.birds.note(826,769,.161,.068*valley,.018,.003,pan)
      b.birds.rush(2376,876,.067,.128*valley,1.4)
      this.sinceWood=1.91+Math.random()*4.77
    }
    if(fight&&playing){
      this.beat-=sec
      if(this.beat<=0) {
        b.combat.note(117,49,.46,.174)
        b.combat.note(92,48,.29,.082,.281)
        this.beat=1.793
      }
    }
  }
  step(running:boolean,wet:boolean) {
    const p=this.bus?.combat
    if(!p||this.settings.mute)return
    p.rush(wet?3700:1192,wet?889:192,wet?.179:.118,running?.163:.109,1.26,.008)
    p.note(running?114:139,53,.117,running?.082:.051)
  }
  motion(event:MotionEvent) {
    const p=this.bus?.combat
    if(!p||this.settings.mute)return
    if(event==='jump'||event==='dodge'||event==='airStep'){
      p.rush(232,3274,event==='jump'?.24:.311,.316,.79,.064)
      if(event==='airStep')p.note(884,1174,.472,.091)
      return
    }
    if(event==='land'||event==='ripple'){
      p.rush(983,149,.211,.275,.99)
      p.note(141,48,.233,.144);return
    }
    if(event==='takeoff'){
      p.note(292,878,.667,.115,0,.173)
      p.note(884,1172,.974,.067,.22,.212)
      p.rush(433,2222,.77,.218,.94,.163)
    }
    if(event==='descent')p.note(528,236,.494,.068)
  }
  ui(cue:InterfaceCue) {
    const p=this.bus?.combat
    if(!p||this.settings.mute)return
    if(cue==='accept'||cue==='close'){
      p.note(cue==='accept'?891:669,657,.146,.051)
      p.rush(2021,1260,.085,.056);return
    }
    const chime=cue==='ascend'?[293.66,440,587.32,659.25,880,1174.66,1318.51,1760]:cue==='brew'?[440,587,880]:cue==='reward'?[587,880,1174]:[988,1318]
    chime.forEach((hz,i)=>p.note(hz,hz*.997,cue==='ascend'?1.69:.529,cue==='ascend'?.094:.061,(cue==='ascend'?.147:.083)*i,.007,(i%2?.21:-.21)))
  }
  cue(event:Cue,distance=0) {
    const p=this.bus?.combat
    if(!p||this.settings.mute)return
    const v=1-smooth(6,32,distance)
    switch(event){
      case 'cut1':case 'cut2':case 'cut3':case 'heavy':case 'wave':{
        const force=event==='heavy'||event==='cut3',high=event==='wave'||event==='cut2'
        p.rush(high?4582:2583,force?130:441,force?.42:.28,force?.554:.397,.94,.112)
        p.note(high?241:169,force?67:129,.258,.079,.012,.069)
        p.note(high?1480:1174,high?1476:1169,.388,.039,.128,.004)
        if(force)p.note(184,62,.387,.177,.139)
        if(event==='wave'){
          p.note(880,878,.972,.074,.124)
          p.note(1321,1317,.583,.04,.207)
          p.rush(1240,362,.51,.192,.53,.114)
        }
        break
      }
      case 'charge':p.note(161,442,1.25,.129,0,.51);p.rush(227,1950,.913,.18,.92,.39);break
      case 'array':
        this.dropIndex=0
        for(let j=0;j<6;j++){
          const hz=[294,370,440,587,740,880][j]
          p.note(hz*.981,hz,1.42,.115,j*.093,.046,(j%2?1:-1)*.261)
        }
        p.rush(322,2832,1.432,.29,1.1,.49);break
      case 'swordDrop':{
        const i=this.dropIndex++,pitch=[1174,880,740,987,659,880,587,740,587,494,440,294][i%12]
        p.rush(1925+Math.random()*1750,228+Math.random()*275,.097+Math.random()*.071,.108+Math.random()*.09)
        p.note(pitch,pitch*.991,.31,.049+Math.random()*.027,.016,.005,Math.sin(i*1.63)*.61)
        if(i%3===0)p.note(123,68,.257,.152)
        break
      }
      case 'burst':case 'thud':case 'enemy':
        p.rush(1118,144,.55,.601*v,.55);p.note(132,37,.722,.39*v,0,.009)
        p.note(259,58,.316,.167*v,.018,.003,0,'triangle');break
      case 'hit':case 'critical':case 'block':
        p.rush(3687,379,.168,.368)
        p.note(241,86,.202,.226)
        p.note(event==='critical'?1980:1318,1173,.391,.079,0,.004)
        if(event==='critical')p.note(2196,1866,.491,.082,.039)
        break
      case 'roar':case 'rumble':case 'alert':{
        const roar=event==='roar'
        p.rush(roar?224:691,145,roar?1.442:.578,.446*v,1.29,.117)
        p.note(roar?146:248,roar?49:117,roar?1.182:.411,.189*v,.03,.098,0,'triangle')
        break
      }
      case 'bolt':p.note(866,313,.641,.091);p.rush(846,1948,.52,.104);break
      case 'dodge':p.note(837,1216,.31,.059);break
      case 'kill':p.note(349,97,.49,.12);break
      case 'defeat':p.note(220,98,1.72,.172);p.note(185,61,1.9,.156,.13);break
    }
  }
  dispose() {
    this.score.dispose()
    this.scope.abort()
    const b=this.bus
    if(b){
      b.combat.dispose();b.birds.dispose()
      for(const s of b.sources){s.stop();s.disconnect()}
      void b.ctx.close()
      this.bus=undefined
    }
  }
}
