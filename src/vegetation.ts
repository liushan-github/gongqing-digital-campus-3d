import * as T from 'three'
import type {buildCampus} from './campus'
import type {Effects} from './materials'
import {avenueSpecies,plantMotion} from './botany'

type Campus=ReturnType<typeof buildCampus>
const pitch=.185
// 51 cells cover the full fade radius even half a cache step from centre.
const radius=51
// Only the circle inside the scan window is ever populated. Include half a
// cell around its boundary to put an upper bound on instance-buffer storage.
const capacity=Math.ceil(Math.PI*(radius+Math.SQRT1_2)**2)

// Rasterise the layout once, at one sample per tuft. A conservative footprint
// protects footways, planting beds and court surfaces including their borders.
// This mask lives on the CPU, with no readbacks or per-frame scene raycasts.
function lawnMask(campus:Campus){
  const ox=1216,oz=1400,width=2432,depth=2656
  const cells=new Uint8Array(width*depth)
  function exclude(x0:number,z0:number,x1:number,z1:number,margin=.27){
    const left=Math.max(0,Math.floor((x0-margin)/pitch)+ox)
    const right=Math.min(width,Math.ceil((x1+margin)/pitch)+ox)
    if(left>=right)return
    const first=Math.max(0,Math.floor((z0-margin)/pitch)+oz)
    const last=Math.min(depth,Math.ceil((z1+margin)/pitch)+oz)
    for(let j=first;j<last;j++)cells.fill(1,j*width+left,j*width+right)
  }
  // The timber steps and two rock banks extend beyond the water plane.
  exclude(-94.57,-23.14,-91.43,-20.45)
  exclude(-255,-21.71,-61,-20.45)
  exclude(-255,152.45,-61,153.65)
  for(const {x,z,w,d,id} of campus.solids){
    exclude(x-w/2,z-d/2,x+w/2,z+d/2,id ? .72 : .25)
    // The entry stair projects beyond the main Blender building footprint.
    if(id==='dorm'||id==='lab'||(id==='hall'&&w>7)){
      const half=id==='dorm'?4.1:5.3
      exclude(x-half,z+d/2,x+half,z+d/2+3.02)
    }
  }
  exclude(6.05,-95,19.95,-92.38) // Library entrance.
  for(const [x,z] of campus.avenueTrees){
    const clearance=Math.abs(x)===10.8 ? .96 : .43
    exclude(x-clearance,z-clearance,x+clearance,z+clearance,.06)
  }
  const matrix=new T.Matrix4()
  for(const mesh of campus.targets){
    if(mesh.name==='floor:lawn')continue
    if(mesh instanceof T.InstancedMesh){
      if(!/^(floor:|bush:)/.test(mesh.name))continue
      for(let i=0;i<mesh.count;i++){
        mesh.getMatrixAt(i,matrix)
        const e=matrix.elements
        const w=(Math.abs(e[0])+Math.abs(e[4])+Math.abs(e[8]))*.5
        const d=(Math.abs(e[2])+Math.abs(e[6])+Math.abs(e[10]))*.5
        exclude(e[12]-w,e[14]-d,e[12]+w,e[14]+d)
      }
    }else if(mesh.name.startsWith('花境')){
      // Several hundred leaves share the same few cells. Mark each cell
      // touched by the canopy once, including its overhang.
      const points=mesh.geometry.getAttribute('position').array
      const occupied=new Set<number>()
      for(let k=0;k<points.length;k+=3){
        const i=Math.floor(points[k]/pitch)+ox,j=Math.floor(points[k+2]/pitch)+oz
        occupied.add(j*width+i)
      }
      for(const key of occupied){
        for(let j=-2;j<=2;j++)cells.fill(1,key+j*width-2,key+j*width+3)
      }
    }else if(/^(停车区路面|花园步道)/.test(mesh.name)){
      // The batched meshes are already in campus world coordinates.
      // The path sections are only 40 cm long, so per-face bounds are tight.
      const v=mesh.geometry.attributes.position,idx=mesh.geometry.index
      if(!idx)continue
      for(let i=0;i<idx.count;i+=3){
        const a=idx.getX(i),b=idx.getX(i+1),c=idx.getX(i+2)
        const ax=v.getX(a),bx=v.getX(b),cx=v.getX(c)
        const az=v.getZ(a),bz=v.getZ(b),cz=v.getZ(c)
        exclude(Math.min(ax,bx,cx),Math.min(az,bz,cz),Math.max(ax,bx,cx),Math.max(az,bz,cz),.27)
      }
    }
  }
  return (i:number,j:number)=>{
    const x=i+ox,z=j+oz
    return x>=0&&x<width&&z>=0&&z<depth&&!cells[z*width+x]
  }
}

