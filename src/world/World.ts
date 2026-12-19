import * as T from 'three'
import { Renderer } from '../core/Renderer'
import { Physics } from '../core/Physics'
import { Terrain } from './Terrain'
import { DayNight } from './DayNight'
import { Mountains } from './Mountains'
import { Water } from './Water'
import { WorldStreaming } from './WorldStreaming'
import { Boulders } from './Boulders'
import { Vegetation } from './Vegetation'
import { Meadow } from './Meadow'
import { Halls } from './Halls'
import { Courtyard } from './Courtyard'
import { architectureMaterial } from './Architecture'
import { SECT_Y } from '../data/places'
import { Ruins } from './Ruins'
import { SkyIslands } from './SkyIslands'
import { SwordCliff } from './SwordCliff'
import { Wildlife } from './Wildlife'
import { Vistas } from './Vistas'
import { Atmosphere } from '../effects/Atmosphere'

export class World {
  readonly day:DayNight
  readonly terrain:Terrain
  readonly physics:Physics
  readonly mountains:Mountains
  readonly water:Water
  readonly cells = new WorldStreaming()
  readonly rocks:Boulders
  readonly vegetation:Vegetation
  readonly meadow:Meadow
  readonly halls:Halls
  readonly courtyard:Courtyard
  readonly ruins:Ruins
  readonly islands:SkyIslands
  readonly cliff:SwordCliff
  readonly wildlife:Wildlife
  readonly vistas:Vistas
  readonly atmosphere:Atmosphere
  readonly timber:T.Material
  opening=false
  constructor(private render:Renderer) {
    this.day=new DayNight(render)
    this.terrain=new Terrain(this.day.air)
    if(import.meta.env.DEV)performance.mark('qx:terrain')
    this.physics=new Physics(this.terrain.height)
    this.mountains=new Mountains(this.day.air)
    this.water=new Water(this.terrain.field,this.day.air)
    this.rocks=new Boulders(this.terrain.field,this.physics,this.cells,this.day.air)
    this.vegetation=new Vegetation(this.terrain.field,this.physics,this.cells,this.day.air)
    if(import.meta.env.DEV)performance.mark('qx:trees')
    this.meadow=new Meadow(this.terrain.field,this.day.air)
    const architecture=this.timber=architectureMaterial(this.day.air)
    this.halls=new Halls(this.physics,architecture)
    this.halls.gate(0,SECT_Y,96)
    this.halls.hall('凌霄殿',0,SECT_Y,153,18.2,11.45,Math.PI,true)
    this.halls.hall('丹霞阁',-29,SECT_Y,111,9.85,6.55,Math.PI*.5)
    this.halls.hall('藏经楼',29,SECT_Y,110,11.27,7.01,-Math.PI*.5)
    this.halls.hall('听松居',-29,SECT_Y,142,11.7,6.9,Math.PI*.5)
    this.halls.hall('弟子舍',29,SECT_Y,135,11.25,7.28,-Math.PI*.5)
    this.halls.pavilion('观云亭',60.16,SECT_Y+.28,121,6.6)
    this.courtyard=new Courtyard(this.physics,architecture)
    this.ruins=new Ruins(this.physics,this.rocks,this.vegetation,architecture)
    this.islands=new SkyIslands(this.physics,this.halls,this.rocks,this.vegetation,architecture,this.day.air)
    this.cliff=new SwordCliff(this.physics,this.rocks,this.vegetation,architecture)
    this.wildlife=new Wildlife(this.physics)
    this.vistas=new Vistas(this.physics,this.halls,this.vegetation,architecture)
    render.scene.add(this.vistas.group)
    this.atmosphere=new Atmosphere(this.day.air)
    render.scene.add(this.atmosphere.group)
    render.scene.add(this.halls.group,this.courtyard.group,this.ruins.group,this.islands.group,this.cliff.group,this.wildlife.group)
    this.cells.finish()
    render.scene.add(this.terrain.group,this.mountains.group,this.water.group,this.cells.group,this.meadow.group)
  }
  update(dt:number,p:T.Vector3,ambient=dt) {
    this.day.air.focus.value.copy(p)
    this.day.tick(dt)
    this.day.air.time.value+=ambient-dt
    this.terrain.update(p,this.render.quality)
    this.cells.update(p,this.render.quality)
    this.meadow.update(p,this.render.quality)
    this.halls.update(p)
    this.courtyard.update(p)
    this.ruins.update(p,this.day.air.time.value)
    this.cliff.update(p,this.day.air.time.value)
    this.vistas.update(p)
    this.wildlife.update(ambient,p)
    this.atmosphere.update(ambient,p,this.render.quality,this.opening)
    this.water.update(this.render,dt)
  }
  dispose() { this.day.dispose();this.water.dispose();this.cells.dispose() }
}
