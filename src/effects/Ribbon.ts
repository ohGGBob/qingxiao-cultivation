import * as T from 'three'

/** A fixed-capacity time history of paired attachment points in world space. */
export class Ribbon {
  private positions:Float32Array
  private ages:Float32Array
  private times:Float32Array
  private count=0
  private now=0
  readonly mesh:T.Mesh<T.BufferGeometry,T.ShaderMaterial>
  constructor(color:number,private length=26,private life=.28,strength=1.36,tip=0xf1fff5) {
    const geo=new T.BufferGeometry()
    this.positions=new Float32Array(length*6)
    this.ages=new Float32Array(length*2)
    this.times=new Float32Array(length)
    const uv=[],idx=[]
    for(let i=0;i<length;i++){
      uv.push(0,0,1,0)
      if(i>0)idx.push(i*2-2,i*2-1,i*2,i*2,i*2-1,i*2+1)
    }
    geo.setAttribute('position',new T.BufferAttribute(this.positions,3).setUsage(T.DynamicDrawUsage))
    geo.setAttribute('age',new T.BufferAttribute(this.ages,1).setUsage(T.DynamicDrawUsage))
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geo.setIndex(idx)
    const mat=new T.ShaderMaterial({
      uniforms:{colorA:{value:new T.Color(color).multiplyScalar(strength)},colorB:{value:new T.Color(tip).multiplyScalar(strength)}},
      transparent:true,side:T.DoubleSide,blending:T.AdditiveBlending,depthWrite:false,forceSinglePass:true,
      vertexShader:`
        attribute float age;
        varying vec2 v;
        void main(){v=vec2(uv.x,age);gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}
      `,
      fragmentShader:`
        uniform vec3 colorA,colorB;
        varying vec2 v;
        void main(){
          float edge=smoothstep(.77,.996,v.x);
          float energy=pow(max(0.,1.-v.y),1.64);
          float a=energy*pow(v.x,.84)*(.36+edge*.57);
          gl_FragColor=vec4(mix(colorA,colorB,edge*.53),a);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    })
    this.mesh=new T.Mesh(geo,mat)
    this.mesh.frustumCulled=false
    this.mesh.visible=false
    this.mesh.renderOrder=9
  }
  setColor(hex:number,power=1.65) { this.mesh.material.uniforms.colorA.value.setHex(hex).multiplyScalar(power) }
  clear(){this.count=0;this.mesh.visible=false}
  update(dt:number,active:boolean,start:T.Vector3,end:T.Vector3){
    this.now+=dt
    if (active && dt>0) {
      if(this.count>0 && (Math.abs(start.x-this.positions[0])+Math.abs(start.y-this.positions[1])+Math.abs(start.z-this.positions[2])>10))this.clear()
      this.positions.copyWithin(6,0,Math.min(this.count,this.length-1)*6)
      this.times.copyWithin(1,0,Math.min(this.count,this.length-1))
      start.toArray(this.positions,0);end.toArray(this.positions,3)
      this.times[0]=this.now
      this.count=Math.min(this.count+1,this.length)
    }
    while(this.count>0 && this.now-this.times[this.count-1]>=this.life)this.count--
    this.mesh.visible=this.count>=2
    if(!this.mesh.visible)return
    const g=this.mesh.geometry
    for(let i=0;i<this.count;i++) this.ages[i*2]=this.ages[i*2+1]=(this.now-this.times[i])/this.life
    g.setDrawRange(0,(this.count-1)*6)
    g.getAttribute('position').needsUpdate=true;g.getAttribute('age').needsUpdate=true
  }
}
