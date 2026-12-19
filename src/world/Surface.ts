import * as T from 'three'
import { paint } from '../utils/Geometry'

export interface Air {
  focus: {value:T.Vector3}
  time: {value:number}
  sun: {value:T.Vector3}
  light: {value:T.Color}
  fog: {value:T.Color}
  haze: {value:number}
  sky: {value:T.Color}
  cloud: {value:T.Color}
  noise: {value:T.Texture}
  daylight:{value:number}
}

export const heightFog=/* glsl */`
#ifdef USE_FOG
 float viewDistance = length(cameraPosition - vLandscapePosition);
 float floorMist = 1.0 - smoothstep(0.0, 96.0, vLandscapePosition.y);
 float hFactor = fogDensity * viewDistance * (0.74 + floorMist * 0.34);
 float haze = 1.0-exp(-hFactor*hFactor - min(hFactor,1.0)*0.17);
 gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,clamp(haze,0.0,1.0));
#endif
`
/** Keep built-in lights and shadow passes, adding atmospheric perspective in world space. */
export function atmospheric<M extends T.MeshStandardMaterial|T.MeshLambertMaterial>(mat:M,key='air',
  edit?:(s:T.WebGLProgramParametersWithUniforms)=>void) {
  mat.customProgramCacheKey=()=>key
  mat.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 vLandscapePosition;\n'+s.vertexShader.replace('#include <project_vertex>',`
      vec4 posInScene=vec4(transformed,1.0);
      #ifdef USE_INSTANCING
        posInScene=instanceMatrix*posInScene;
      #endif
      vLandscapePosition=(modelMatrix*posInScene).xyz;
      #include <project_vertex>
    `)
    s.fragmentShader='varying vec3 vLandscapePosition;\n'+s.fragmentShader.replace('#include <fog_fragment>',heightFog)
    edit?.(s)
  }
  return mat
}

export function groundMaterial(air:Air) {
  return atmospheric(paint({roughness:.91}),'heightfield',s=>{
    s.uniforms.brush=air.noise
    s.vertexShader='varying vec2 vSoil;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n vSoil=uv;')
    s.fragmentShader='uniform sampler2D brush; varying vec2 vSoil;\n'+s.fragmentShader.replace('#include <color_fragment>',/* glsl */`
      #include <color_fragment>
      vec3 p=vLandscapePosition;
      vec2 chart=p.xz+vec2(.47,.92)*p.y;
      vec4 grass=texture2D(brush,p.xz*.016);
      vec4 chips=texture2D(brush,chart*.112);
      vec4 pebble=texture2D(brush,chart*.63);
      vec4 vein=texture2D(brush,vec2(p.x*1.4+1.3*p.z,p.y*.85+sin(p.z*.28))*.024+chips.rg*.025+grass.rg*.046);
      vec3 rock=mix(vec3(.070,.123,.156),vec3(.42,.435,.366),
          smoothstep(.16,.91,vein.r*.75+vein.b*.23+chips.g*.16));
      rock*=.75+.27*smoothstep(.07,.22,vein.b)+.14*chips.r;
      rock+=vec3(.045,.042,.03)*smoothstep(.74,.84,chips.b);
      float rocky=smoothstep(.19,.77,vSoil.y+(chips.r-.5)*.58+(grass.r-.5)*.62);
      float sand=1.-smoothstep(3.35,5.45,p.y+.84*(grass.r-.48)+.35*chips.b);
      float road=smoothstep(.22,.73,vSoil.x+(chips.r-.5)*.8+(grass.g-.5)*.5);
      vec3 dirt=mix(vec3(.32,.235,.121),vec3(.66,.53,.315),grass.g*.7+chips.r*.44);
      dirt*=.93+pebble.r*.15+.09*smoothstep(.16,.38,pebble.b);
      diffuseColor.rgb*=.82+grass.r*.36+chips.r*.22-.1*smoothstep(.51,.6,grass.b);
      diffuseColor.rgb=mix(diffuseColor.rgb,dirt,max(sand,road));
      diffuseColor.rgb=mix(diffuseColor.rgb,rock,rocky);
      diffuseColor.rgb*=.90+.20*pebble.g;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.037,.145,.145),.72*(1.-smoothstep(.5,3.75,p.y)));
    `)
  })
}
