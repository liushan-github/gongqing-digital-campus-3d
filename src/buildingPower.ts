import {sites,type Site} from './data'

type Place=Site['id']
type BuildingType='admin'|'hall'|'library'|'lab'|'dorm'|'gate'
type XZ=[number,number]
export type Cable={
  path:XZ[],serves:Place[],height?:number,rise?:number,level?:number,
  kind?:'riser'|'floor'|'roof',offset?:number
}
type Block={
  id:BuildingType,x:number,z:number,w:number,d:number,h:number,
  feed:XZ[],weight:number,floors:number,kWh:number
}

// Dimensions follow scripts/blender/architecture.py and fixtures.py. Feeder coordinates
// start on an outdoor junction and finish at the meter in front of the riser.
function block(id:BuildingType,x:number,z:number,w:number,d:number,h:number,feed:XZ[],weight=1):Block{
  return {id,x,z,w,d,h,feed,weight,floors:id==='gate'?1:5,kWh:0}
}
function residence(x:number,z:number,route:XZ[],weight:number){
  // Clear the projecting balconies and avoid the centre of the entrance canopy.
  return block('dorm',x,z,52,15,22,[...route,[x+9,z+9.45]],weight)
}
export const buildings=[
  block('admin',0,-9,101,18,20,[[0,21],[11,21],[11,.92]]),
  block('hall',101,120,77,18,20,[[57,111],[57,141],[101,141],[101,133],[110,133],[110,130]],.56),
  block('hall',101,64,77,18,20,[[57,111],[57,82],[110,82],[110,74]],.44),
  block('lab',105,6,78,18,21,[[105,37],[105,19],[114,19],[114,16.22]]),
  block('library',14,-111,66,24,21,[[13,-44],[13,-89],[22.9,-89],[22.9,-94.5]]),
  residence(-6,-184,[[-6,-148],[-6,-169],[3,-169]],1.18),
  residence(-51,-229,[[-37,-209],[-42,-209]],.82),
  residence(56,-210,[[57,-148],[57,-190],[65,-190]],1.10),
  residence(117,-194,[[130,-148],[130,-177],[126,-177]],.91),
  residence(121,-116,[[149,-93],[130,-93]],1.04),
  residence(102,-72,[[149,-44],[111,-44]],.93),
  residence(-198,-111,[[-166,-91],[-189,-91]],.86),
  residence(-199,-157,[[-166,-136],[-190,-136]],.98),
  residence(182,26,[[149,37],[191,37]],1.16),
  residence(183,110,[[149,130],[192,130]],1.07),
  residence(-130,-257,[[-37,-209],[-121,-209]],.89),
  ...([-1,1].map(s=>block('gate',s*17,211,12,3.5,4.5,[[0,202],[s*10,202],[s*10,213.3],[s*13,213.3]],s>0?.56:.44)))
]
// Split an area's simulated kWh with the last block carrying any rounding remainder.
for(const place of sites){
  const group=buildings.filter(b=>b.id===place.id)
  const total=group.reduce((sum,b)=>sum+b.weight,0)
  let left:number=place.energy
  for(const b of group){
    b.kWh=b===group.at(-1)?left:Math.round(place.energy*b.weight/total)
    left-=b.kWh
  }
}
const maxKWh=Math.max(...buildings.map(b=>b.kWh))
export const blockLevel=(building:Block)=>Math.sqrt(building.kWh/maxKWh)

// Service lanes extend the distribution backbone to the outlying residences.
export const extensions:Cable[]=[
  [[57,-148],[-6,-148]],[[-6,-148],[-37,-148]],[[-37,-148],[-37,-209]],
  [[57,-148],[130,-148]],[[105,37],[149,37]],[[149,37],[149,130]],
  [[149,37],[149,-44]],[[149,-44],[149,-93]],
  [[-37,-44],[-166,-44],[-166,-91]],[[-166,-91],[-166,-136]]
].map(path=>({path:path as XZ[],serves:['dorm']}))
extensions.push({path:[[0,37],[0,21]],serves:['admin']},
  {path:[[57,37],[105,37]],serves:['lab','dorm']})
export const buildingFeeds:Cable[]=buildings.map(b=>({path:b.feed,serves:[b.id],level:blockLevel(b)}))

export function buildingNetwork(){
  const cables:Cable[]=[]
  let branchCount=0
  for(const b of buildings){
    const {id,x,z,h,w,floors,feed}=b
    const level=blockLevel(b)
    const [meterX,front]=feed[feed.length-1]
    const top=h+(id==='gate'?.28:1.28)
    const slot=h/floors
    function line(path:XZ[],height:number,kind:'riser'|'floor'|'roof',rise?:number,offset=0){
      cables.push({path,serves:[id],height,kind,rise,level,offset})
    }
    function riser(rx:number){
      line([[rx,front]],.92,'riser',top)
      // The top connection turns back onto the equipment deck.
      line([[rx,front],[rx,z+1.3]],top,'roof',h-.08,top-.92)
    }
    riser(meterX)
    if(id==='admin'){
      // Split around the forward-projecting entrance volume, never through the lobby.
      line([[0,21],[-11,21],[-11,front]],.92,'riser')
      riser(-11)
    }
    for(let i=1;i<=floors;i++){
      branchCount++
      const height=i*slot-(id==='gate'?.74:.31)
      const offset=height-.92
      const branch=(path:XZ[])=>line(path,height,'floor',undefined,offset)
      if(id==='admin'){
        for(const sign of [-1,1])branch([[11*sign,front],[sign*(i%2?48:34),front]])
      }else if(id==='library'){
        // The library has a recessed curved reading room and projecting stone arch.
        branch([[meterX,front],[meterX,-95.54],[i%2?46:36,-95.54]])
        branch([[meterX,front],[i<=2?20:5,front],[i<=2?20:5,-96.1]])
      }else{
        const side=Math.sign(meterX-x)
        const half=w*.5-(id==='gate'?.65:1.7)
        const long=i%2===1
        const end=x+side*half
        const other=x-side*half*(long?1:id==='hall'?.72:.52)
        // Drop a short end section back into the facade at each distribution point.
        branch([[meterX,front],[end,front],[end,z+b.d*.5+.20]])
        branch([[meterX,front],[other,front],[other,z+b.d*.5+.20]])
      }
    }
  }
  // Five levels of the covered link join the two teaching blocks. The east
  // service raceway is just outside its balustrade and connects to Hall B.
  for(let floor=1;floor<=5;floor++){
    const height=4*floor-.31
    cables.push({path:[[78.69,74],[78.69,110.76]],height,kind:'floor',serves:['hall'],
      level:blockLevel(buildings[2]),offset:height-.92+110-78.69})
    branchCount++
  }
  return {cables,buildingCount:buildings.length,branchCount}
}