// A bent blade has a narrow heel, a broad shoulder and a pointed tip. Normals
// lean upwards, so the group reads as a soft surface when viewed edge-on.
function grassClump(){
  const pos:number[]=[],normals:number[]=[],colors:number[]=[],indices:number[]=[],vein:number[]=[]
  const c=new T.Color()
  for(let j=0;j<6;j++){
    const a=j*2.39996,dx=Math.sin(a),dz=Math.cos(a),lean=.028+.009*j
    const height=[.139,.112,.089,.102,.074,.085][j]
    const start=pos.length/3
    function edge(t:number,side:number,tone:number,ridge=0){
      const off=.008+.012*j+lean*t*t+ridge,twist=.48*t*(j%2?1:-1)
      const sx=Math.cos(a+twist),sz=-Math.sin(a+twist)
      pos.push(dx*off+sx*side,t*height,dz*off+sz*side)
      const bend=.29+.34*t
      const lateral=Math.sign(side)*(.07+.31*t)
      normals.push(dx*bend+dz*lateral,Math.sqrt(1-bend*bend-lateral*lateral),dz*bend-dx*lateral)
      vein.push(Math.sign(side),t)
      c.setHex(tone);colors.push(c.r,c.g,c.b)
    }
    edge(0,-.0048,0x425728);edge(0,.0048,0x405626)
    // Short undergrowth needs only a silhouette. Spend detail on taller leaves.
    if(j>=4){
      edge(1,0,j===5?0x96a552:0x729047)
      indices.push(start,start+2,start+1)
      continue
    }
    edge(.58,-.0063,0x768d43);edge(.58,.0063,0x87994c)
    edge(1,0,j===1?0xb0af63:0x8fa64c)
    // Fold the two longest leaves along an actual midrib. The shaded
    // and lit faces meet at the same point, even during strong gusts.
    if(j<2){
      edge(.54,0,0xabb35f,.0049)
      for(const i of [0,5,1,0,2,5,1,5,3,2,4,5,5,4,3])indices.push(start+i)
    }else for(const i of [0,2,1,1,2,3,2,4,3])indices.push(start+i)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(vein,2))
  g.setIndex(indices)
  return g
}

// World-addressed seeds ensure a clump never moves when the camera window
// slides. The vertex shader shrinks the outer ring below turf before recycling.
function seedAt(i:number,j:number){
  let v=Math.imul(i,73856093)^Math.imul(j,19349663)
  v=Math.imul(v^(v>>>16),0x7feb352d)
  v=Math.imul(v^(v>>>15),0x846ca68b)
  return (v^(v>>>16))>>>0
}

