import { compose } from './Score'
const score=compose()
globalThis.postMessage(score,{transfer:[score.l.buffer,score.r.buffer]})
