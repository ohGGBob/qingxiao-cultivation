import { clamp, rng } from '../utils/math'

export function noiseBuffer(ctx:AudioContext,seconds:number,seed:number,pink=false) {
  const random=rng(seed),sr=ctx.sampleRate
  const b=ctx.createBuffer(2,Math.ceil(seconds*sr),sr)
  for(let j=0;j<2;j++){
    const data=b.getChannelData(j)
    let last=0
    for(let i=0;i<data.length;i++){
      const n=random()*2-1
      last=last*.936+n*.064
      const edge=Math.min(1,i/768,(data.length-i)/768)
      data[i]=(pink?last*3.76:n)*edge
    }
  }
  return b
}
export function roomImpulse(ctx:AudioContext) {
  const b=noiseBuffer(ctx,1.57,4744)
  for(let j=0;j<2;j++){
    const data=b.getChannelData(j)
    for(let i=0;i<data.length;i++)data[i]*=(1-i/data.length)**3.72
  }
  return b
}
export function level(ctx:AudioContext,to:AudioNode,amount=1) {
  const g=ctx.createGain()
  g.gain.value=amount
  g.connect(to)
  return g
}
export function looping(ctx:AudioContext,buffer:AudioBuffer,to:AudioNode) {
  const node=ctx.createBufferSource()
  node.buffer=buffer
  node.loop=true
  node.connect(to)
  node.start()
  return node
}

/** Reusable mono voices. Parameter envelopes are scheduled on the audio clock. */
export class VoicePool {
  private voices:{node:OscillatorNode,gain:GainNode,pan:StereoPannerNode,free:number}[]=[]
  private noises:{node:AudioBufferSourceNode,filter:BiquadFilterNode,gain:GainNode,free:number}[]=[]
  private count=0
  constructor(private ctx:AudioContext,destination:AudioNode,noise:AudioBuffer,tones=18,bursts=5) {
    for(let i=0;i<tones;i++) {
      const node=ctx.createOscillator(),gain=ctx.createGain(),pan=ctx.createStereoPanner()
      node.type='sine';gain.gain.value=0
      node.connect(gain).connect(pan).connect(destination)
      node.start()
      this.voices.push({node,gain,pan,free:0})
    }
    for(let i=0;i<bursts;i++){
      const gain=level(ctx,destination,0),filter=ctx.createBiquadFilter()
      filter.type='bandpass';filter.connect(gain)
      const node=looping(ctx,noise,filter)
      this.noises.push({node,filter,gain,free:0})
    }
  }
  get size(){return this.voices.length+this.noises.length}
  get totalPlayed(){return this.count}
  private envelope(gain:GainNode,start:number,volume:number,duration:number,attack:number) {
    const p=gain.gain
    p.cancelScheduledValues(start)
    p.setValueAtTime(.00001,start)
    p.linearRampToValueAtTime(volume,start+Math.min(attack,duration*.39))
    p.exponentialRampToValueAtTime(.0001,start+duration)
    p.setValueAtTime(0,start+duration+.005)
  }
  note(hz:number,end:number,duration:number,volume:number,delay=0,attack=.008,pan=0,shape:OscillatorType='sine') {
    const start=this.ctx.currentTime+.004+delay
    let voice=this.voices[0]
    for(const v of this.voices)if(v.free<voice.free)voice=v
    if(voice.free>start+.09)return
    const {node,gain}=voice
    const when=Math.max(voice.free,start)
    node.type=shape;voice.pan.pan.setValueAtTime(clamp(pan,-1,1),when)
    node.frequency.cancelScheduledValues(when)
    node.frequency.setValueAtTime(hz,when)
    node.frequency.exponentialRampToValueAtTime(end,when+duration*.86)
    this.envelope(gain,when,volume,duration,attack)
    voice.free=when+duration+.011
    this.count++
  }
  rush(hz:number,end:number,duration:number,volume:number,q=.74,attack=.017) {
    const now=this.ctx.currentTime+.003
    let v=this.noises[0]
    for(const p of this.noises)if(p.free<v.free)v=p
    const start=Math.max(now,v.free)
    if(start>now+.064)return
    const freq=v.filter.frequency
    v.filter.Q.setValueAtTime(q,start)
    freq.cancelScheduledValues(start)
    freq.setValueAtTime(hz,start)
    freq.exponentialRampToValueAtTime(end,start+duration)
    this.envelope(v.gain,start,volume,duration,attack)
    v.free=start+duration+.01;this.count++
  }
  dispose() {
    for(const v of this.voices){v.node.stop();v.node.disconnect();v.gain.disconnect();v.pan.disconnect()}
    for(const n of this.noises){n.node.stop();n.node.disconnect();n.filter.disconnect();n.gain.disconnect()}
  }
}
