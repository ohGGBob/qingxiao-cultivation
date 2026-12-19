import * as T from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'
import { EdgeFilter } from './EdgeFilter'
import { Lens } from './Lens'

export type Quality = 'low'|'medium'|'high'
export class Renderer {
  readonly gl: T.WebGLRenderer
  readonly scene = new T.Scene()
  readonly camera = new T.PerspectiveCamera(56,1,.065,1950)
  readonly sun = new T.DirectionalLight(0xffedcc,2.2)
  readonly ambient = new T.HemisphereLight(0xc2e9ff,0xffdaba,1.58)
  readonly fog = new T.FogExp2(0xb3dce0,.00295)
  readonly sunDir = new T.Vector3(-.49,.76,-.42).normalize()
  private readonly composer: EffectComposer
  private readonly bloom = new UnrealBloomPass(new T.Vector2(320,180),.25,.42,1.05)
  private readonly fxaa = new ShaderPass(EdgeFilter)
  private readonly lens = new ShaderPass(Lens)
  focalDistance=0
  private readonly hdr: boolean
  private readonly scope = new AbortController()
  quality: Quality = 'high'
  scale = 1
  autoScale = true
  private rate = 0
  private frames = 0
  private cooldown = 2
  constructor(canvas:HTMLCanvasElement) {
    this.gl = new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance'})
    const gl = this.gl
    gl.info.autoReset = false
    gl.toneMapping = T.ACESFilmicToneMapping
    gl.toneMappingExposure = 1.04
    gl.outputColorSpace = T.SRGBColorSpace
    gl.shadowMap.enabled = true
    gl.shadowMap.type = T.PCFSoftShadowMap
    this.hdr = gl.extensions.has('EXT_color_buffer_float')
    this.scene.fog = this.fog
    this.scene.background = this.fog.color
    this.scene.add(this.ambient,this.sun,this.sun.target)
    this.sun.castShadow = true
    const sh = this.sun.shadow
    Object.assign(sh.camera,{left:-35,right:35,bottom:-35,top:35,near:2,far:210})
    sh.camera.updateProjectionMatrix()
    sh.normalBias = .024
    sh.bias = -.00028
    sh.mapSize.setScalar(2048)
    this.composer = new EffectComposer(gl)
    for(const target of [this.composer.renderTarget1,this.composer.renderTarget2]){
      target.depthTexture=new T.DepthTexture(target.width,target.height,T.UnsignedIntType)
    }
    this.composer.addPass(new RenderPass(this.scene,this.camera))
    this.composer.addPass(this.lens)
    this.composer.addPass(this.bloom)
    this.composer.addPass(new OutputPass())
    this.composer.addPass(this.fxaa)
    this.gl.setPixelRatio(1)
    this.resize()
    window.addEventListener('resize',this.resize,{signal:this.scope.signal})
  }
  setQuality(q:Quality) {
    this.quality = q
    this.scale = 1
    this.cooldown=2
    const size = q === 'high' ? 2048 : 1024
    const sh = this.sun.shadow
    if (sh.mapSize.width !== size) {
      sh.mapSize.setScalar(size)
      sh.map?.dispose()
      sh.map = null
    }
    this.resize()
  }
  resize = () => {
    const w = Math.max(1, innerWidth), h = Math.max(1, innerHeight)
    this.camera.aspect = w/h
    this.camera.updateProjectionMatrix()
    const high = this.quality==='high'
    const maxPixels = high ? 2900000 : this.quality==='medium' ? 1800000 : 1036800
    const ratio = Math.min(devicePixelRatio,high?1.45:1, Math.sqrt(maxPixels/(w*h)))*this.scale
    const width = Math.max(2, Math.round(w*ratio)), height = Math.max(2, Math.round(h*ratio))
    this.gl.setSize(width,height,false)
    if (this.hdr) {
      this.composer.setSize(width,height)
      this.bloom.setSize(Math.round(width*.55),Math.round(height*.55))
      this.fxaa.uniforms.resolution.value.set(1/width,1/height)
      this.lens.uniforms.pixel.value.set(1/width,1/height)
      this.lens.uniforms.aperture.value=Math.max(2.1,height/176)
    }
  }
  private adapt(dt:number) {
    if (!this.autoScale || dt<=0 || dt>.16) return
    if ((this.cooldown-=dt)>0) return
    this.rate+=dt
    this.frames++
    if (this.rate<2) return
    const fps=this.frames/this.rate
    const next = fps<41 ? Math.max(.7,this.scale-.1) : fps>57 ? Math.min(1,this.scale+.05) : this.scale
    if (Math.abs(next-this.scale)>.01) { this.scale=next; this.resize(); this.cooldown=3 }
    this.rate=this.frames=0
  }
  async warmup() {
    // Match the first HDR frame's color and shadow variants, including the
    // skinned actors and the spell materials that are initially invisible.
    const gl=this.gl
    if(this.hdr)gl.setRenderTarget(this.composer.readBuffer)
    try { await gl.compileAsync(this.scene,this.camera) }
    finally {gl.setRenderTarget(null)}
  }
  preflight(...points:T.Vector3[]) {
    const target=new T.WebGLRenderTarget(128,75,{type:this.hdr?T.HalfFloatType:T.UnsignedByteType})
    const cam=this.camera.clone()
    cam.aspect=128/75;cam.updateProjectionMatrix()
    const gl=this.gl
    try{
      gl.setRenderTarget(target)
      for(const p of points) {
        cam.position.set(p.x,p.y+3,p.z+8)
        cam.lookAt(p.x,p.y+1.4,p.z)
        this.sun.target.position.copy(p)
        this.sun.position.copy(p).addScaledVector(this.sunDir,100)
        gl.render(this.scene,cam)
      }
    }finally{gl.setRenderTarget(null);target.dispose()}
  }
  draw(dt:number,focus:T.Vector3) {
    const snap = 70/this.sun.shadow.mapSize.width
    this.sun.target.position.set(Math.round(focus.x/snap)*snap, Math.round(focus.y/snap)*snap, Math.round(focus.z/snap)*snap)
    this.sun.position.copy(this.sun.target.position).addScaledVector(this.sunDir,100)
    this.gl.info.reset()
    if (this.hdr) {
      // Preserve the same scene shader variants when switching presets.
      // Low drops mirror, lens and bloom but keeps a single output transform.
      this.bloom.enabled=this.quality!=='low'
      this.lens.enabled=this.focalDistance>0&&this.quality!=='low'
      if (this.lens.enabled) {
        this.lens.uniforms.tDepth.value=this.composer.readBuffer.depthTexture
        this.lens.uniforms.focus.value=this.focalDistance
      }
      this.composer.render(dt)
    }
    else this.gl.render(this.scene,this.camera)
    this.adapt(dt)
  }
  dispose() {
    this.scope.abort()
    this.sun.shadow.dispose()
    for (const pass of this.composer.passes) pass.dispose()
    this.composer.dispose()
    const resources = new Set<T.BufferGeometry|T.Material|T.Texture>()
    this.scene.traverse(obj=>{
      if (obj instanceof T.InstancedMesh) obj.dispose()
      if (obj instanceof T.SkinnedMesh) obj.skeleton?.dispose()
      if (obj instanceof T.Mesh || obj instanceof T.Points || obj instanceof T.Line || obj instanceof T.Sprite) {
        resources.add(obj.geometry)
        for (const mat of Array.isArray(obj.material)?obj.material:[obj.material]) {
          if (mat.map) resources.add(mat.map)
          resources.add(mat)
        }
      }
    })
    resources.forEach(res=>res.dispose())
    this.gl.dispose()
  }
}
