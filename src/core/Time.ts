/** Fixed steps keep the contacts and attack windows independent of render rate. */
export class Time {
  readonly step = 1/60
  private last = 0
  private debt = 0
  private samples = 0
  private sum = 0
  elapsed = 0
  fps = 0
  tick(now: number, update: (dt:number)=>void) {
    const delta = this.last ? (now-this.last)*.001 : this.step
    this.last = now
    this.sum += delta
    this.samples++
    if (this.sum > .6) {
      this.fps = Math.round(this.samples/this.sum)
      this.samples = this.sum = 0
    }
    const dt = Math.min(.15, Math.max(0, delta))
    this.debt += dt
    while (this.debt>=this.step) {
      update(this.step)
      this.debt -= this.step
      this.elapsed += this.step
    }
    return dt
  }
  reset() { this.last = this.debt = this.samples = this.sum = 0 }
}
