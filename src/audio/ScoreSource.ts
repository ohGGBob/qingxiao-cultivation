import ScoreWorker from './ScoreWorker?worker&inline'
import { compose } from './Score'

type Track=ReturnType<typeof compose>
export class ScoreSource {
  private worker?:Worker
  private buffer?:Track
  private send?:(track:Track)=>void
  private closed=false
  constructor() {
    try {
      const worker=this.worker=new ScoreWorker()
      worker.onmessage=(e:MessageEvent<Track>)=>{
        this.ready(e.data)
        worker.terminate();this.worker=undefined
      }
      worker.onerror=e=>{
        e.preventDefault()
        worker.terminate();this.worker=undefined
        this.local()
      }
    } catch {this.local()}
  }
  private local() {
    // Offline pages whose browser disables blob workers still have a score.
    setTimeout(()=>{if(!this.closed)this.ready(compose())},20)
  }
  private ready(track:Track) {
    if(this.closed)return
    if(this.send){this.send(track);this.send=undefined}
    else this.buffer=track
  }
  play(ctx:AudioContext,start:(buf:AudioBuffer)=>void) {
    const prepare=({l,r,sr}:Track)=>{
      const buf=ctx.createBuffer(2,l.length,sr)
      buf.getChannelData(0).set(l);buf.getChannelData(1).set(r)
      start(buf)
    }
    if(this.buffer){prepare(this.buffer);this.buffer=undefined}
    else this.send=prepare
  }
  dispose() {this.closed=true;this.worker?.terminate();this.send=undefined;this.buffer=undefined}
}
