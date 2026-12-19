import * as T from 'three'
import { Geo, mix, paint } from '../utils/Geometry'
import { rng, smooth, TAU } from '../utils/math'
import { noise } from './Noise'
import { Air } from './Surface'

/** Layered karst silhouettes beyond the traversable boundary. */
export class Mountains {
  readonly group=new T.Group()
  constructor(air:Air) {
    const rand=rng(265)
    const material=paint({flatShading:true,side:T.DoubleSide})
    material.onBeforeCompile=s=>{
      s.uniforms.skyColor=air.sky
      s.vertexShader='varying vec3 vP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vP=position;')
      s.fragmentShader='varying vec3 vP; uniform vec3 skyColor;\n'+s.fragmentShader.replace('#include <fog_fragment>',`
        float vHeight=smoothstep(44.,275.,vP.y);
        float strength=clamp(.91-.29*vHeight+.11*(length(cameraPosition-vP)-670.)/430.,.37,.996);
        gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(fogColor,skyColor,vHeight*.25),strength);
      `)
    }
    for(let sector=0;sector<10;sector++) {
      const g=new Geo()
      for(let a=0;a<13;a++) {
        const angle=(sector+(a+rand())/13)*TAU/10
        const distance=542+rand()*266
        const h=67+rand()**1.65*152+23*Math.sin(angle*7)
        const r=51+rand()*72
        const lean=rand()*.62-.31
        // The playable area is square. Radial distance alone lets the
        // decorative ridges cross the corners of the physical height field.
        const axis=Math.max(Math.abs(Math.sin(angle)),Math.abs(Math.cos(angle)))
        const d=Math.max(distance,(414+r*1.37)/axis)
        const x=Math.sin(angle)*d,z=Math.cos(angle)*d
        const ridge=rand()*.43+.44
        const seed=rand()*51
        g.grid(16,12,(u,t)=>{
          const a=u*TAU,f=Math.sin(a),c=Math.cos(a)
          const j=noise(seed+f*3+c,seed+c*2.8+t*1.2)
          const width=(.94-.67*t-.27*t**6)*(.72+j*.73)*r
          const y=(h+35)*t-35+Math.sin(t*3.14)*j*22+8*f*Math.min(1,width/12)
          return [x+width*f+t*lean*r,y,z+width*c*ridge]
        },(u,t)=>mix(mix(0x436b76,0x2e545e,rand()*.65),0xf4ecda,smooth(272,365,h*t+Math.sin(u*41)*17)))
      }
      this.group.add(g.mesh(material,false,false))
    }
    this.group.name='苍山千叠'
  }
}
