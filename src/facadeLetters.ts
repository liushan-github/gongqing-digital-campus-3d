import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {showSchoolMark} from './schoolMark'
import {facadeContours} from './facadeContours'
import {contours} from './youthLettering'
import type {Effects} from './materials'

// Sign-local XY is the elevation. The origin lies on the finished wall,
// and +Z points out of it. The Noto contours use 1000 units per em.
function glyph(char:string){
  const path=new T.ShapePath()
  for(const points of facadeContours[char]??contours[char]){
    path.moveTo(points[0],points[1])
    for(let i=2;i<points.length;i+=2)path.lineTo(points[i],points[i+1])
    path.currentPath!.closePath()
  }
  return path.toShapes(true)
}

function tint(g:T.BufferGeometry,color:number,metal=false){
  const geo=g.index?g.toNonIndexed():g
  const n=geo.attributes.normal,c=new T.Color(color)
  const rgb=new T.BufferAttribute(new Float32Array(n.count*3),3)
  for(let i=0;i<n.count;i++){
    const k=metal?(n.getZ(i)>.96?1:n.getZ(i)>.1?1.23:.41):1
    rgb.setXYZ(i,c.r*k,c.g*k,c.b*k)
  }
  return geo.setAttribute('color',rgb)
}

export function facadeLetters(world:T.Scene,fx:Effects){
  const meshes:T.Mesh[]=[]
  const enamel=fx.prepare(new T.MeshStandardMaterial({vertexColors:true,roughness:.36,metalness:.38}))
  const stone=fx.prepare(new T.MeshStandardMaterial({vertexColors:true,roughness:.9}))
  function batch(name:string,parts:T.BufferGeometry[],material:T.MeshStandardMaterial,cast=true){
    const mesh=new T.Mesh(mergeGeometries(parts,false),material)
    mesh.name=name
    mesh.castShadow=cast
    mesh.receiveShadow=true
    meshes.push(mesh)
    return mesh
  }

  // The exported west elevations repeat the same glazing bays as the east.
  // Cover the outer two bays and the grille, leaving the inner stair windows.
  const panels:T.BufferGeometry[]=[]
  for(const z of [61,123]){
    panels.push(tint(new T.BoxGeometry(.96,20.82,11.9).translate(62.49,10.41,z),0xe8e8e4))
    panels.push(tint(new T.BoxGeometry(1.04,.095,11.98).translate(62.48,20.86,z),0xb3babd))
    for(let j=1;j<=10;j++){
      panels.push(tint(new T.BoxGeometry(.014,.025,11.9).translate(62.008,j*2,z),0xbfc4c4))
    }
  }
  world.add(batch('第一教学楼 · 西端墙',panels,stone))

  function sign(word:string,x:number,y:number,z:number,em:number,pitch:number,color:number,vertical=false,west=false){
    const close:T.BufferGeometry[]=[],far:T.BufferGeometry[]=[]
    for(const [i,char] of [...word].entries()){
      const shapes=glyph(char)
      const offset=(i-(word.length-1)/2)*pitch
      const u=vertical?0:offset,v=vertical?-offset:0
      const scale=em/1000
      const relief=new T.ExtrudeGeometry(shapes,{
        depth:68,steps:1,bevelEnabled:true,bevelSegments:1,bevelSize:3,bevelThickness:4
      })
      // Keep the back slightly inside the wall even after GLB quantization.
      relief.translate(-500,-380,-3).scale(scale,scale,scale).translate(u,v,0)
      close.push(tint(relief,color,true))
      const face=new T.ShapeGeometry(shapes).translate(-500,-380,0).scale(scale,scale,1)
      // Short contact shadow behind each stroke also works without shadow maps.
      close.push(tint(face.clone().translate(u+.022*em,v-.032*em,.013),west?0x806769:0x786547))
      far.push(tint(face.translate(u,v,.069*em),color))
    }
    const lod=new T.LOD()
    lod.name=word
    lod.position.set(x,y,z)
    if(west)lod.rotation.y=-Math.PI/2
    lod.addLevel(batch(word+' · 立体金属字',close,enamel),0)
    lod.addLevel(batch(word+' · 远景字面',far,enamel,false),65*em,.08)
    lod.addLevel(new T.Group(),300*em,.08)
    world.add(lod)
  }

  // Wall planes measured on the compressed campus.glb (metres).
  sign('做学生满意的教师',62.01,11.92,61.54,1.47,1.87,0xb8202d,true,true)
  sign('办人民满意的教育',62.01,11.92,122.46,1.47,1.87,0xb8202d,true,true)
  sign('第一教学楼',101,5.37,129.491,1.42,1.92,0xc99649)
  sign('实验楼',105,5.37,15.4933,1.42,1.92,0xc99649)
  sign('图书馆',-4.8,12.35,-98.1597,2.03,3.54,0xf5c46b,true)
  if(showSchoolMark)sign('行政大楼',0,9.08,18.9968,1.42,2.62,0xa87b47)
  else sign('行政大楼',0,28.45,.59,3.28,4,0xc22624)
  return meshes
}
