import { Physics } from '../core/Physics'
import { lerp, TAU } from '../utils/math'

// Each flock follows a continuous closed path. Compute vertical clearance
// for both arms of the V before the first frame, including floating islands.
const steps=512
const mask=steps-1
export class CraneRoute {
  private height=new Float32Array(steps)
  private readonly stepLength:number
  constructor(private radius:number,base:number,physics:Physics) {
    this.stepLength=TAU*radius/steps
    const safe=new Float32Array(steps)
    for(let k=0;k<steps;k++){
      const a=k*TAU/steps,c=Math.cos(a),s=Math.sin(a)
      let peak=base
      for(let offset=-9;offset<=9;offset+=1.5){
        const r=radius+offset
        peak=Math.max(peak,physics.skyline(c*r-18,s*r-2)+12)
      }
      safe[k]=peak
    }
    // Propagate steep rises backwards and forwards across the seam. A
    // symmetric average rounds the crests, using part of the 12 m clearance.
    const maxRise=.39*this.stepLength
    for(let k=steps*2-1;k>=0;k--)safe[k&mask]=Math.max(safe[k&mask],safe[(k+1)&mask]-maxRise)
    for(let k=0;k<steps*2;k++)safe[k&mask]=Math.max(safe[k&mask],safe[(k-1)&mask]-maxRise)
    for(let k=0;k<steps;k++) {
      let sum=0
      for(let d=-12;d<=12;d++)sum+=(13-Math.abs(d))*safe[(k+d)&mask]
      this.height[k]=sum/169
    }
  }
  pose(bird:import('three').Group,t:number,flock:number,index:number) {
    const row=Math.ceil(index*.5),arm=index%2?-1:1
    const r=this.radius+arm*row*3.5
    const a=t*.105+flock*2.14-row*3.65/this.radius
    const step=a*steps/TAU,cell=Math.floor(step),h=this.height
    const altitude=lerp(h[cell&mask],h[(cell+1)&mask],step-cell)
    const phase=t*.4+index*.78+flock
    bird.position.set(Math.cos(a)*r-18,altitude+Math.sin(phase)*1.64,Math.sin(a)*r-2)
    const rise=(h[(cell+2)&mask]-h[(cell-1)&mask])/(3*this.stepLength)*this.radius/r
    const pitch=Math.atan(rise+.656*Math.cos(phase)/(.105*r))
    bird.rotation.set(pitch,Math.PI-a,-.115+Math.sin(.65*t+index)*.044,'YXZ')
  }
}
