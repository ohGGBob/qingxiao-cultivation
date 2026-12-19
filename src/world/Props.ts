import { Geo } from '../utils/Geometry'
import { bronze, gold, lacquer, timber } from './Architecture'

export function bladeRack() {
  const g=new Geo()
  for(const s of [-1,1]){
    g.block([s*1.39,.12,0],.34,.24,.97,timber,.024)
    g.block([s*1.39,.78,0],.16,1.56,.17,lacquer,.019)
    g.block([s*1.39,1.56,0],.19,.15,.21,gold,.022)
  }
  for(const y of [.35,1.19])g.block([0,y,0],3.16,.155,.17,timber,.018)
  for(let i=-3;i<=3;i++){
    const x=i*.35
    g.beam([x,.31,.12],[x,1.87,-.14],.037,.034,bronze,6)
    g.beam([x,1.34,-.043],[x,1.75,-.121],.057,.056,lacquer,6)
    g.triangle([x-.093,1.74,-.11],[x+.093,1.74,-.11],[x,2.19,-.18],0xc8e7ed)
    g.triangle([x-.093,1.74,-.11],[x,1.73,-.069],[x,2.19,-.18],0x7591a1)
  }
  return g
}
