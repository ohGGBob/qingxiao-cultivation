import * as T from 'three'

/** Cinematic focus used for conversations and the title. Reject near-side taps to
 *  keep foreground silhouettes from bleeding into the landscape. */
export const Lens={
  name:'PortraitLens',
  uniforms:{
    tDiffuse:{value:null},tDepth:{value:null},pixel:{value:new T.Vector2()},
    bounds:{value:new T.Vector2(.065,1950)},focus:{value:2.19},aperture:{value:3.8}
  },
  vertexShader:`varying vec2 uv0;
    void main(){uv0=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:/* glsl */`
    varying vec2 uv0;
    uniform sampler2D tDiffuse,tDepth;
    uniform vec2 pixel,bounds;
    uniform float focus,aperture;
    float depthAt(vec2 uv){
      float d=textureLod(tDepth,uv,0.).r;
      return bounds.x*bounds.y/(bounds.y+d*(bounds.x-bounds.y));
    }
    void main(){
      vec2 st=uv0;
      float mid=depthAt(st);
      float blur=smoothstep(.22,.9,abs(mid-focus)/max(.1,mid));
      float size=aperture*blur;
      vec3 center=textureLod(tDiffuse,st,0.).rgb;
      vec3 sum=center;
      float weight=1.;
      if(size>.16){
        vec2 dir=vec2(1.,0.);
        for(int i=0;i<22;i++){
          dir=mat2(-.737369,.67549,-.67549,-.737369)*dir;
          vec2 off=dir*sqrt((float(i)+.55)/22.)*size*pixel;
          vec2 p=st+off;
          float z=depthAt(p);
          vec3 tap=textureLod(tDiffuse,p,0.).rgb;
          float valid=smoothstep(focus+.46,focus+1.,z);
          float k=valid*(1.+min(2.,dot(tap,tap))*.38);
          sum+=tap*k;weight+=k;
        }
      }
      vec3 col=sum/weight;
      float shade=1.-dot(uv0-.5,uv0-.5)*.24;
      col*=vec3(1.066,1.013,.988)*shade;
      col+=vec3(.013,.011,.008)*blur;
      gl_FragColor=vec4(col,1.);
    }`
}
