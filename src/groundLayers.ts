// Bake a disjoint set of road and sidewalk tops before instancing. Keep
// the collision footprints intact. A higher surface owns its intersection,
// and equal-height rectangles are resolved in construction order.
type Tile={x:number,z:number,w:number,d:number,h:number}
export type Pavement=Tile&{color:string,map:'paving'|'road'}
type Rect=[number,number,number,number]
const bounds=({x,z,w,d}:Tile):Rect=>[x-w/2,z-d/2,x+w/2,z+d/2]

function subtract(tile:Rect,cut:Rect,out:Rect[]){
  const [x,z,r,b]=tile
  const l=Math.max(x,cut[0]),t=Math.max(z,cut[1])
  const right=Math.min(r,cut[2]),bottom=Math.min(b,cut[3])
  if(right<=l||bottom<=t){out.push(tile);return}
  if(l-x>.00001)out.push([x,z,l,b])
  if(r-right>.00001)out.push([right,z,r,b])
  if(t-z>.00001)out.push([l,z,right,t])
  if(b-bottom>.00001)out.push([l,bottom,right,b])
}

export function visiblePaving(tiles:Pavement[],covers:Tile[]){
  const pieces:Pavement[]=[]
  for(const [i,tile] of tiles.entries()){
    let visible=[bounds(tile)]
    function mask(other:Tile){
      if(Math.abs(tile.x-other.x)*2>=tile.w+other.w||Math.abs(tile.z-other.z)*2>=tile.d+other.d)return
      const next:Rect[]=[],cut=bounds(other)
      for(const region of visible)subtract(region,cut,next)
      visible=next
    }
    for(const cover of covers)if(cover.h>=tile.h)mask(cover)
    for(const [j,other] of tiles.entries())if(other.h>tile.h||other.h===tile.h&&j<i)mask(other)
    for(const [x,z,r,b] of visible)pieces.push({...tile,x:(x+r)*.5,z:(z+b)*.5,w:r-x,d:b-z})
  }
  return pieces
}
