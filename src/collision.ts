import type {Mesh,Object3D,InstancedMesh} from 'three'
import {field,hoistX,mast,flagBounds} from './nationalFlag'

type Solid={x:number,z:number,w:number,d:number,h:number,id?:string}
type Volume={x:number,z:number,dx:number,dz:number,lo:number,hi:number,r:number}
const {abs,floor,max,min}=Math
const cell=6,walkRadius=.59,lensRadius=.30
const key=(x:number,z:number)=>floor(x/cell)+256*floor(z/cell)

// Deck and steps of the timber pier in scripts/blender/fixtures.py, in metres.
export function pierHeight(x:number,z:number){
  const dx=abs(x+93)
  if(z>=3&&z<=11&&dx<=4)return .6205
  if(dx>1.565||z< -23.131||z>3)return -Infinity
  if(z>=-21.8)return .6205
  const i=min(3,max(0,floor((z+23.132)/.334)))
  return .1615+i*.1565
}

// An upright capsule on foot, a buffered lens in flight. Round footprints
// use zero half-extents. Geometry is indexed once, including query margins,
// so a single bucket suffices even when the obstacle straddles a cell edge.
export function campusCollision(solids:Solid[],targets:Mesh[]=[],trees:number[][]=[],objects:Object3D[]=[]){
  const grid=new Map<number,Volume[]>(),steps=new Map<number,Volume[]>()
  function insert(table:Map<number,Volume[]>,ob:Volume){
    const x=ob.x,z=ob.z,w=ob.dx+ob.r+walkRadius,d=ob.dz+ob.r+walkRadius
    if(abs(x)>232+w||z< -270-d||z>237+d)return
    for(let i=floor((x-w)/cell);i<=floor((x+w)/cell);i++){
      for(let j=floor((z-d)/cell);j<=floor((z+d)/cell);j++){
        const index=i+256*j,b=table.get(index)
        if(b)b.push(ob)
        else table.set(index,[ob])
      }
    }
  }
  function box(x:number,z:number,w:number,d:number,hi:number,lo=-1,r=0){
    insert(grid,{x,z,dx:w*.5,dz:d*.5,lo,hi,r})
  }
  function post(x:number,z:number,r:number,hi:number,lo=-1){
    box(x,z,0,0,hi,lo,r)
  }
  function stair(x:number,z:number,w:number,d:number,hi:number){
    insert(steps,{x,z,dx:w*.5,dz:d*.5,lo:-1,hi,r:0})
  }
  function deckHeight(x:number,z:number){
    let h=pierHeight(x,z)
    const batch=steps.get(key(x,z))
    if(batch)for(const b of batch)if(abs(x-b.x)<=b.dx+.012&&abs(z-b.z)<=b.dz+.012)h=max(h,b.hi)
    return h
  }

  const signs=[-1,1]
  const heights=new Map<string,number[]>()
  for(const t of trees)heights.set(t[0]+','+t[1],t)
  for(const {x,z,w,d,h,id} of solids){
    // The original broad selection boxes combine glazed lobbies and open
    // porticoes. Their walls, columns and overhead slabs are separate below.
    if(id==='admin'&&w===18||id==='library'&&w===18)continue
    if(id==='dorm'||id==='hall'||id==='lab'||id==='library'||id==='admin'){
      if(id==='hall'&&w<7){
        box(x,z,6.54,39,20.52)
        continue
      }
      // Raised pilasters, grilles and sills project up to 43 cm.
      box(x,z,w+.82,d+.76,h+.93)
      for(const s of signs)box(x+s*w*.34,z-1,5.3,4.44,h+2.65,h)
      box(x,z-3,id==='dorm'?6.4:11,2,h+1.62,h)
      if(id==='dorm'||id==='lab'||id==='hall'){
        const front=z+d/2,width=id==='dorm'?9.2:11.6
        for(const s of signs)box(x+s*(width/2-.64),front+2.58,.49,.49,3.7)
        box(x,front+1.7,width+.43,4.25,4.16,3.49)
        for(let i=0;i<3;i++)stair(x,front+1,width-1-.35*i,4-.7*i,.12+.06*i)
        if(id==='dorm')box(x,front+.76,w-4,1.42,h,4.34)
        else box(x,front+.31,11.25,.72,6.6,4.15)
      }
    }else if(w===d&&(w===.38||w===.47)){
      const t=heights.get(x+','+z),height=t?.[2]??(w===.47?11:h*1.3/.48)
      const width=height*([.395,.255,.455][t?.[4]??0]??.395)
      post(x,z,max(w*.5,height*.034),height*.78)
      // Ground movement passes underneath foliage. A rising follow camera
      // and free-flight camera see a stepped crown, not a trunk-sized pole.
      post(x,z,width*.68,height*.43,max(2.12,height*.24))
      post(x,z,width,height*.84,max(2.15,height*.40))
      post(x,z,width*.72,height,height*.81)
    }else if(w===d&&w===.22){
      post(x,z,.158,h)
      post(x,z,.37*min(1.13,.62+.07*h),h+.41,h-.32)
    }else if(w===d&&w===1.1&&h===22){
      post(x,z,.62,.52)
      post(x,z,.35,h)
      post(x,z,2.18,22.2,17.72)
    }else if(w===d&&w===.23)post(x,z,.112,h)
    else if(w===d&&h<2&&x>11&&x<52&&z>43&&z<177)post(x,z,w*.57,h+.10)
    else{
      // The west-facing parking sign is turned through 180°, not 90°.
      if(x===18.5&&z===117)box(x,z,1.9,.25,h)
      else box(x,z,w,d,h)
      if(w===1.89||d===1.89)box(x,z,.42,.42,.25)
    }
  }

  // Administration: recessed glass doors, paired supports and roof letters.
  box(0,6.9,14,13.8,3.86)
  box(0,10,18.84,18.76,11.22,3.66)
  for(const s of signs){
    box(s*7.8,10,2.32,18.4,4.02)
    box(s*5.7,17.67,.84,2.88,3.95)
    box(s*28.7,-1.58,39.6,3.97,23.31,19.96)
    for(let i=0;i<8;i++)box(s*(16+i*4.5),12+Math.sin(i)*3,4.95,3.08,1.26)
  }
  box(0,-2.65,17.9,7.68,26.92,19.95)
  box(0,.72,17.2,.65,30.3,26.1)
  for(let i=0;i<5;i++)stair(0,16.59,11.17-i*.34,5.64-i*.69,.116+i*.112)
  post(mast.x,mast.z,mast.sleeveRadius,mast.top)
  // Full wave envelope, including the fly edge in the strongest rain.
  box(hoistX+field.width/2,mast.z,field.width,2*flagBounds.sway,mast.top+flagBounds.rise,mast.top-field.height-flagBounds.drop)

  // Library curtain wall, entrance arch and east colonnade.
  box(-4.8,-98.72,12.4,1.48,21.83)
  box(3.91,-99.11,1.69,4.47,21.02)
  box(13,-97.57,17.7,2.7,22.45)
  for(const s of signs){
    box(13+s*8.6,-97.27,1.52,4.4,26.82)
    box(13+s*8.6,-107.63,.97,1.26,26.29,20.57)
    box(13+s*4.22,-96.06,.75,1.76,5.85)
  }
  for(const x of [24.89,35.28,45.71])box(x,-97.3,1.1,1.45,20.24)
  box(34.52,-98.91,25.51,5.94,21.24,19.87)
  box(13,-94.94,13.1,4.49,4.48,3.9)
  box(13,-95.2,9.28,1.86,10.52,5.76)
  box(13,-103,18.86,15.98,26.83,25.78)
  for(let i=0;i<4;i++)stair(13,-94.43,13.88-i*.56,4.05-i*.61,.13+i*.13)

  // Stadium roof, net backs and basketball equipment stay above open turf.
  box(-153.33,-130,12.74,87.45,11.3,8.3)
  box(-158.71,-130,.5,87.04,9.5,4.6)
  box(-156.5,-130,4.82,86.1,8.91,6.23)
  for(const s of signs){
    const z=-130+s*46
    box(-101,z+s*.82,7.17,1.82,2.59)
    for(let i=0;i<5;i++){
      const cz=60+i*24
      box(-34+s*14.91,cz,.18,1.8,4.09,2.9)
      box(-34+s*14.81,cz,1.14,.56,3.49,2.5)
    }
  }
  for(let i=0;i<10;i++)box(14.535,150.5-3*i,.18,1.64,.21)
  for(let i=0;i<9;i++)box(70.5+3*i,153.735,1.64,.18,.21)

  // The roof is above the walking capsule. Keep the space below its eaves
  // open except for the solid plinths, columns and their short diagonal knees.
  box(-58,82,5.22,110,3.96,3.02)
  box(-58,82,4.23,110,3.19,2.825)
  for(const s of signs)for(let i=0;i<=20;i++){
    const z=28+5.4*i
    box(-58+s*2,z,.32,.45,2.91,2.69)
    // A 0.96 m brace, tilted 0.74 rad from vertical. Three short bounds
    // follow its slope so a camera can move close beneath the inner end.
    for(const k of [-1,0,1]){
      box(-58+s*(1.7-k*.216),z,.314,.13,2.782+k*.236,2.458+k*.236)
    }
  }
  // Keep the east railing and pier barriers even when the water is frozen.
  box(-60.8,66,.25,172.35,1.06)
  box(-61.96,66,1.77,173.65,1.68)
  // Low sections sampled from the exported riprap have stones below 25 cm.
  // Keep a walkable sill here, and keep the raised stones and reeds solid.
  function bank(z:number,gaps:number[][]){
    let start=-218
    for(const [left,right] of gaps){
      box((start+left)/2,z,left-start,2.96,1.71)
      if(left!==-94.55){
        stair((left+right)/2,z,right-left,2.38,.112)
        stair((left+right)/2,z,right-left,1.15,.235)
      }
      start=right
    }
    box((start-61)/2,z,-61-start,2.96,1.71)
  }
  bank(-20.23,[[-197,-195.25],[-160.25,-156.5],[-105,-102.25],[-94.55,-91.45],[-77.75,-75.75]])
  bank(152.17,[[-206.75,-205.25],[-165.25,-163.75],[-119.25,-117],[-91,-88.75]])
  for(const s of signs){
    box(-93+s*1.422,-9.35,.216,24.82,1.93)
    box(-93+s*3.91,7,.18,8.04,1.65)
    box(-93+s*2.74,3.09,2.48,.18,1.65)
  }
  box(-93,10.91,8,.19,1.65)
  for(let j=0;j<8;j++){
    const a=(j+.5)*Math.PI/4
    post(-93+3.19*Math.sin(a),7+3.19*Math.cos(a),.26,3.8)
    if(j===3)continue // octagon's open north bay
    for(let k=1;k<7;k++){
      const b=a+Math.PI/4,f=k/7
      post(-93+3.19*((1-f)*Math.sin(a)+f*Math.sin(b)),7+3.19*((1-f)*Math.cos(a)+f*Math.cos(b)),.2,1.55)
    }
  }
  post(-93,7,4.79,4.52,3.51)
  post(-93,7,2.94,5.38,4.27)
  post(-93,7,1.5,6.76,4.98)

  // Rasterise the actual sculpted beds once. This also catches small flowering
  // strips and the spaces between the coarser centre-line proxies in garden.ts.
  const pitch=.24
  for(const mesh of targets){
    if(!mesh.name.startsWith('花境'))continue
    const v=mesh.geometry.getAttribute('position'),cells=new Map<number,number>()
    for(let i=0;i<v.count;i++){
      const y=v.getY(i)
      if(y<.13)continue
      const id=floor(v.getX(i)/pitch)+1024*floor(v.getZ(i)/pitch)
      if(y>(cells.get(id)??0))cells.set(id,y)
    }
    for(const [id,y] of cells)box((id%1024+.5)*pitch,(floor(id/1024)+.5)*pitch,pitch,pitch,y+.04)
  }
  for(const object of objects){
    if(!/^panel:(oak|linden)$/.test(object.name))continue
    const mesh=object as InstancedMesh
    if(!mesh.isInstancedMesh)continue
    const m=mesh.instanceMatrix.array
    for(let i=0;i<mesh.count;i++){
      const k=i*16,x=m[k+12],z=m[k+14],h=m[k+5]
      if(abs(x)>235||z< -274||z>244)continue
      post(x,z,.38,h*.70)
      post(x,z,h*.37,h,h*.28)
    }
  }

  function blocked(x:number,z:number,lo:number,hi:number,r:number){
    const batch=grid.get(key(x,z))
    if(!batch)return false
    for(const b of batch){
      if(lo>b.hi||hi<b.lo)continue
      const d=r+b.r,dx=abs(x-b.x)-b.dx,dz=abs(z-b.z)-b.dz
      if(dx>=d||dz>=d)continue
      if(dx<=0||dz<=0||dx*dx+dz*dz<d*d)return true
    }
    return false
  }
  function cameraClear(x:number,z:number,y:number){
    if(abs(x)>230||z< -268||z>235||y<.39||y<deckHeight(x,z)+lensRadius)return false
    return !blocked(x,z,y-lensRadius,y+lensRadius,lensRadius)
  }
  function clear(x:number,z:number,_y=0,allowLake=false){
    if(abs(x)>217||z< -255||z>222)return false
    if(!allowLake&&x< -60.24&&z> -21.32&&z<153.32&&pierHeight(x,z)===-Infinity)return false
    return !blocked(x,z,-.2,1.91+max(0,deckHeight(x,z)),walkRadius)
  }
  return {clear,cameraClear,deckHeight}
}
