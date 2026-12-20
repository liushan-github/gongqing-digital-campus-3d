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

type Triple=[number,number,number]

// Six broad faces, 12 eased edges and eight mitres. One axial normal per
// face corner keeps the board planar and gives the bevel a soft highlight.
function edgeTopology(){
  const indices:number[]=[],points:T.Vector3[]=[]
  for(let n=0;n<8;n++)for(let k=0;k<3;k++){
    const p=new T.Vector3()
    for(let j=0;j<3;j++)p.setComponent(j,(n>>j&1?1:-1)*(k===j?1:.82))
    points.push(p)
  }
  function tri(a:number,b:number,c:number){
    const p=points[a],cross=points[b].clone().sub(p).cross(points[c].clone().sub(p))
    if(cross.dot(p)>0)indices.push(a,b,c)
    else indices.push(a,c,b)
  }
  function quad(a:number,b:number,c:number,d:number){tri(a,b,c);tri(a,c,d)}
  for(let n=0;n<8;n++){
    tri(n*3,n*3+1,n*3+2)
    for(let i=0;i<3;i++){
      const j=(i+1)%3,k=(i+2)%3
      if(!(n>>i&1)){
        const m=n|(1<<i)
        quad(n*3+j,n*3+k,m*3+k,m*3+j)
      }
      if((n|(1<<i))===(1<<i))
        quad(n*3+i,(n|(1<<j))*3+i,(n|(1<<j)|(1<<k))*3+i,(n|(1<<k))*3+i)
    }
  }
  return new T.Uint16BufferAttribute(indices,1)
}
const edgeIndex=edgeTopology()
function milled(w:number,h:number,d:number,round:number,grain?:number){
  const p=new Float32Array(72),normals=new Float32Array(72),uv=new Float32Array(48)
  const radii=[w*.5,h*.5,d*.5],b=Math.min(round,.45*Math.min(w,h,d))
  const axis=radii.indexOf(Math.max(...radii)),side=(axis+1)%3,end=(axis+2)%3
  for(let n=0;n<8;n++)for(let k=0;k<3;k++){
    const vertex=n*3+k,q=vertex*3
    for(let j=0;j<3;j++){
      const sign=n>>j&1?1:-1
      p[q+j]=sign*(radii[j]-(k===j?0:b))
      if(k===j)normals[q+j]=sign
    }
    if(grain!==undefined){
      uv[2*vertex]=(p[q+axis]+(k===axis?p[q+side]:0))/1.73+grain
      uv[2*vertex+1]=(p[q+side]+p[q+end])/.34+grain*.613
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(p,3))
  g.setAttribute('normal',new T.BufferAttribute(normals,3))
  if(grain!==undefined)g.setAttribute('uv',new T.BufferAttribute(uv,2))
  return g.setIndex(edgeIndex)
}

function cedar(){
  const map=paint(1024,256,c=>{
    const data=c.createImageData(1024,256)
    const phase=Math.PI*2
    let seed=10087
    for(let y=0;y<256;y++)for(let x=0;x<1024;x++){
      const a=phase*x/1024,b=phase*y/256
      const scan=b+.07*Math.sin(a+.22*Math.cos(b*3))+.028*Math.cos(a*3-b)
      const growth=Math.sin(scan*8+.63*Math.sin(a+scan*2))
      const fine=Math.cos(scan*43+Math.sin(a*2+scan*5)*1.7)
      seed=Math.imul(seed,1664525)+1013904223>>>0
      const grain=225+growth*12+fine*7-21*Math.pow(Math.max(0,fine),8)+(seed/4294967296-.5)*25
      const i=4*(y*1024+x)
      data.data[i]=grain+6;data.data[i+1]=grain;data.data[i+2]=grain-5;data.data[i+3]=255
    }
    c.putImageData(data,0,0)
    c.strokeStyle='#5c34295c';c.lineWidth=1.4
    for(const [x,y] of [[138,118],[681,56],[856,205]]){
      for(const r of [3,6,10,14]){
        c.beginPath();c.ellipse(x,y,r*3.7,r,.015,0,2*Math.PI);c.stroke()
      }
    }
  })
  map.wrapS=map.wrapT=T.RepeatWrapping
  return map
}

export function buildStreet(world:T.Scene,fx:Effects,solid:Solid){
  const floors:{x:number,z:number,w:number,d:number,h:number}[]=[]
  const targets:T.Mesh[]=[]
  const parts:T.BufferGeometry[]=[],paving:T.BufferGeometry[]=[],labels:T.BufferGeometry[]=[]
  const local=new T.Object3D(),obj=new T.Object3D()
  const half=Math.PI/2,steel='#30434b',chalk='#efeade'
  function origin(x:number,y:number,z:number,angle=0){
    local.position.set(x,y,z);local.rotation.y=angle;local.updateMatrix()
  }
  function part(geo:T.BufferGeometry,tone:string,x=0,y=0,z=0,w=1,h=1,d=1,rx=0,ry=0,rz=0,batch=parts){
    obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(rx,ry,rz,'YXZ');obj.updateMatrix()
    geo.applyMatrix4(obj.matrix).applyMatrix4(local.matrix)
    if(batch===parts)geo.deleteAttribute('uv')
    const tint=new T.Color(tone),colors=new T.BufferAttribute(new Float32Array(3*geo.attributes.position.count),3)
    for(let i=0;i<colors.count;i++)colors.setXYZ(i,tint.r,tint.g,tint.b)
    geo.setAttribute('color',colors);batch.push(geo)
  }
  const boards:T.BufferGeometry[]=[]
  const fittings=new Map<string,{g:T.BufferGeometry,matrices:T.Matrix4[],colors:T.Color[]}>()
  // Turned profiles are instanced by shape across cars, seats and columns.
  function fitting(key:string,shape:()=>T.BufferGeometry,c:string,x:number,y:number,z:number,w=1,h=1,d=1,rx=0,ry=0,rz=0){
    if(!fittings.has(key))fittings.set(key,{g:shape(),matrices:[],colors:[]})
    const b=fittings.get(key)!
    obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(rx,ry,rz,'YXZ');obj.updateMatrix()
    b.matrices.push(new T.Matrix4().multiplyMatrices(local.matrix,obj.matrix))
    b.colors.push(new T.Color(c))
  }
  const turned=(profile:number[][],n=12)=>new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),n)
  function bolt(x:number,y:number,z:number,r=.012,rx=0,rz=0,c='#b2aba0'){
    fitting('不锈钢沉头螺栓',()=>turned([[1,0],[.71,.37],[.58,.47],[.18,.47]],6),c,x,y,z,r,r,r,rx,0,rz)
  }
  function wood(c:string,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0){
    const g=milled(w,h,d,.009,boards.length*.257)
    part(g,c,x,y,z,1,1,1,rx,ry,rz,boards)
  }
  function box(c:string,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0){
    part(milled(w,h,d,Math.min(.015,.22*Math.min(w,h,d))),c,x,y,z,1,1,1,rx,ry,rz)
  }
  function rail(c:string,r:number,path:Triple[]){
    const curve=new T.CatmullRomCurve3(path.map(([x,y,z])=>new T.Vector3(x,y,z)))
    part(new T.TubeGeometry(curve,9,r,6,false),c)
  }
  function wheel(){
    const components:T.BufferGeometry[]=[]
    function section(g:T.BufferGeometry,c:string){
      const colors=new Float32Array(g.attributes.position.count*3),tint=new T.Color(c)
      for(let i=0;i<colors.length;i+=3)tint.toArray(colors,i)
      components.push(g.deleteAttribute('uv').setAttribute('color',new T.BufferAttribute(colors,3)))
    }
    section(turned([[.21,-.09],[.303,-.088],[.327,-.052],[.327,.055],[.298,.09],[.226,.103],[.203,.088]],16),'#252a2c')
    section(turned([[.212,.079],[.207,.111],[.184,.111],[.171,.087],[0,.087]],16),'#657376')
    section(turned([[.062,.095],[.06,.125],[0,.125]],10),'#bdc4c1')
    for(let i=0;i<5;i++){
      const a=i*Math.PI*.4
      const spoke=milled(.165,.024,.042,.005).rotateY(a+.13)
      section(spoke.translate(.116*Math.cos(a),.114,-.116*Math.sin(a)),'#c2cacc')
    }
    return mergeGeometries(components)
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
      for(const axle of [-1.425,1.425])fitting('五辐轮毂与轮胎',wheel,'#ffffff',s*.87,.327,axle,1,1,1,0,0,-s*half)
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
    // Vertical fascia only. A second horizontal cap here used to shimmer
    // through the asphalt while the orbit camera was moving.
    for(const s of [-1,1]){
      part(new T.PlaneGeometry(w,h+.12),'#80837d',0,(h-.12)/2,s*d*.5,1,1,1,0,s===1?0:Math.PI)
      part(new T.PlaneGeometry(d,h+.12),'#80837d',s*w*.5,(h-.12)/2,0,1,1,1,0,s*half)
    }
  }
  pad(22.4,145.5,6.2,63)
  pad(16.55,137,5.5,30)
  pad(103.25,161.6,83.5,6.2)
  pad(82.5,155.75,27,5.5)
  function bays(x:number,z:number,yaw:number,count:number,gap:number,styles:number[]){
    for(let i=0;i<=count;i++){
      const at=(i-count/2)*gap
      origin(x,.052,z,yaw)
      box(chalk,at,.002,0,.079,.006,5.27)
      box(chalk,at,.002,2.68,.48,.006,.087)
      if(i===count)break
      const center=at+gap/2
      box(chalk,center,.002,-2.68,gap-.004,.006,.083)
      // Low chamfered stop with separate reflective bands and anchor heads.
      for(const s of [-1,1]){
        box('#edb951',center+.50*s,.058,-2.015,.28,.119,.185)
        box('#313438',center+.725*s,.054,-2.015,.17,.111,.175)
        bolt(center+.714*s,.108,-2.015,.017)
      }
      box('#313438',center,.054,-2.015,.72,.111,.175)
      const style=styles[i]
      if(style<0)continue
      car(x+center*Math.cos(yaw),z-center*Math.sin(yaw),yaw+(style%5===3?Math.PI:0),style)
    }
  }
  bays(16.55,137,half,10,3,[0,2,-1,1,4,3,-1,6,-1,5])
  bays(82.5,155.75,0,9,3,[9,-1,10,12,7,-1,11,8,13])
  function bench(x:number,z:number,side:number,lake=false){
    if(!lake)pad(x,z,1.775,2.47,.03)
    origin(x,lake?.032:.03,z,side*half)
    for(const s of [-1,1]){
      const u=.692*s,arm=.852*s
      for(const dz of [-.19,.19]){
        box('#243a3d',u,.022,dz,.112,.044,.122)
        bolt(u,.044,dz+Math.sign(dz)*.039,.011)
      }
      rail(steel,.034,[[u,.024,-.19],[u,.34,-.17],[u,.399,-.105],[u,.399,.105],[u,.34,.17],[u,.024,.19]])
      box(steel,u,.405,0,.072,.061,.56)
      rail(steel,.027,[[u,.376,-.125],[u,.42,-.261],[u,.536,-.275],[u,.91,-.329]])
      rail(steel,.021,[[u,.399,.158],[arm,.432,.158],[arm,.59,.15],[arm,.643,.107],[arm,.643,-.21],[u,.656,-.301]])
      wood('#96603d',arm,.68,-.047,.083,.04,.369)
      for(const dz of [-.176,.08])bolt(arm,.699,dz,.008)
      for(let i=0;i<5;i++)bolt(u,.491,i*.105-.21,.011)
      for(let i=0;i<3;i++)bolt(u,.584+i*.123,-.199-i*.018,.012,half-.15)
    }
    for(let i=0;i<5;i++)wood(i%2?'#b67949':'#ca8a57',0,.462,i*.105-.21,1.86,.06,.091)
    for(let i=0;i<3;i++)wood(i%2?'#ac6840':'#c68952',0,.581+i*.123,-.219-i*.018,1.86,.103,.044,-.15)
    solid(x,z,.68,1.86,.95)
  }
  for(const z of [40.7,68.5,95.5,128])bench(-56.52,z,-1,true)
  for(const z of [77,109,141,157])bench(-10.58,z,1)
  for(const z of [61,93,125,157])bench(10.58,z,-1)
  // Stone drum bases and capitals interlock with the timber uprights. The
  // highest tile stays within the 3.96 m obstruction used by the camera.
  origin(-58,0,82)
  for(const s of [-1,1]){
    wood('#8a5036',s*2,3.04,0,.23,.3,110)
    wood('#b97946',s*2,2.86,0,.17,.07,110)
    box('#3f5259',s*1.27,3.5,0,2.59,.115,110,0,0,-s*.235)
    box('#2c3d42',s*2.52,3.16,0,.128,.15,110)
    for(let i=0;i<=20;i++){
      const z=5.4*i-54
      fitting('青石柱础',()=>turned([[.167,.026],[.167,.091],[.143,.115],[.146,.147],[.126,.181],[.122,.314],[.15,.369],[.15,.395],[.108,.427],[0,.427]],10),'#8e8c83',s*2,0,z)
      fitting('漆木廊柱',()=>turned([[.108,.416],[.108,.49],[.103,.55],[.099,2.57],[.105,2.72],[.122,2.828]],16),'#83442e',s*2,0,z)
      for(const height of [.448,2.61]){
        fitting('柱箍',()=>turned([[.104,0],[.115,.008],[.115,.025],[.106,.036]],12),'#493d33',s*2,height,z)
      }
      wood('#a8673f',s*2,2.79,z,.32,.196,.438)
      wood('#a96a3d',s*1.7,2.62,z,.13,.96,.13,0,0,s*.74)
      for(const a of [-1,1]){
        bolt(s*1.73,2.65,z+a*.062,.024,a*half,0,'#c39d64')
        bolt(s*2,2.79,z+a*.216,.026,a*half,0,'#704128')
      }
      solid(-58+s*2,82+z,.34,.34,3.19)
      if(s===1)wood('#87543d',0,3,z,4.97,.185,.2)
    }
    for(let i=0;i<=200;i++){
      const z=-54.8+i*.548
      fitting('廊檐木椽',()=>milled(2.54,.11,.078,.009),'#875336',s*1.26,3.38,z,1,1,1,0,0,-s*.235)
    }
  }
  box('#324952',0,3.86,0,.25,.19,110)
  // Slots and curbs replace their road footprint through visiblePaving.
  // The walkable level is the actual crown height, never an offset decal.
  function grate(x:number,z:number,h:number,sideways=false){
    const width=.344,length=.744
    floors.push({x,z,w:sideways?length:width,d:sideways?width:length,h})
    origin(x,h,z,sideways?half:0)
    for(const s of [-1,1]){
      box('#48514f',s*(width-.039)/2,-.031,0,.039,.062,length)
      box('#454b4b',0,-.031,s*(length-.044)/2,width-.078,.062,.044)
      for(const a of [-1,1])bolt(s*.151,-.001,a*.334,.008,0,0,'#a59374')
    }
    // The gaps reveal a recessed channel, not an overlaid black pattern.
    box('#161f22',0,-.070,0,width,.018,length)
    box('#39403f',0,-.033,0,.019,.046,length-.088)
    for(let i=0;i<14;i++){
      fitting('铸铁雨水箅条',()=>milled(width-.078,.047,.026,.004),
        i%5===0?'#555550':'#535a58',0,-.0235,(i-6.5)*.046)
    }
  }
  for(const s of [-1,1]){
    for(const z of [50,72,94,120,142,165])grate(7.29*s,z,.047)
    for(const z of [134.7,147.5])grate(101+s*4.14,z,.035,true)
  }
  // A shallow sawn granite edge with dropped joints, interrupted at both
  // crossings. Its inside edge is flush with the adjacent 47 mm road level.
  function kerb(s:number,z0:number,z1:number){
    const x=s*8.092
    floors.push({x,z:(z0+z1)/2,w:.184,d:z1-z0,h:.047})
    const pos:number[]=[],indices:number[]=[]
    const width=[-.092,-.092,-.078,.074,.092,.092]
    const level=[.024,.038,.047,.047,.043,.025]
    let row=0
    function edge(z:number,drop:number){
      for(let k=0;k<6;k++){
        const i=pos.length/3
        pos.push(x+width[k],level[k]-drop,z)
        if(row>0&&k)indices.push(i-7,i-1,i,i-7,i,i-6)
      }
      row++
    }
    const count=Math.ceil((z1-z0)/1.14)
    edge(z0,.005)
    for(let i=0;i<count;i++){
      const z=z0+i*(z1-z0)/count,next=z0+(i+1)*(z1-z0)/count
      edge(z+.008,0);edge(next-.008,0);edge(next,.005)
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setIndex(indices);g.computeVertexNormals()
    origin(0,0,0)
    part(g,'#bbb8aa')
  }
  for(const s of [-1,1]){
    kerb(s,47.5,106.1)
    kerb(s,116.2,171.7)
  }
  const directions=[['行政大楼','Administration','↑'],['图书馆','Library','↑'],['篮球场','Basketball Courts','←'],
    ['第一教学楼','Teaching Building','→'],['校内停车场','Parking','P'],['实验楼','Laboratories','→']]
  const atlas=paint(1024,1024+256*directions.length,c=>{
    directions.forEach(([cn,en,arrow],i)=>{
      const y=i*256
      c.fillStyle='#10535a';c.fillRect(0,y,1024,256)
      c.fillStyle='#7be1c1';c.fillRect(0,y,15,256);c.fillRect(254,y+31,3,194)
      c.fillStyle='white';c.font='bold 166px sans-serif';c.textAlign='center';c.fillText(arrow,133,y+188)
      c.textAlign='left';c.font='bold 104px sans-serif';c.fillText(cn,304,y+137)
      c.font='49px sans-serif';c.fillStyle='#c5e3df';c.fillText(en,308,y+211)
    })
    c.save();c.translate(512,256*directions.length+512)
    c.fillStyle='#545a5c';c.fillRect(-512,-512,1024,1024)
    function disk(r:number,color:string){
      c.fillStyle=color;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fill()
    }
    for(const [r,color] of [[469,'#1e2528'],[442,'#747979'],[429,'#343d3d'],[417,'#525853']] as const)disk(r,color)
    c.save();c.rotate(Math.PI*.25)
    for(let i=-390;i<=390;i+=39)for(let j=-390;j<=390;j+=39){
      if(i*i+j*j>396**2||i*i+j*j<162**2)continue
      c.fillStyle='#353c39';c.fillRect(i-13,j-11,27,27)
      c.fillStyle='#787b72';c.fillRect(i-13,j-14,25,25)
      c.fillStyle='#585d57';c.fillRect(i-10,j-11,22,22)
    }
    c.restore()
    disk(170,'#313a39');disk(162,'#797e76');disk(154,'#434944')
    c.font='bold 98px "PingFang SC",sans-serif';c.textAlign='center'
    c.fillStyle='#232b29';c.fillText('雨水',2,39)
    c.fillStyle='#a3a798';c.fillText('雨水',0,33)
    for(const s of [-1,1]){
      c.fillStyle='#222d2d'
      c.beginPath();c.roundRect(s*323-15,-47,30,94,13);c.fill()
    }
    c.restore()
  })
  function accessCover(x:number,z:number,h:number){
    origin(x,h+.003,z)
    // Only the circular cast-iron lid breaks the asphalt. The road continues
    // under the rim, with a 1 mm height offset and a constant depth bias.
    const top=new T.CircleGeometry(.365,48).rotateX(-half).translate(x,h+.001,z)
    const uv=top.attributes.uv
    for(let i=0;i<uv.count;i++)uv.setXY(i,.5+(uv.getX(i)-.5)*.89,(uv.getY(i)*912+56)/(1024+256*directions.length))
    labels.push(top)
    part(turned([[.381,-.008],[.378,.001],[.366,.002],[.360,-.003]],40),'#545755')
    for(let i=0;i<4;i++){
      const a=half*(i+.5)
      bolt(.375*Math.cos(a),.001,.375*Math.sin(a),.008)
    }
  }
  for(const [x,z] of [[-1.99,61],[-2.02,87.5],[2.07,127.2],[1.95,153.2]])accessCover(x,z,.047)
  accessCover(98.45,139.12,.035)
  accessCover(104.06,145.18,.035)
  function wayfinder(x:number,z:number,rows:number[],angle=0){
    origin(x,0,z,angle)
    part(turned([[.055,.225],[.065,.289],[.051,.327],[.048,2.73],[.039,2.76],[0,2.769]],12),steel)
    part(turned([[.203,-.108],[.203,.12],[.155,.19],[.148,.213],[.106,.232],[0,.232]],12),'#a3a49e')
    for(const s of [-1,1])bolt(.097*s,.223,0,.014)
    rows.forEach((row,i)=>{
      const y=2.51-i*.512
      box('#344e57',0,y,0,1.90,.484,.125)
      for(const edge of [-1,1])box('#9aaba7',0,y+.228*edge,.066,1.875,.016,.017)
      const face=new T.PlaneGeometry(1.85,.46).translate(0,y,.066).applyMatrix4(local.matrix)
      const uv=face.attributes.uv
      for(let j=0;j<uv.count;j++)uv.setY(j,1-(row+.01+.98*(1-uv.getY(j)))/(directions.length+4))
      labels.push(face)
      for(const s of [-1,1])bolt(s*.902,y-.205,.066,.009,half)
    })
    solid(x,z,Math.abs(angle)>1?.25:1.89,Math.abs(angle)>1?1.89:.25,2.8)
  }
  wayfinder(-10.68,173,[0,2,3])
  wayfinder(10.68,117,[0,1,3])
  wayfinder(-10.68,61,[0,2,5])
  wayfinder(18.5,117,[4],Math.PI)
  wayfinder(18.5,172,[4])
  wayfinder(65,156,[4],-half)
  function batch(name:string,geometries:T.BufferGeometry[],mat:T.MeshLambertMaterial|T.MeshStandardMaterial,cast:boolean){
    const mesh=new T.Mesh(mergeGeometries(geometries),fx.prepare(mat))
    mesh.name=name;mesh.receiveShadow=true;mesh.castShadow=cast
    world.add(mesh);targets.push(mesh)
  }
  batch('校园停车与街具',parts,new T.MeshStandardMaterial({vertexColors:true,roughness:.575,metalness:.23}),true)
  batch('木作与长椅',boards,new T.MeshStandardMaterial({map:cedar(),vertexColors:true,roughness:.66}),true)
  const metal=fx.prepare(new T.MeshStandardMaterial({roughness:.47,metalness:.49}))
  const matte=fx.prepare(new T.MeshStandardMaterial({roughness:.76,metalness:.04}))
  const alloys=fx.prepare(new T.MeshStandardMaterial({vertexColors:true,roughness:.61,metalness:.21}))
  for(const [name,{g,matrices,colors}] of fittings){
    const mesh=new T.InstancedMesh(g,g.attributes.color?alloys:/箍|螺栓/.test(name)?metal:matte,matrices.length)
    mesh.name=name
    for(const [i,m] of matrices.entries()){
      mesh.setMatrixAt(i,m);mesh.setColorAt(i,colors[i])
    }
    // Turn off sub-pixel fasteners at altitude. This changes only the draw
    // count, leaving instance matrices and all collision shapes untouched.
    if(name==='不锈钢沉头螺栓')mesh.onBeforeRender=(_renderer,_scene,camera)=>{
      mesh.count=Math.abs(camera.position.y)<36?matrices.length:0
    }
    mesh.receiveShadow=true
    mesh.castShadow=name==='漆木廊柱'||name==='青石柱础'
    world.add(mesh)
    if(mesh.castShadow)targets.push(mesh)
  }
  const asphalt=new T.MeshLambertMaterial({map:surface('road',1)})
  batch('停车区路面',paving,asphalt,false)
  const wayfinding=new T.MeshLambertMaterial({map:atlas,polygonOffset:true,polygonOffsetUnits:-1})
  batch('校园导视',labels,wayfinding,false)
  return {floors,targets}
}
