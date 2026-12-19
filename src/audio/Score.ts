import { rng, TAU } from '../utils/math'

// Original 16-bar pentatonic miniature for plucked strings and bamboo flute.
// Synthesis is performed once. Repeats use one looping buffer source.
const bars=[
  [[0,62],[1,66],[1.5,69],[2.5,71],[3,69]],
  [[0,66],[1.5,64],[2,62]],
  [[0,57],[.75,62],[1.5,64],[2,66],[3.25,64],[3.5,62]],
  [[0,59],[1,57],[2.5,54]],
  [[0,62],[1.5,69],[2,71],[2.5,74],[3.5,76]],
  [[0,74],[1,71],[1.5,69],[2,66],[3,64]],
  [[0,66],[.75,69],[1,66],[2,64],[2.75,62],[3,59]],
  [[0,62],[2,57],[3.5,59]],
  [[0,62],[2,69],[3.5,66]],
  [[0,64],[1.5,59],[2,62]],
  [[0,54],[1.5,62],[2.5,66]],
  [[0,57],[2.5,64]],
  [[0,66],[.5,69],[1.5,71],[2.5,69],[3,66]],
  [[0,64],[1,62],[2.5,59],[3,57]],
  [[0,54],[1.5,57],[2,62],[2.75,64],[3,66]],
  [[0,62],[2,50]]
]
const bass=[38,42,40,35,38,45,40,38,47,40,42,45,47,40,45,38]
const flute=[
  [7.5,69,2.35],[10.2,71,1.72],[12.53,66,1.1],[14,64,1.72],
  [31.81,74,2.5],[34.61,76,.73],[35.5,74,.53],[36,71,2.83],[39.2,69,.72],
  [40.11,66,2.53],[42.81,64,1.06],[44,66,1.69],[46.1,69,1.24],
  [54.76,66,1.04],[56.05,64,1.82],[58.15,62,3.15]
]
const hz=(note:number)=>440*2**((note-69)/12)
export function compose() {
  const sr=22050,beat=60/69,len=Math.round(beat*64*sr)
  const l=new Float32Array(len),r=new Float32Array(len)
  const rand=rng(27182)
  function play(at:number,note:number,amount:number,pan:number,duration:number,bowed=false) {
    const start=Math.floor(at*sr),freq=hz(note),k=TAU*freq/sr
    const end=Math.floor(sr*duration)
    const mixL=amount*Math.sqrt(1-pan),mixR=amount*Math.sqrt(pan)
    let phase=0,breath=0
    for(let j=0;j<end;j++){
      const i=(start+j)%len,t=j/sr
      let amp
      if(bowed){
        breath=breath*.81+(rand()-.5)*.19
        const rise=1-Math.exp(-t*8)
        const vib=Math.sin(t*TAU*4.94)*rise*.0042
        phase+=k*(1+vib-.016*Math.exp(-t*12))
        const env=rise*Math.min(1,(duration-t)*3.9)
        amp=env*(Math.sin(phase)+.18*Math.sin(phase*2+.14)+.069*Math.sin(phase*3+.11)+.051*breath)
      } else {
        phase+=k*(1+.0021*Math.exp(-t*41)-.0019*Math.sin(13*t)*Math.min(1,t*4))
        const decay=Math.exp(-t*1.78)*Math.min(1,j/62,(end-j)/500)
        amp=decay*(Math.sin(phase)+.326*Math.sin(phase*2.001)*Math.exp(-t*.67)+.2*Math.sin(phase*3.013)*Math.exp(-t*1.51)
          +.14*Math.sin(phase*5.026)*Math.exp(-t*3.26)+.028*(rand()-.5)*Math.exp(-t*30))
      }
      l[i]+=amp*mixL
      r[i]+=amp*mixR
    }
  }
  for(let j=0;j<bars.length;j++){
    play(beat*j*4,bass[j],.147,.42,3.9)
    play(beat*(j*4+1.54),bass[j]+12,.073,.66,2.95)
    for(const [t,n] of bars[j]){
      play((j*4+t)*beat+.013*rand(),n,.124+.044*rand(),.31+.11*rand(),3.24)
      if(rand()<.34) play((j*4+t+.125)*beat,n+12,.027,.76,2.35)
    }
  }
  for(const [time,note,duration] of flute)play(time*beat,note,.071,.74,duration*beat,true)
  return {l,r,sr}
}
