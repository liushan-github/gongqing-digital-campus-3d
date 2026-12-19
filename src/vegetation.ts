import * as T from 'three'
import type {buildCampus} from './campus'
import type {Effects} from './materials'
import {plantMotion} from './botany'

type Campus=ReturnType<typeof buildCampus>
const pitch=.24
const radius=65
// Only the circle inside the scan window is ever populated. Include half a
// cell around its boundary to put an upper bound on instance-buffer storage.
const capacity=Math.ceil(Math.PI*(radius+Math.SQRT1_2)**2)

// Rasterise the layout once, at one sample per tuft. A conservative footprint
// protects footways, planting beds and court surfaces including their borders.
// This mask lives on the CPU, with no readbacks or per-frame scene raycasts.
function lawnMask(campus:Campus){
  const ox=960,oz=1120,width=1920,depth=2112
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
    const a=j*2.39996,dx=Math.sin(a),dz=Math.cos(a),lean=.031+.012*j
    const height=[.198,.167,.138,.152,.11,.122][j]
    const start=pos.length/3
    function edge(t:number,side:number,tone:number){
      const off=.008+.008*j+lean*t*t,twist=.48*t*(j%2?1:-1)
      const sx=Math.cos(a+twist),sz=-Math.sin(a+twist)
      pos.push(dx*off+sx*side,t*height,dz*off+sz*side)
      const bend=.29+.34*t
      normals.push(dx*bend,Math.sqrt(1-bend*bend),dz*bend)
      vein.push(Math.sign(side),t)
      c.setHex(tone);colors.push(c.r,c.g,c.b)
    }
    edge(0,-.006,0x28381b);edge(0,.006,0x28381b)
    // Short undergrowth needs only a silhouette. Spend detail on taller leaves.
    if(j>=4){
      edge(1,0,j===5?0x96a552:0x729047)
      indices.push(start,start+2,start+1)
      continue
    }
    edge(.58,-.009,0x637b36);edge(.58,.009,0x748940)
    edge(1,0,j===1?0xb0af63:0x8fa64c)
    for(const i of [0,2,1,1,2,3,2,4,3])indices.push(start+i)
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

export function createMeadow(world:T.Scene,fx:Effects,campus:Campus){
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
  let anchorX=Infinity,anchorZ=Infinity,open:ReturnType<typeof lawnMask>|undefined
  return (camera:T.PerspectiveCamera)=>{
    const {x,y,z}=camera.position
    if(y>13.3||fx.u.hologram.value>.99){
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
        if((hash&255)<43)continue
        const px=(i+.08+.84*((hash>>>8)&255)/255)*pitch
        const pz=(j+.08+.84*((hash>>>16)&255)/255)*pitch
        const value=(hash>>>24)/255
        const field=Math.sin(px*.78+Math.sin(pz*.81))*Math.sin(pz*1.18+px*.27)
        // Reuse the identity matrices allocated by InstancedMesh. Only a
        // yaw, non-uniform scale and translation vary from tuft to tuft.
        // Decouple azimuth and height. The high byte already sets growth.
        const t=(hash&65535)*(2*Math.PI/65536),c=Math.cos(t),s=Math.sin(t),k=count*16
        matrices[k]=c*(1+.218*value);matrices[k+2]=-s*(1+.218*value)
        matrices[k+5]=.59+.52*value+.17*field
        matrices[k+8]=s*(1+.18*field);matrices[k+10]=c*(1+.18*field)
        matrices[k+12]=px;matrices[k+13]=-.106;matrices[k+14]=pz
        const dry=.5+.5*Math.cos(px*.95+pz*.48+field*.67)
        colors[count*3]=.79+.24*field+.25*dry
        colors[count*3+1]=.90+.19*value+.13*field
        colors[count*3+2]=1.09-.23*dry+.11*value
        count++
      }
      mesh.count=count
      for(const attr of [mesh.instanceMatrix,mesh.instanceColor!]){
        attr.clearUpdateRanges()
        attr.addUpdateRange(0,count*attr.itemSize)
        attr.needsUpdate=true
      }
    }
    mesh.visible=mesh.count>0
  }
}
