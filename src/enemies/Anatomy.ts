import * as T from 'three'
import { Geo, Point } from '../utils/Geometry'
export function part(parent:T.Object3D,g:Geo,material:T.Material,name:string,anchor:Point,flat=false) {
  const m=new T.Mesh(g.build(flat),material)
  m.name=name
  m.position.set(...anchor)
  m.castShadow=m.receiveShadow=true
  parent.add(m)
  return m
}
