import * as T from 'three'
import { Role } from './Rig'
import { paint } from '../utils/Geometry'

export const costumes={
  swordsman:{skin:0xffd7b7,hair:0x151b30,highlight:0x364457,dark:0x162a43,mid:0x205966,trim:0x73e5d4,cloth:0xf2f1de,lining:0x8cb5bf,cord:0xc64831,gem:0x28f0dd,gold:0xe7b766,eyes:'#38ad9d'},
  elder:{skin:0xeeb78e,hair:0xd1d1cd,highlight:0xfaf5e7,dark:0x38455c,mid:0x42686b,trim:0xb5d8c7,cloth:0xf8eee2,lining:0xb1c0b4,cord:0xab5c41,gem:0xfac365,gold:0xc9914f,eyes:'#91602d'},
  apothecary:{skin:0xffd8bc,hair:0x241d32,highlight:0x503651,dark:0x23465e,mid:0x579489,trim:0xacede5,cloth:0xfff5dc,lining:0xf8b9b1,cord:0xdb526a,gem:0xff89a0,gold:0xf1c170,eyes:'#8c5182'},
  instructor:{skin:0xeeb185,hair:0x231920,highlight:0x594038,dark:0x36283b,mid:0x7f352d,trim:0xf1a56a,cloth:0xd79c61,lining:0x813f39,cord:0xc05237,gem:0xffa74e,gold:0xd69844,eyes:'#b96321'}
} as const
export type Palette=typeof costumes[Role]

export interface ActorLight {
  glow:{value:T.Color}
  flash:{value:number}
  daylight:{value:number}
  rim:{value:number}
}
export function actorLight():ActorLight {
  return {glow:{value:new T.Color(0x7feee8)},flash:{value:0},daylight:{value:1},rim:{value:.17}}
}
export function toon(light:ActorLight,kind:'cloth'|'skin'|'hair'|'face'|'metal'='cloth',map:T.Texture|null=null) {
  const skin=kind==='face'||kind==='skin',hair=kind==='hair'
  const material=paint({side:T.DoubleSide,roughness:hair?.58:skin?.83:.71,metalness:kind==='metal'?.37:.018,map})
  material.customProgramCacheKey=()=>'actor-'+kind+(map?'Tex':'')
  material.onBeforeCompile=s=>{
    Object.assign(s.uniforms,light)
    s.fragmentShader='uniform vec3 glow;uniform float flash;uniform float daylight;uniform float rim;\n'+s.fragmentShader
      .replace('#include <opaque_fragment>',`
        vec3 v=normalize(vViewPosition);
        float facing=clamp(dot(v,normal),0.,1.);
        vec3 worldN=inverseTransformDirection(normal, viewMatrix);
        float frontLight=smoothstep(-.22,.04,dot(normal,normalize(vec3(-.34,.47,.73))));
        float litSide=smoothstep(-.18,.31,worldN.y);
        vec3 soft=diffuseColor.rgb*(.44+.27*frontLight+.14*litSide);
        soft*=mix(vec3(.48,.62,.88),vec3(1.),daylight);
        outgoingLight=mix(outgoingLight,soft,${skin?'.72':hair?'.48':'.38'});
        float silk=smoothstep(.28,.57,worldN.y)* (1.-smoothstep(.57,.75,worldN.y));
        ${hair?'outgoingLight+=vec3(.039,.054,.073)*silk*(.53+daylight*.47);':''}
        ${skin?'outgoingLight+=vec3(.082,.026,.013)*(.36+daylight*.64);':''}
        float rimMask=pow(1.-facing,3.3)*(.52+.48*smoothstep(-.36,.27,worldN.y));
        outgoingLight+=glow*rimMask*rim*${skin?'.41':hair?'1.19':'1.'};
        outgoingLight+=vec3(.48,.163,.056)*flash*(.36+rimMask*1.85);
        #include <opaque_fragment>
      `)
  }
  return material
}
