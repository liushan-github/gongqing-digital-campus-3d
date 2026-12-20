import {site} from './memorialSite'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {contours} from './youthLettering'
import type {Effects} from './materials'

// Local XY is the elevation of the sculpture. Each layer has its own depth,
// including the reverse side seen when approaching from the garden.
type XY=[number,number]
const {sin,cos,PI,sqrt}=Math
function outline(points:XY[]){
  const path=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)))
  path.closePath()
  return path
}
function disc(r:number,hole=0){
  const shape=new T.Shape()
  shape.absarc(0,0,r,0,2*PI,false)
  if(hole){
    const path=new T.Path()
    path.absarc(0,0,hole,0,2*PI,true)
    shape.holes.push(path)
  }
  return shape
}
function plate(path:T.Shape|T.Shape[],depth:number,bevel=.006,segments=6){
  return new T.ExtrudeGeometry(path,{depth,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel,
    bevelSegments:1,curveSegments:segments,steps:1})
}
function letter(char:string,size:number){
  const path=new T.ShapePath()
  for(const points of contours[char]){
    path.moveTo(points[0],points[1])
    for(let i=2;i<points.length;i+=2)path.lineTo(points[i],points[i+1])
    path.currentPath!.closePath()
  }
  const geo=plate(path.toShapes(true),.029,0)
  geo.computeBoundingBox()
  const b=geo.boundingBox!
  return geo.translate(-(b.max.x+b.min.x)/2,-(b.max.y+b.min.y)/2,0).scale(size/1000,size/1000,1)
}
export function youthMemorial(world:T.Scene,fx:Effects){
  const red=0xc30519,edge=0x92101b,gold=0xffcc45,brass=0xc68e37,foil=0xffda58
  const main:T.BufferGeometry[]=[],detail:T.BufferGeometry[]=[],base:T.BufferGeometry[]=[]
  function part(g:T.BufferGeometry,color:number,x:number,y:number,z:number,list=main){
    const geo=g.index?g.toNonIndexed():g
    geo.translate(x,y,z)
    const n=geo.attributes.position.count,tint=new T.Color(color)
    const colors=new T.BufferAttribute(new Float32Array(n*3),3)
    for(let i=0;i<n;i++){
      const face=geo.attributes.normal.getZ(i)
      const k=face>.97?1:face<-.97?.81:.68
      colors.setXYZ(i,tint.r*k,tint.g*k,tint.b*k)
    }
    geo.setAttribute('color',colors)
    list.push(geo)
  }
  function rail(x:number,y:number,u:number,v:number,w:number,d:number,z:number,c=brass,list=main){
    const length=Math.hypot(u-x,v-y)
    part(new T.BoxGeometry(length,w,d).rotateZ(Math.atan2(v-y,u-x)),c,(x+u)/2,(y+v)/2,z,list)
  }
  function label(word:string,x:number,y:number,step:number,h:number,z:number){
    for(const [i,c] of [...word].entries()){
      const left=x+(i-(word.length-1)/2)*step
      part(letter(c,h),foil,left,y,z,detail)
    }
  }

  // Recessed foot, stone cladding in individual slabs and a slightly
  // overhanging cap with a bevel on its rain edge.
  part(new T.BoxGeometry(9.59,.24,1.17),0x221618,0,.035,0,base)
  for(let i=0;i<5;i++){
    part(new T.BoxGeometry(1.947,.515,1.235),i%2?0x502121:0x492121,(i-2)*1.953,.39,0,base)
  }
  part(plate(outline([[-4.93,.646],[4.93,.646],[4.93,.708],[-4.93,.708]]),1.32,.009),0x602e2b,0,0,-.66,base)

  // Bent channel sections and the narrow radial braces behind the vertical
  // brass grille. The central rim passes in front of both outer rims.
  for(const side of [-1,0,1]){
    const x=side*3.1,r=side?1.55:2.07,y=r+.704,w=side?.126:.194,z=side?-.124:.073
    part(plate(disc(r,r-w),.208,.012,52),red,x,y,z)
    part(plate(disc(r-.026,r-w+.024),.105,.006,48),edge,x,y,z-.109)
    const inner=r-w+.012
    for(let k=-3;k<=3;k++){
      const offset=k*(side?.157:.19),h=sqrt(inner**2-offset**2)
      rail(x+offset,y-h,x+offset,y+h,.072,.084,z-.042,k%2?0xd79f42:0xe0ad55)
    }
    for(const s of [-1,1]){
      const start=side?.47:.57
      for(let i=-3;i<=3;i++){
        const a=i*.353
        rail(x+s*start,y+sin(a)*.71,x+s*cos(a)*inner,y+sin(a)*inner,.059,.072,z-.061)
      }
    }
    rail(x-.28,.721,x+.28,.721,.036,.29,z+.057,edge)
  }

  // The clenched hand is cut in separate reliefs, leaving narrow cut lines at
  // each knuckle. Draw it on the same grid as the left medallion.
  const hand=(points:XY[],depth=.143,c=gold)=>{
    const path=outline(points.map(([x,y])=>[(x-259)*.023-3.1,2.254+(231-y)*.023]))
    part(plate(path,.065,.005),c,0,0,depth)
  }
  hand([[239,247],[241,287],[250,292],[272,291],[272,263],[277,253],[280,225],[265,212],[249,215],[234,224],[234,241]],.092,0xad7523)
  hand([[239,246],[241,288],[254,292],[272,291],[270,265],[277,255],[263,258],[257,269],[249,271],[245,259]])
  hand([[231,224],[237,219],[248,228],[261,239],[260,246],[255,249],[245,243],[234,242]])
  hand([[238,217],[245,212],[255,216],[270,229],[270,241],[264,244],[260,237],[246,225]])
  hand([[249,210],[255,207],[268,213],[277,222],[278,237],[272,239],[271,227],[259,217]])
  hand([[260,208],[266,207],[281,218],[282,232],[279,235],[278,220]])
  hand([[234,244],[245,245],[257,252],[263,247],[278,242],[278,248],[266,254],[259,261],[256,269],[247,268],[241,259]],.179)
  hand([[264,258],[269,255],[266,275],[263,281],[261,267]],.171)
  part(plate(disc(.163,.105),.067,.006,16),gold,-2.44,2.211,.118)

  // Right-hand group: heads, sleeves, hands, flared coat hems and splayed
  // legs are extruded separately from the curved ground line.
  const crest=new T.Shape()
  crest.moveTo(-1.03,-.97)
  crest.quadraticCurveTo(0,-1.93,1.04,-.97)
  crest.bezierCurveTo(.38,-.95,.08,-.74,-1.03,-.97)
  part(plate(crest,.06,.005),gold,3.1,2.254,.128)
  for(let i=0;i<7;i++){
    const x=2.29+i*.274,y=1.32+.026*sin(i*2.9),h=[.78,.95,.87,1.01,.84,.94,.76][i],z=.135+.039*(i%2)
    const lean=(i-3)*.024
    function figure(points:XY[]){
      part(plate(outline(points.map(([u,v])=>[x+u+lean*v,y+h*v])),.038,.002),gold,0,0,z)
    }
    part(plate(disc(.071),.039,.002,8),gold,x+lean*.892,y+.89*h,z)
    figure([[-.16,0],[-.08,.39],[-.103,.73],[-.035,.78],[-.027,.84],[.03,.84],[.042,.78],[.109,.72],
      [.071,.47],[.155,.01],[.083,0],[.004,.355],[-.092,0]])
    for(const s of [-1,1]){
      const up=(i===3||s===(i<3?-1:1))&&i!==1
      const u=x+lean*.72+.074*s,v=y+h*.71,dx=up?.114:.087
      rail(u,v,u+s*dx,v+(up?.142:-.105),.066,.04,z+.018,gold)
      rail(u+s*dx,v+(up?.142:-.105),u+s*(dx+.058),v+(up?.31:-.201),.053,.04,z+.018,gold)
    }
  }

  const ribbon=new T.Shape()
  ribbon.moveTo(-1.824,3.687)
  ribbon.bezierCurveTo(-1.15,4.107,-.76,3.52,-.138,3.65)
  ribbon.bezierCurveTo(.42,3.772,.573,3.161,1.25,3.508)
  ribbon.quadraticCurveTo(1.608,3.649,1.854,3.487)
  ribbon.lineTo(1.854,1.79)
  ribbon.bezierCurveTo(1.296,1.464,1.195,2.135,.594,1.766)
  ribbon.bezierCurveTo(-.232,1.337,-.841,2.469,-1.824,1.918)
  ribbon.closePath()
  part(plate(ribbon,.121,.013),red,0,0,.31)
  label('不负青春',-.766,3.317,.437,.426,.442)
  label('不负韶华',.027,2.817,.431,.429,.442)
  label('不负时代',.59,2.268,.424,.414,.442)
  rail(-1.341,2.264,-.449,2.264,.038,.028,.455,foil,detail)
  rail(-1.014,2.197,-.449,2.197,.019,.028,.455,foil,detail)
  for(let i=0;i<3;i++){
    const bird=outline([[-.13,.068],[-.035,.054],[0,.018],[.115,.099],[.075,.028],[.01,-.041],[-.023,-.024]])
    part(plate(bird,.019,0).rotateZ(i*.32-.62),foil,1.24+i*.18,3.328-i*.183,.445,detail)
  }

  for(const [i,name] of ['爱国','进步','民主','科学'].entries()){
    const x=(i-1.5)*1.082,y=1.227
    part(plate(disc(.519),.244,.008,28),edge,x,y,.196)
    part(plate(disc(.491),.059,.005,26),red,x,y,.432)
    part(plate(disc(.509,.482),.029,.004,28),brass,x,y,.477)
    part(plate(disc(.392,.378),.014,.002,24),gold,x,y,.491,detail)
    for(let j=0;j<44;j++){
      const a=(j+.5)*PI/22,angle=a+(j<22?.81:-.81)
      const sprig=outline([[-.047,0],[0,-.02],[.047,0],[.006,.021]])
      part(plate(sprig,.013,0).rotateZ(-angle),gold,x+.435*sin(a),y-.435*cos(a),.493,detail)
    }
    label(name,x,y,.259,.262,.496)
  }

  // Keep path outlines out of distant draws. The remaining elevation
  // stays visible throughout orbit mode and in the reflection pass.
  function batch(name:string,list:T.BufferGeometry[],roughness:number,metalness:number){
    const geometry=mergeGeometries(list,false)
    const mat=fx.prepare(new T.MeshStandardMaterial({vertexColors:true,roughness,metalness}))
    const mesh=new T.Mesh(geometry,mat)
    mesh.name=name;mesh.castShadow=true;mesh.receiveShadow=true
    return mesh
  }
  const body=batch('五四主题雕塑 · 烤漆与黄铜',main,.346,.34)
  const stone=batch('五四主题雕塑 · 石材基座',base,.49,.04)
  const type=batch('五四主题雕塑 · 立体金字',detail,.314,.42)
  const assembly=new T.Group()
  assembly.position.set(site.x,0,site.z)
  assembly.rotation.y=-site.angle
  const lod=new T.LOD()
  lod.addLevel(type,0)
  lod.addLevel(new T.Group(),64,.08)
  assembly.add(body,stone,lod)
  world.add(assembly)
  return [body,stone,type]
}
