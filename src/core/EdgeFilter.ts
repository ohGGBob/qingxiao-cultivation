import { Vector2 } from 'three'

// Work after the output transform, where a luminance difference corresponds
// to a visible edge. Blend along the local contour and preserve thin lines.
export const EdgeFilter={
  name:'Silk',
  uniforms:{tDiffuse:{value:null},resolution:{value:new Vector2()}},
  vertexShader:`varying vec2 vUv;
  void main(){ vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader:/* glsl */`
    uniform sampler2D tDiffuse;
    uniform vec2 resolution;
    varying vec2 vUv;
    vec3 readColor(vec2 offset){return textureLod(tDiffuse,vUv+offset*resolution,0.).rgb;}
    float luma(vec3 c){return dot(c,vec3(.24,.66,.1));}
    void main(){
      vec3 center=readColor(vec2(0.));
      float mid=luma(center);
      float tl=luma(readColor(vec2(-.83,.83))), tr=luma(readColor(vec2(.83,.83)));
      float bl=luma(readColor(vec2(-.83,-.83))), br=luma(readColor(vec2(.83,-.83)));
      float top=max(mid,max(max(tl,tr),max(bl,br)));
      float bottom=min(mid,min(min(tl,tr),min(bl,br)));
      float range=top-bottom;
      vec3 outputColor=center;
      if (range>max(.038,.11*top)) {
        vec2 dir=vec2((bl+br)-(tl+tr),(tr+br)-(tl+bl));
        dir=clamp(dir/(max(abs(dir.x),abs(dir.y))+.01),-1.,1.);
        vec3 nearby=.5*(readColor(dir*.48)+readColor(dir*-.48));
        vec3 farther=.5*(readColor(dir*1.36)+readColor(dir*-1.36));
        float smoothEdge=1.-smoothstep(.04,.28,abs(luma(farther)-luma(nearby)));
        vec3 filtered=mix(nearby,farther,smoothEdge*.39);
        outputColor=mix(center,filtered,.79*smoothstep(.026,.19,range));
      }
      vec2 v=vUv-.5;
      outputColor*=1.024-.137*dot(v,v);
      outputColor=clamp((outputColor-.48)*1.044+.48,0.,1.);
      gl_FragColor=vec4(outputColor,1.);
    }
  `
}
