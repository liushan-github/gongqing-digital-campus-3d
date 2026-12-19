import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import type {Effects} from './materials'
import {paint,surface} from './surfaces'

type Solid = (x:number,z:number,w:number,d:number,h:number,id?:string)=>void
type Level = [y:number,halfWidth:number,rear:number,nose:number]

// Loft rounded horizontal sections. Extra rings keep the bumper lip, beltline
// and car roof distinct without the triangle cost of subdivision surfaces.
function shell(levels:Level[],radius:number){
  const positions:number[]=[],indices:number[]=[]
  for(const [y,w,a,b] of levels){
    const n=positions.length/3
    for(const [cx,cz,corner] of [[w-radius,b-radius,0],[w-radius,a+radius,1],[-w+radius,a+radius,2],[-w+radius,b-radius,3]]){
      for(let j=0;j<=3;j++){
        const angle=(corner+j/3)*Math.PI/2
        positions.push(cx+Math.sin(angle)*radius,y,cz+Math.cos(angle)*radius)
      }
    }
    if(n)for(let i=0;i<16;i++){
      const p=n+i,q=n+(i+1)%16
      indices.push(p-16,q-16,p,p,q-16,q)
    }
  }
  const top=positions.length/3-16
  for(let i=1;i<15;i++)indices.push(0,i+1,i,top,top+i,top+i+1)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setIndex(indices);geo.computeVertexNormals()
  return geo
}