// Loose, hand-height planting in the verges. Individual roots taper from
// the stem into the soil. The blades share their ridge with the lower blade
// section so no pairs of cut-out cards intersect in front of the camera.
function understory(world:T.Scene,fx:Effects,campus:Campus){
  const {PI,cos,sin,abs}=Math
  const pos:number[]=[],pigment:number[]=[],idx:number[]=[]
  const color=new T.Color()
  let state=4091
  function random(){
    state=(Math.imul(state,1664525)+1013904223)>>>0
    return state/4294967296
  }
  function vertex(x:number,y:number,z:number,tone:number,gain=1){
    const i=pos.length/3
    pos.push(x,y,z)
    color.setHex(tone).multiplyScalar(gain)
    pigment.push(color.r,color.g,color.b)
    return i
  }
  function root(x:number,z:number,h:number,species:number,avenue:boolean){
    // The inner steel grating on the avenue has a radius of .68 metres.
    const base=avenue?-.056:-.10
    const radius=avenue?.60:(abs(x+52)<.7?.421:.56)*(.82+.41*random())
    const rings=4+Math.floor(random()*4),phase=random()*6.28,sides=24
    const girth=Math.min(radius*.57,h*[.028,.016,.023][species])
    const bark=[0x81715c,0x635443,0x726250][species]
    const tip=vertex(x,base+.043,z,0x77563a)
    if(!avenue)for(let i=0;i<sides;i++){
      const a=i*PI*2/sides,k=radius*(.82+random()*.34+.11*sin(3*a+phase))
      const v=vertex(x+cos(a)*k,base-.009,z+sin(a)*k,i%3?0x9c814e:0x84824d,.78+random()*.48)
      idx.push(tip,i===sides-1?tip+1:v+1,v)
    }
    for(let j=0;j<rings;j++){
      const a=phase+PI*2*j/rings+random()*.4
      const span=radius*(.71+random()*.28)
      const rise=.14+random()*.114
      for(let i=0;i<4;i++){
        const f=i/3,d=girth*.42+(span-girth*.42)*f
        const k=a+sin(f*3.4+j)*.21
        const w=girth*(.52-.4*f)
        const bx=x+cos(k)*d,bz=z+sin(k)*d
        const bump=base+rise*(1-f)**2-.009
        const v=vertex(bx-sin(k)*w,base-.03,bz+cos(k)*w,0x433423)
        vertex(bx,bump,bz,bark,.89+random()*.22)
        vertex(bx+sin(k)*w,base-.03,bz-cos(k)*w,0x4f4833)
        if(i)idx.push(v-3,v,v-2,v-2,v,v+1,v-2,v+1,v-1,v-1,v+1,v+2)
      }
    }
    // Litter accumulates around root hollows and trails into the lawn.
    const litter=21+Math.floor(random()*32)
    for(let i=0;i<litter;i++){
      const loose=i>=18
      const a=phase+random()*PI*2,k=loose ? .92+random()**2*1.01 : radius*(.34+random()*.61)
      const xx=x+cos(a)*k,zz=z+sin(a)*k
      if(loose&&((avenue&&abs(xx)<9.88)||(x< -50&&(xx< -55.37||xx> -51.13))||
        campus.terrain(xx,zz).map!=='lawn'))continue
      const y=(loose?-.091:base+(avenue?.009:.043*(1-k/radius)+.008))+random()*.007
      const b=random()*PI,len=.035+.054*random(),dx=cos(b)*len,dz=sin(b)*len
      const tone=[0xd9a148,0x9c6533,0xa99342,0xcead71,0x8d9c52][i%5]
      const v=vertex(xx-dx,y,zz-dz,tone,.83)
      vertex(xx-dz*.45,y+.006,zz+dx*.45,tone,.92)
      vertex(xx+dx,y+.016,zz+dz,tone,1.19)
      vertex(xx+dz*.45,y+.003,zz-dx*.45,tone,1.05)
      idx.push(v,v+1,v+2,v,v+2,v+3)
    }
  }
  for(const [x,z,h,,species=0] of campus.avenueTrees){
    const avenue=abs(x)===10.8
    if(avenue||x===-54||abs(x+52)<.7||abs(x+13.2)<.53){
      if(campus.terrain(x,z).map==='lawn')root(x,z,h,avenueSpecies(x,z,species),avenue)
    }
  }
  function liriope(x:number,z:number,size:number,flower:boolean){
    // The cross-walk reaches the colonnade at the first court. Leave
    // the full width of the junction clear, including the blade tips.
    if(x< -54&&z>45.74&&z<49.26)return
    // At walkable edges keep the flower tips below ankle height; higher
    // flower spikes grow only inside the existing tree exclusion circles.
    const margin=.304
    if(campus.clear(x-margin,z)||campus.clear(x+margin,z)||campus.clear(x,z-margin)||campus.clear(x,z+margin))
      size=Math.min(size,flower?.201:.26)
    const phase=random()*PI*2
    const blades=5+Math.floor(random()*8),spread=.52+.57*random()
    const vigour=.77+.45*random()+.15*sin(z*1.24+x)
    for(let i=0;i<blades;i++){
      const a=i*2.399963+phase+random()*.74,dx=sin(a),dz=cos(a)
      const h=size*(.51+.56*random()),reach=(.26+.57*random())*size*spread
      const w=.005+random()*.009
      const green=[0x6c8839,0x416837,0x638749,0x94a653,0x678137,0x456c3a][i%6]
      const curl=.17+random()*.32
      const p=vertex(x-dz*w,-.108,z+dx*w,0x294525)
      vertex(x+dz*w,-.108,z-dx*w,0x385937)
      const tilt=sin(a*3+phase)*w*.79
      vertex(x+dx*reach*curl-dz*w,-.10+h*.81-tilt,z+dz*reach*curl+dx*w,green,.85*vigour)
      vertex(x+dx*reach*curl+dz*w,-.10+h*.81+tilt,z+dz*reach*curl-dx*w,green,1.13*vigour)
      vertex(x+dx*reach,-.10+h*(.32+random()*.66),z+dz*reach,green,1.23*vigour)
      if(w>.009&&h>.115){
        const crest=reach*curl+w*.57
        vertex(x+dx*crest,-.10+h*.79,z+dz*crest,green,1.31*vigour)
        idx.push(p,p+1,p+5,p,p+5,p+2,p+1,p+3,p+5,p+2,p+5,p+4,p+5,p+3,p+4)
      }else idx.push(p,p+1,p+2,p+1,p+3,p+2,p+2,p+3,p+4)
    }
    if(!flower)return
    const top=size*1.27-.1
    const s=vertex(x-.006,-.11,z,0x36542d)
    vertex(x+.006,-.11,z,0x36542d)
    vertex(x+.01,top,z+.029,0x739352)
    vertex(x+.018,top,z+.029,0x739352)
    idx.push(s,s+1,s+2,s+2,s+1,s+3)
    for(let j=0;j<7;j++){
      const y=top-.0095*j,a=2.39996*j+phase,dx=cos(a)*.029,dz=sin(a)*.029
      const p=vertex(x+.013,y,z+.026,0x7d5792)
      vertex(x+dx-dz*.39+.013,y+.009,z+dz+dx*.39+.026,0xbc8ad0)
      vertex(x+dx+.013,y+.021,z+dz+.026,0xebccf4)
      vertex(x+dx+dz*.39+.013,y+.009,z+dz-dx*.39+.026,0xb28dcc)
      idx.push(p,p+1,p+2,p,p+2,p+3)
    }
  }
  for(let i=0;i<472;i++){
    const z=28+i*.229+random()*.09
    const growth=.58+.27*sin(z*.65)+.15*sin(z*1.43)
    if(random()>.4+growth*.73)continue
    const x=-55.26+growth*.51+random()*.22
    liriope(x,z,.18+.17*growth+.053*random(),random()<growth*.31)
    if(i%2===0)liriope(x+.24,z+.068,.14+.15*growth,false)
  }
  for(const side of [-1,1]){
    const gaps=side>0 ? [61,70.4,93,109,117,125,157] : [61,77,109,141,157,173]
    for(let centre=48;centre<171;centre+=.34+random()**2*2.46){
      const width=.13+random()*.57,growth=.115+.14*random()
      const count=Math.floor(width*15)+1,border=10.18+random()*.47
      for(let j=0;j<count;j++){
        const z=centre+(random()*2-1)*width
        if(gaps.some(t=>abs(t-z)<1.68)||side>0&&z>105.45&&z<116.42)continue
        const x=side*(border+(random()-.45)*.39)
        if(Math.hypot(abs(x)-10.8,(z-45)%8-4)<.99)continue
        liriope(x,z,growth*(.54+random()*.72),random()<.11)
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(pigment,3))
  g.setIndex(idx);g.computeVertexNormals()
  const material=fx.prepare(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),0,'hedge')
  const mesh=new T.Mesh(g,material)
  mesh.receiveShadow=true
  mesh.name='林缘 · 根张、落叶和麦冬花序'
  world.add(mesh)
  return mesh
}

// Keep a single call per bed. Only the index order changes, never positions,
// normals or IDs used by collision. All triangles remain in the buffer for
// shadow and mirror cameras, even when looking away from a planted bed.
function plantingCells(mesh:T.Mesh){
  const g=mesh.geometry,index=g.index!,points=g.getAttribute('position')
  const bins=new Map<number,{bounds:T.Box3,ids:number[]}>(),p=new T.Vector3()
  for(let i=0;i<index.count;i+=3){
    p.fromBufferAttribute(points,index.getX(i))
    const key=Math.floor(p.x/6)+Math.floor(p.z/6)*128
    let cell=bins.get(key)
    if(!cell){cell={bounds:new T.Box3(),ids:[]};bins.set(key,cell)}
    for(let j=0;j<3;j++){
      const id=index.getX(i+j)
      cell.ids.push(id)
      cell.bounds.expandByPoint(p.fromBufferAttribute(points,id))
    }
  }
  const cells=Array.from(bins.values(),cell=>({
    bounds:cell.bounds.expandByScalar(.26),ids:Uint32Array.from(cell.ids),draw:true
  }))
  const order=index.array
  index.setUsage(T.DynamicDrawUsage)
  let visible=index.count,main:T.Camera
  const full=()=>g.setDrawRange(0,index.count)
  const restore=()=>g.setDrawRange(0,visible)
  mesh.onBeforeShadow=full
  mesh.onAfterShadow=restore
  mesh.onBeforeRender=(_r,_s,camera)=>{if(camera!==main)full()}
  mesh.onAfterRender=restore
  return (frustum:T.Frustum,camera:T.Camera)=>{
    main=camera
    let diff=false
    for(const cell of cells){
      const draw=frustum.intersectsBox(cell.bounds)
      if(draw!==cell.draw){diff=true;cell.draw=draw}
    }
    if(!diff)return
    visible=0
    let tail=index.count
    for(const cell of cells){
      if(cell.draw){order.set(cell.ids,visible);visible+=cell.ids.length}
      else{tail-=cell.ids.length;order.set(cell.ids,tail)}
    }
    index.needsUpdate=true
    restore()
  }
}

export function createMeadow(world:T.Scene,fx:Effects,campus:Campus){
  const bed=campus.targets.find(o=>o.name.startsWith('花境'))
  const clip=[plantingCells(understory(world,fx,campus))]
  if(bed)clip.push(plantingCells(bed))
  const frustum=new T.Frustum(),view=new T.Matrix4()
  const grass=plantMotion(fx.prepare(new T.MeshLambertMaterial({
    vertexColors:true,side:T.DoubleSide
  })),fx,'grass')
  const compile=grass.onBeforeCompile.bind(grass)
  grass.onBeforeCompile=(shader,renderer)=>{
    compile(shader,renderer)
    shader.vertexShader='varying vec2 bladeCoords;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nbladeCoords=uv;')
    shader.fragmentShader='varying vec2 bladeCoords;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        float veinWidth=max(.06,fwidth(bladeCoords.x));
        float bladeVein=1.-smoothstep(.03,.09+veinWidth,abs(bladeCoords.x));
        float veinFade=1.-smoothstep(.28,.92,veinWidth);
        diffuseColor.rgb*=1.+veinFade*(.22*bladeVein+.15*bladeCoords.x);
      `)
  }
  const mesh=new T.InstancedMesh(grassClump(),grass,capacity)
  mesh.name='近景草丛'
  mesh.castShadow=false;mesh.receiveShadow=true;mesh.frustumCulled=false
  mesh.visible=false
  mesh.setColorAt(0,new T.Color())
  const matrices=mesh.instanceMatrix.array,colors=mesh.instanceColor!.array
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.instanceColor!.setUsage(T.DynamicDrawUsage)
  world.add(mesh)
  let avenueReady=false
  let anchorX=Infinity,anchorZ=Infinity,open:ReturnType<typeof lawnMask>|undefined
  return (camera:T.PerspectiveCamera)=>{
    // The baked border came in two regularly spaced strips. Retain its
    // steel grates and aged soil, but let the curved grass take their place.
    if(!avenueReady&&world.environment){
      for(const obj of campus.targets){
        const mat=obj.material as T.MeshStandardMaterial
        if(mat.name==='Avenue / Sedge'||mat.name==='Avenue / Tip')obj.visible=false
        if(mat.name==='Avenue / Mulch')mat.color.setHex(0x8c7351)
      }
      avenueReady=true
    }
    camera.updateMatrixWorld()
    frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    for(const select of clip)select(frustum,camera)
    const {x,y,z}=camera.position
    if(y>7.87||fx.u.hologram.value>.99){
      mesh.visible=false
      return
    }
    const i0=Math.round(x/(pitch*9))*9,j0=Math.round(z/(pitch*9))*9
    if(i0!==anchorX||j0!==anchorZ){
      if(!open)open=lawnMask(campus)
      anchorX=i0;anchorZ=j0
      let count=0
      for(let j=j0-radius;j<=j0+radius;j++)for(let i=i0-radius;i<=i0+radius;i++){
        if((i-i0)**2+(j-j0)**2>radius*radius||!open(i,j))continue
        const hash=seedAt(i,j)
        if((hash&255)<14)continue
        const px=(i+.08+.84*((hash>>>8)&255)/255)*pitch
        const pz=(j+.08+.84*((hash>>>16)&255)/255)*pitch
        const value=(hash>>>24)/255
        const field=Math.sin(px*.78+Math.sin(pz*.81))*Math.sin(pz*1.18+px*.27)
        // Reuse the identity matrices allocated by InstancedMesh. Only a
        // yaw, non-uniform scale and translation vary from tuft to tuft.
        // Decouple azimuth and height. The high byte already sets growth.
        const t=(hash&65535)*(2*Math.PI/65536),c=Math.cos(t),s=Math.sin(t),k=count*16
        matrices[k]=c*(1+.218*value);matrices[k+2]=-s*(1+.218*value)
        matrices[k+5]=.54+.61*value+.19*field
        matrices[k+8]=s*(1+.18*field);matrices[k+10]=c*(1+.18*field)
        matrices[k+12]=px;matrices[k+13]=-.103;matrices[k+14]=pz
        const dry=.5+.5*Math.cos(px*.95+pz*.48+field*.67)
        colors[count*3]=.9+.17*field+.23*dry
        colors[count*3+1]=.90+.19*value+.13*field
        colors[count*3+2]=1.09-.23*dry+.11*value
        count++
      }
      mesh.count=count
      if(count){
        mesh.computeBoundingBox()
        mesh.boundingBox!.expandByScalar(.13) // gust and tip movement
      }
      for(const attr of [mesh.instanceMatrix,mesh.instanceColor!]){
        attr.clearUpdateRanges()
        attr.addUpdateRange(0,count*attr.itemSize)
        attr.needsUpdate=true
      }
    }
    mesh.visible=mesh.count>0&&frustum.intersectsBox(mesh.boundingBox!)
  }
}