export function buildStreet(world:T.Scene,fx:Effects,solid:Solid){
  const floors:{x:number,z:number,w:number,d:number,h:number}[]=[]
  const targets:T.Mesh[]=[]
  const parts:T.BufferGeometry[]=[],paving:T.BufferGeometry[]=[],labels:T.BufferGeometry[]=[]
  const boxShape=new T.BoxGeometry(),wheelShape=new T.CylinderGeometry(1,1,1,20)
  const local=new T.Object3D(),obj=new T.Object3D()
  const half=Math.PI/2,steel='#30434b',chalk='#efeade'
  function origin(x:number,y:number,z:number,angle=0){
    local.position.set(x,y,z);local.rotation.y=angle;local.updateMatrix()
  }
  function part(geo:T.BufferGeometry,tone:string,x=0,y=0,z=0,w=1,h=1,d=1,rx=0,ry=0,rz=0){
    obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(rx,ry,rz,'YXZ');obj.updateMatrix()
    geo.applyMatrix4(obj.matrix).applyMatrix4(local.matrix)
    geo.deleteAttribute('uv')
    const tint=new T.Color(tone),colors=new T.BufferAttribute(new Float32Array(3*geo.attributes.position.count),3)
    for(let i=0;i<colors.count;i++)colors.setXYZ(i,tint.r,tint.g,tint.b)
    geo.setAttribute('color',colors);parts.push(geo)
  }
  function box(c:string,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0){
    part(boxShape.clone(),c,x,y,z,w,h,d,rx,ry,rz)
  }
  // All facing offsets below are in the car's local frame, with +Z forward.
  function car(x:number,z:number,yaw:number,style:number){
    const paint=['#e2e1de','#284060','#909ea7','#96393a','#f3f1ea','#324344','#afa28d'][style%7]
    const suv=style%3===1,roof=suv?1.61:1.42,tail=suv?-1.54:-1.09
    origin(x,.052,z,yaw)
    part(shell([[.17,.77,-2.17,2.16],[.24,.87,-2.24,2.22],[.34,.89,-2.25,2.25]],.26),'#263139')
    part(shell([[.30,.86,-2.22,2.23],[.42,.90,-2.29,2.30],[.76,.91,-2.27,2.26],
      [.83,.90,-2.26,2.22],[.92,.85,-2.22,1.76],[.98,.82,-2.15,1.11]],.28),paint)
    part(shell([[.92,.867,-1.78,1.18],[1,.856,-1.71,1.10],[roof-.06,.715,tail-.08,.45],[roof,.70,tail,.36]],.21),'#253e4e')
    part(shell([[roof-.035,.737,tail-.05,.42],[roof+.035,.698,tail+.035,.34],[roof+.072,.53,tail+.17,.21]],.22),paint)
    if(suv)for(const s of [-1,1])box(steel,s*.58,roof+.085,-.62,.04,.055,1.41)
    // Sloped A/B/C pillars, mirrors, door hardware and front/rear lighting.
    for(const s of [-1,1]){
      for(const [a,b,w,c] of [[1.01,.31,.069,paint],[-.16,-.17,.075,'#151f29'],[-1.57,tail+.08,.16,paint]] as const){
        const dy=roof-.97
        box(c,.791*s,(roof+.97)/2,(a+b)/2,.047,Math.hypot(b-a,dy,.146),w,
          Math.atan2(b-a,Math.hypot(dy,.146)),0,Math.atan2(.146*s,dy))
      }
      box('#1e2b34',s*.884,1.029,.8,.17,.041,.065)
      box(paint,s*.998,1.066,.79,.16,.104,.122,0,-s*.18)
      box('#8399a4',s*.998,1.065,.724,.134,.075,.016,0,-s*.18)
      for(const door of [-1.26,-.012])box('#aeb5b7',s*.911,.767,door,.022,.039,.169)
      box('#b2c1bf',s*.899,.352,0,.02,.03,1.96)
      box('#e2f4fa',s*.608,.733,2.248,.442,.122,.056,.16,s*.20)
      box('#ca2831',s*.603,.778,-2.256,.473,.137,.06,0,-s*.18)
      box('#ffb869',s*.803,.746,2.201,.071,.08,.037,0,s*.28)
      for(const axle of [-1.425,1.425]){
        const disk=(c:string,off:number,r:number,w:number)=>part(wheelShape.clone(),c,s*off,.327,axle,r,w,r,0,0,half)
        disk('#12181e',.864,.373,.112)
        disk('#24292e',.865,.327,.203)
        disk('#a1abb4',.959,.216,.025)
        disk('#293039',.969,.183,.011)
        for(let i=0;i<4;i++)box('#c9ccce',s*.981,.327,axle,.013,.379,.038,i*Math.PI/4)
        disk('#8e999e',.984,.06,.016)
      }
    }
    box('#142128',0,.514,2.283,1.18,.234,.042)
    for(let i=0;i<3;i++)box('#5e7077',0,.45+i*.066,2.309,1.12,.012,.013)
    for(const s of [-1,1]){
      box(style%4===1?'#75ccb9':'#3d69a6',0,.582,s*(s>0?2.333:2.297),.432,.142,.036)
      box('#dddfda',0,.771,s*2.272,.081,.052,.021)
    }
    solid(x,z,Math.abs(Math.sin(yaw))>.5?4.64:2.12,Math.abs(Math.sin(yaw))>.5?2.12:4.64,roof+.15)
  }
  // Two through aisles connect to the surrounding streets. The lawn beneath
  // the paving sits at -0.1 m. Provide physical edges and walkable top faces.
  function pad(x:number,z:number,w:number,d:number,h=.052){
    floors.push({x,z,w,d,h})
    const plane=new T.PlaneGeometry(w,d).rotateX(-half).translate(x,h,z)
    const uv=plane.attributes.uv
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w/6,uv.getY(i)*d/6)
    paving.push(plane)
    origin(x,0,z)
    box('#828586',0,(h-.12)/2,0,w,h+.112,d)
  }
  pad(22.4,145.5,6.2,63)
  pad(16.55,137,5.5,30)
  pad(103.25,161.6,83.5,6.2)
  pad(82.5,155.75,27,5.5)
  function bays(x:number,z:number,yaw:number,count:number,gap:number,styles:number[]){
    for(let i=0;i<=count;i++){
      const at=(i-count/2)*gap
      origin(x,.052,z,yaw)
      box(chalk,at,.008,0,.079,.016,5.44)
      box(chalk,at,.009,2.67,.48,.018,.09)
      if(i===count)break
      const center=at+gap/2
      box(chalk,center,.008,-2.66,gap,.016,.08)
      box('#313438',center,.068,-2.015,1.62,.136,.16)
      for(const s of [-1,1])box('#edb951',center+.5*s,.07,-2.009,.28,.142,.165)
      const style=styles[i]
      if(style<0)continue
      car(x+center*Math.cos(yaw),z-center*Math.sin(yaw),yaw+(style%5===3?Math.PI:0),style)
    }
  }
  bays(16.55,137,half,10,3,[0,2,-1,1,4,3,-1,6,-1,5])
  bays(82.5,155.75,0,9,3,[9,-1,10,12,7,-1,11,8,13])
  function bench(x:number,z:number,side:number,lake=false){
    if(!lake)pad(x,z,1.45,2.47,.03)
    origin(x,lake?.032:.03,z,side*half)
    for(const s of [-1,1]){
      for(const dz of [-.19,.19])box(steel,.692*s,.218,dz,.065,.436,.064)
      box(steel,.692*s,.405,0,.072,.061,.56)
      box(steel,.692*s,.62,-.271,.046,.546,.05,-.15)
      box(steel,.852*s,.531,.12,.037,.25,.039)
      box(steel,.852*s,.65,-.074,.048,.043,.445)
      box(steel,.78*s,.413,.12,.19,.048,.041)
    }
    for(let i=0;i<5;i++)box(i%2?'#915c37':'#b97a4f',0,.462,i*.105-.21,1.86,.06,.091)
    for(let i=0;i<3;i++)box(i%2?'#a46740':'#ba8056',0,.581+i*.123,-.219-i*.018,1.86,.103,.044,-.15)
    solid(x,z,.68,1.86,.95)
  }
  for(const z of [40.7,68.5,95.5,128])bench(-56.52,z,-1,true)
  for(const z of [77,109,141,157])bench(-10.58,z,1)
  for(const z of [61,93,125,157])bench(10.58,z,-1)
  // Covered lakeside walk, joined into the existing furniture batch.
  origin(-58,0,82)
  for(const s of [-1,1]){
    box('#784632',s*2,3.04,0,.23,.3,110)
    box('#b16e46',s*2,2.86,0,.17,.07,110)
    box('#38464c',s*1.27,3.5,0,2.64,.115,110,0,0,-s*.235)
    box('#283742',s*2.52,3.16,0,.16,.15,110)
    for(let i=0;i<=20;i++){
      const z=5.4*i-54
      box('#83503d',s*2,1.52,z,.205,3.04,.205)
      box('#84817b',s*2,.23,z,.34,.45,.34)
      box('#ae724c',s*2,2.8,z,.32,.22,.45)
      box('#9a6343',s*1.7,2.62,z,.13,.96,.13,0,0,s*.74)
      solid(-58+s*2,82+z,.34,.34,3.19)
      if(s===1)box('#87543d',0,3,z,4.97,.185,.2)
    }
    for(let i=0;i<=200;i++)box('#91614a',s*1.26,3.38,-54.8+i*.548,2.55,.11,.078,0,0,-s*.235)
  }
  box('#324952',0,3.86,0,.25,.19,110)
  const directions=[['行政大楼','Administration','↑'],['图书馆','Library','↑'],['篮球场','Basketball Courts','←'],
    ['第一教学楼','Teaching Building','→'],['校内停车场','Parking','P'],['实验楼','Laboratories','→']]
  const atlas=paint(1024,256*directions.length,c=>{
    directions.forEach(([cn,en,arrow],i)=>{
      const y=i*256
      c.fillStyle='#10535a';c.fillRect(0,y,1024,256)
      c.fillStyle='#7be1c1';c.fillRect(0,y,15,256);c.fillRect(254,y+31,3,194)
      c.fillStyle='white';c.font='bold 166px sans-serif';c.textAlign='center';c.fillText(arrow,133,y+188)
      c.textAlign='left';c.font='bold 104px sans-serif';c.fillText(cn,304,y+137)
      c.font='49px sans-serif';c.fillStyle='#c5e3df';c.fillText(en,308,y+211)
    })
  })
  function wayfinder(x:number,z:number,rows:number[],angle=0){
    origin(x,0,z,angle)
    box(steel,0,1.29,0,.105,2.8,.105)
    box('#a3a49e',0,.065,0,.415,.34,.415)
    rows.forEach((row,i)=>{
      const y=2.51-i*.512
      box('#344e57',0,y,0,1.90,.484,.102)
      const face=new T.PlaneGeometry(1.85,.46).translate(0,y,.053).applyMatrix4(local.matrix)
      const uv=face.attributes.uv
      for(let j=0;j<uv.count;j++)uv.setY(j,1-(row+.01+.98*(1-uv.getY(j)))/directions.length)
      labels.push(face)
    })
    solid(x,z,Math.abs(angle)>1?.25:1.89,Math.abs(angle)>1?1.89:.25,2.8)
  }
  wayfinder(-10.68,173,[0,2,3])
  wayfinder(10.68,117,[0,1,3])
  wayfinder(-10.68,61,[0,2,5])
  wayfinder(18.5,117,[4],Math.PI)
  wayfinder(18.5,172,[4])
  wayfinder(65,156,[4],-half)
  function batch(name:string,geometries:T.BufferGeometry[],mat:T.MeshLambertMaterial,cast:boolean){
    const mesh=new T.Mesh(mergeGeometries(geometries),fx.prepare(mat))
    mesh.name=name;mesh.receiveShadow=true;mesh.castShadow=cast
    world.add(mesh);targets.push(mesh)
  }
  batch('校园停车与街具',parts,new T.MeshLambertMaterial({vertexColors:true}),true)
  batch('停车区路面',paving,new T.MeshLambertMaterial({map:surface('road',1)}),false)
  batch('校园导视',labels,new T.MeshLambertMaterial({map:atlas}),false)
  return {floors,targets}
}
