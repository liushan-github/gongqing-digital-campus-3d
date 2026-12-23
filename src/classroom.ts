import {schoolMark,showSchoolMark} from './schoolMark'
import * as T from 'three'
import {textureURL} from './resources'
import {interiorMaterials,windowTrees,mitredStock,turnedPart,tagBatch,windowGlass} from './interiorMaterials'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

type Ctx=CanvasRenderingContext2D
type Point=[x:number,y:number,z:number]
type Obstacle={x:number,z:number,w:number,d:number,h:number}
type Seat={x:number,z:number,deskX:number,originZ:number,yaw:number}
type Draw=(c:Ctx)=>void
const {PI,sin,cos,sqrt,max,min}=Math
const tau=2*PI
const font='"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif'
const chalk='"Kaiti SC","STKaiti","KaiTi",'+font
function seeded(seed:number){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
}
function label(c:Ctx,s:string,x:number,y:number,size:number,color:string,weight=500,face=font){
  c.font=weight+' '+size+'px '+face
  c.fillStyle=color;c.fillText(s,x,y)
}
function line(c:Ctx,x:number,y:number,u:number,v:number,color:string,width=2){
  c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
}
function dot(c:Ctx,x:number,y:number,r:number,color:string){
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill()
}
function falloff(c:Ctx,x:number,y:number,w:number,h:number,opacity:number){
  c.save();c.translate(x,y);c.scale(w,h)
  const g=c.createRadialGradient(0,0,0,0,0,1)
  g.addColorStop(0,'rgba(17,24,25,'+opacity+')')
  g.addColorStop(.45,'rgba(29,25,19,'+opacity*.49+')')
  g.addColorStop(1,'rgba(31,26,20,0)')
  c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
}

// The illustrations on the screen are rendered into a single reusable canvas.
// L points back to the light. The specular lobe broadens as roughness grows.
function sphere(c:Ctx,x:number,y:number,r:number,rough:number,metal=0,silver=false){
  const w=2*r,image=c.createImageData(w,w),pixels=image.data
  const base=silver?[.76,.82,.91]:metal?[.95,.43,.21]:[.21,.58,.81]
  for(let j=0;j<w;j++)for(let i=0;i<w;i++){
    const nx=(i+.5-r)/r,ny=(r-j-.5)/r,q=1-nx*nx-ny*ny
    if(q<=0)continue
    const nz=sqrt(q),nl=max(0,-.64*nx+.68*ny+.36*nz)
    const half=max(0,(-.64*nx+.68*ny+1.36*nz)/1.649)
    const specular=(1.7-rough*1.37)*half**(2/max(.003,rough**3.4))
    const rx=2*nx*nz,ry=ny*2*nz
    const sky=.45+.39*ry+.45*Math.exp(-((ry-.22)**2)*19)
    const band=1/(1+Math.exp((.12-ry)*54))
    const bounce=band*sky+(1-band)*(.12+.34*ry*ry)
    const strip=Math.exp(-(((rx+.57)/.14)**6+((ry-.37)/.59)**8))
    const k=(j*w+i)*4
    for(let a=0;a<3;a++){
      const body=base[a]*(metal?bounce+.7*strip:.10+.84*nl+.10*(1-ny))
      const rim=(1-nz)**3
      const light=body+specular*(metal?base[a]:1)+rim*.38
      pixels[k+a]=min(255,255*light**.56)
    }
    pixels[k+3]=min(255,q*r*160)
  }
  const tile=document.createElement('canvas')
  tile.width=w;tile.height=w;tile.getContext('2d')!.putImageData(image,0,0)
  falloff(c,x+26,y+r+6,r*1.22,r*.24,.96)
  c.drawImage(tile,x-r,y-r)
}
function lecture(c:Ctx,page:number){
  const W=1792,H=1008,aqua='#68eadb',ivory='#f3faff',amber='#ffc567'
  const bg=c.createLinearGradient(0,0,W,H)
  bg.addColorStop(0,'#11273d');bg.addColorStop(.64,'#123752');bg.addColorStop(1,'#104562')
  c.fillStyle=bg;c.fillRect(0,0,W,H)
  const glow=c.createRadialGradient(880,427,90,880,427,1120)
  glow.addColorStop(0,'#dbe9fa21');glow.addColorStop(.65,'#abcfdf0d');glow.addColorStop(1,'#24324740')
  c.fillStyle=glow;c.fillRect(0,0,W,H)
  c.fillStyle=aqua;c.fillRect(88,66,12,44)
  label(c,'计算机图形学    /    光与材质',124,103,44,aqua,600)
  if(showSchoolMark)schoolMark(c,1308,32,394,'#e3f1f9')
  c.textAlign='left'
  label(c,['光的方向与明暗','粗糙度与高光','金属与非金属'][page],84,252,112,ivory,650)
  if(page===0){
    label(c,'表面越朝向光源，接收的光越多。',92,374,49,'#c9e3f2')
    label(c,'I  ∝  max ( 0, N · L )',90,564,75,amber,600,'Georgia,serif')
    label(c,'N   表面法线',98,689,49,aqua,600)
    label(c,'L   指向光源的方向',98,779,49,amber,600)
    sphere(c,1320,572,250,.58)
    const origin=[1280,380]
    function vector(dx:number,dy:number,color:string,text:string){
      const [x,y]=origin,theta=Math.atan2(dy,dx)
      line(c,x,y,x+dx,y+dy,color,9)
      for(const side of [-1,1])line(c,x+dx,y+dy,x+dx-30*cos(theta+side*.47),y+dy-30*sin(theta+side*.47),color,9)
      label(c,text,x+dx+10,y+dy-12,53,color,700)
    }
    vector(-38,-192,aqua,'N');vector(-211,-99,amber,'L')
    dot(c,origin[0],origin[1],13,ivory)
    c.strokeStyle=ivory;c.lineWidth=4;c.beginPath();c.arc(1280,380,80,PI+.44,PI*1.5-.20);c.stroke()
  }else{
    const rough=page===1
    c.textAlign='center'
    for(let i=0;i<3;i++){
      const x=366+i*530
      sphere(c,x,505,178,rough?[.1,.4,.8][i]:.24,rough||!i?0:1,i===2)
      label(c,rough?['0.1','0.4','0.8'][i]:['陶瓷  ·  0','铜  ·  1','铝  ·  1'][i],x,795,64,ivory,600)
    }
    c.textAlign='left'
  }
  line(c,94,864,1698,864,'#a6e7fe66',3)
  label(c,['朗伯余弦定律    /    Lambert’s cosine law','粗糙度增大，高光变宽、变柔和。','金属度改变反射光的颜色与强度。'][page],94,947,46,ivory,500)
  c.textAlign='right';label(c,'0'+(page+1)+'    /    03',1694,947,42,aqua,600);c.textAlign='left'
}

function blackboard(c:Ctx){
  const rand=seeded(4801)
  const g=c.createLinearGradient(0,0,0,1024)
  g.addColorStop(0,'#1e4943');g.addColorStop(.47,'#2b584f');g.addColorStop(1,'#163f37')
  c.fillStyle=g;c.fillRect(0,0,4096,1024)
  for(let i=0;i<800;i++){
    const x=rand()*4096,y=rand()*1024
    line(c,x,y,x+55+rand()*244,y+rand()*31-16,'rgba(226,239,215,.016)',rand()*33)
  }
  const white='#e5f3dd',cyan='#a3e0ee',yellow='#ffe292'
  label(c,'计算机图形学',130,151,94,white,550,chalk)
  line(c,131,199,805,189,yellow,5)
  label(c,'光与材质',151,301,69,yellow,500,chalk)
  label(c,'①  法线  N',167,443,64,white,500,chalk)
  label(c,'②  粗糙度',166,566,64,white,500,chalk)
  label(c,'③  金属度',165,691,64,white,500,chalk)
  label(c,'P B R',166,878,70,cyan,500,'Georgia,serif')
  label(c,'课堂思考',3230,157,80,yellow,500,chalk)
  line(c,3231,197,3803,193,white,4)
  label(c,'光源不变时，',3222,308,62,white,500,chalk)
  label(c,'高光为何不同？',3221,403,62,white,500,chalk)
  line(c,3220,813,3918,813,white,5)
  line(c,3560,813,3560,518,cyan,5)
  line(c,3283,581,3560,813,yellow,6)
  line(c,3560,813,3837,581,yellow,6)
  for(const side of [-1,1]){
    line(c,3837,581,3815+side*20,600+side*19,yellow,6)
    line(c,3560,813,3536+side*18,795-side*20,yellow,6)
  }
  label(c,'N',3578,542,54,cyan,600,'Georgia,serif')
  label(c,'θ',3472,724,51,white,500,'Georgia,serif')
  label(c,'θ',3610,724,51,white,500,'Georgia,serif')
  // Ghost writing, eraser arcs and chalk dust across the bottom runner.
  c.save()
  c.globalAlpha=.19
  for(let i=0;i<104;i++){
    c.strokeStyle=i%2?'#d6ddc2':'#b7c7b4';c.lineWidth=.6+rand()*2
    const x=rand()*4096,y=rand()*1024
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+95,y+rand()*24,x+278,y+13*rand());c.stroke()
  }
  c.globalAlpha=.07
  for(let i=0;i<60;i++){
    const x=rand()*4096,y=rand()*1024
    c.save();c.translate(x,y);c.rotate(.4*(rand()-.5))
    label(c,['N · L','光线','cos θ','λ','漫反射','0.42','dA'][i%7],0,0,54,'#eeecca',400,chalk)
    c.restore()
  }
  c.restore()
  for(let i=0;i<58000;i++) {
    c.fillStyle=i%2?'#cce6ce1f':'#18433972'
    c.fillRect(rand()*4096,rand()*1024,1+rand()*3,rand()*4)
  }
}

function terrazzo(c:Ctx,seats:Seat[]){
  const r=seeded(86)
  for(let i=0;i<15;i++)for(let j=0;j<20;j++){
    const x=i*80,y=j*80
    c.fillStyle='hsl(40,12%,'+(78+r()*3)+'%)';c.fillRect(x,y,80,80)
    c.fillStyle='#837e7088';c.fillRect(x,y,80,.8);c.fillRect(x,y,.8,80)
    c.fillStyle='#fffded77';c.fillRect(x+.8,y+.8,79,.7);c.fillRect(x+.8,y+.8,.7,79)
  }
  for(let i=0;i<74000;i++){
    c.fillStyle=i%2?'#4e4b392a':'#fffceb6b'
    c.fillRect(r()*1200,r()*1600,.38+r()*1.9,.28+r()*1.17)
  }
  // World-space baked contact shadows, the texture's top is the teaching wall.
  c.save();c.translate(600,800);c.scale(100,100)
  for(const {x,z,deskX,originZ,yaw} of seats){
    falloff(c,deskX,originZ-.46,1.08,.94,.34);falloff(c,x,z,.56,.50,.38)
    for(const side of [-1,1]){
      for(const dz of [-.219,.219]){
        const dx=side*.222
        falloff(c,x+dx*cos(yaw)+dz*sin(yaw),z+dz*cos(yaw)-dx*sin(yaw),.093,.089,.68)
      }
      for(const dz of [-.79,-.34])falloff(c,deskX+side*.43,originZ+dz,.11,.103,.59)
      falloff(c,deskX+side*.43,originZ-.56,.093,.33,.5)
    }
  }
  falloff(c,-3.31,-6.64,.56,.38,.61)
  falloff(c,-3.31,-5.85,1.69,.89,.72)
  for(const s of [-1,1]){
    falloff(c,5.18*s,-7.18,.68,.55,.8)
    for(let i=0;i<2;i++){
      const d=i?8:6
      c.save();if(i)c.rotate(PI/2)
      const g=c.createLinearGradient(d*s,0,(d-.6)*s,0)
      g.addColorStop(0,'#34291785');g.addColorStop(.21,'#483d2b39');g.addColorStop(1,'#68574500')
      c.fillStyle=g;c.fillRect(s*d-(s>0?.6:0),-8,.6,16);c.restore()
    }
  }
  c.restore()
}

// Sky and hazy ridgelines behind a separate three-dimensional facade.
// Separate tree crowns in front of this backdrop give the window view parallax.
function outside(c:Ctx){
  const r=seeded(164)
  const sky=c.createLinearGradient(0,0,0,630)
  sky.addColorStop(0,'#8bcfff');sky.addColorStop(.44,'#d2eeff');sky.addColorStop(.71,'#fbfff8');sky.addColorStop(1,'#ffe9ba')
  c.fillStyle=sky;c.fillRect(0,0,2560,960);c.filter='blur(8px)'
  for(let j=0;j<3;j++){
    c.beginPath();c.moveTo(0,960)
    for(let x=0;x<2580;x+=6)c.lineTo(x,412+49*j+sin(x*.012+2*j)*36+sin(x*.03)*10+r()*8)
    c.lineTo(2580,960);c.fillStyle=['#e6efed','#c5dada','#b7cec7'][j];c.fill()
  }
  c.filter='none'
  for(let i=0;i<1900;i++){
    const x=r()*2560,y=689+sin(.013*x)*45+r()*320
    dot(c,x,y,r()*34,'hsl('+(78+r()*43)+',26%,'+(32+r()*30)+'%)')
  }
}
// Transparent surfaces and emissive screens stay separate from the shared
// batches. A chair leg, wall panel and light casing can share one box draw.
export function createClassroom(outdoor?:T.Scene){
  const scene=new T.Scene(),obstacles:Obstacle[]=[],seats:Seat[]=[]
  scene.name='计算机图形学教室'
  scene.background=new T.Color(0xc6e6fa)
  const finish=interiorMaterials(scene,false)
  const foliage=windowTrees(scene,outdoor,false)
  const rng=seeded(378),scatter=seeded(814)
  for(let j=0;j<5;j++)for(const sign of [1,-1])for(const x of [1.32,2.36,3.56,4.60]){
    // Keep the writing surface fixed. The seat, collider, picking centre
    // and four contact patches move together inside the safe arm reach.
    const deskX=x*sign,originZ=-2.36+1.95*j,primary=seats.length===36
    const pull=primary?0:scatter()**1.29*.163-.043
    const yaw=primary?0:(scatter()-.5)*(.24+2.38*Math.abs(pull))
    seats.push({x:deskX+(primary?0:(scatter()-.5)*.116),z:originZ+pull,deskX,originZ,yaw})
  }
  const textures=new Set<T.Texture>(),geometries=new Set<T.BufferGeometry>()
  const materials=new Set<T.Material>(),instances:T.InstancedMesh[]=[]
  function paint(w:number,h:number,draw:Draw){
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
    draw(canvas.getContext('2d')!)
    const map=new T.CanvasTexture(canvas)
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=6;textures.add(map)
    return map
  }
  function matte(map?:T.Texture,roughness=.66,metalness=.045){
    const m=finish.coat(new T.MeshStandardMaterial({map:map??null,roughness,metalness}))
    materials.add(m);return m
  }
  function unlit(map?:T.Texture){
    const m=new T.MeshBasicMaterial({map:map??null,toneMapped:false})
    materials.add(m);return m
  }
  const basic=matte(),wood=finish.wood,shine=matte(undefined,.34,.53)
  const light=unlit(),plaster=0xeae8df,trim=0x536573,steel=0x475660,teal=0x275165,linen=0xfff8ea
  let partName='水磨石及踢脚线'
  const unit=mitredStock('铣边压条与钢制件',.013),skin=mitredStock('长型材收边',.0006),plane=new T.PlaneGeometry(),pole=new T.CylinderGeometry(.5,.5,1,10)
  pole.name='钢管与紧固件'; shine.name='拉丝金属 · 粗糙度 0.34'; basic.name='消光烤漆'; light.name='防眩扩散板'
  type Batch={geo:T.BufferGeometry,mat:T.Material,cast:boolean,items:T.Matrix4[],colors:T.Color[],parts:string[]}
  const batches=new Map<string,Batch>()
  const transform=new T.Object3D()
  let chairPose:T.Matrix4|undefined
  function place(geo:T.BufferGeometry,mat:T.Material,color:number,cast=true){
    geometries.add(geo)
    const key=geo.id+'.'+mat.uuid+'.'+cast
    if(!batches.has(key))batches.set(key,{geo,mat,cast,items:[],colors:[],parts:[]})
    const batch=batches.get(key)!
    transform.updateMatrix()
    const pose=transform.matrix.clone()
    if(chairPose)pose.premultiply(chairPose)
    batch.items.push(pose);batch.colors.push(new T.Color(color));batch.parts.push(partName)
  }
  function block(x:number,y:number,z:number,w:number,h:number,d:number,color:number,mat:T.Material=basic,
    rx=0,ry=0,rz=0,cast=true,geo:T.BufferGeometry=unit){
    transform.position.set(x,y,z);transform.scale.set(w,h,d)
    transform.rotation.set(rx,ry,rz,'YXZ');place(geo===unit&&Math.max(w,h,d)>3.25?skin:geo,mat,color,cast)
  }
  function panel(x:number,y:number,z:number,w:number,h:number,mat:T.Material,ry=0,rx=0,color=0xffffff){
    block(x,y,z,w,h,1,color,mat,rx,ry,0,false,plane)
  }
  const axis=new T.Vector3(0,1,0)
  function rod(a:Point,b:Point,d:number,color:number,mat:T.Material=shine,cast=true){
    const v=new T.Vector3(...b).sub(new T.Vector3(...a))
    transform.position.set(...a).addScaledVector(v,.5);transform.scale.set(d,v.length(),d)
    transform.quaternion.setFromUnitVectors(axis,v.normalize());place(pole,mat,color,cast)
  }
  const solid=(x:number,z:number,w:number,d:number,h:number)=>obstacles.push({x,z,w,d,h})

  // Warm afternoon sunlight through the actual openings. A single static
  // depth map handles window mullions, roller shades and furniture.
  const sun=new T.DirectionalLight(0xffd293,4.35)
  sun.position.set(-18,8.2,6.7);sun.target.position.set(0,0,0)
  sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
  Object.assign(sun.shadow.camera,{left:-10.3,right:10.3,top:8.5,bottom:-6,near:.6,far:35})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.bias=-.00019;sun.shadow.normalBias=.015
  sun.shadow.autoUpdate=false;sun.shadow.needsUpdate=true
  const diffuse=new T.HemisphereLight(0xc2def4,0xc59b78,1.04)
  const skylight=new T.DirectionalLight(0xaddaff,1.01)
  skylight.position.set(-8,6,-2)
  const overhead=new T.DirectionalLight(0xffdcaf,.53)
  overhead.position.set(3,7,5)
  sun.name='午后直射光';skylight.name='窗侧天空散射';overhead.name='灯槽暖光'
  scene.add(diffuse,sun,sun.target,skylight,overhead)
  const screenSpill=new T.PointLight(0x82c9ff,5.1,4.7)
  screenSpill.position.set(0,2,-7.4);scene.add(screenSpill)

  const tile=finish.stone(paint(1200,1600,c=>terrazzo(c,seats)))
  materials.add(tile)
  panel(0,0,0,12,16,tile,0,-PI/2)
  block(0,3.88,0,12.3,.16,16.2,0xf8f6ed,finish.plaster)
  block(0,1.9,-8.09,12.2,3.8,.18,plaster,finish.plaster)
  block(6.09,1.9,0,.18,3.8,16,plaster,finish.plaster)
  solid(0,-8.09,12.2,.18,3.8);solid(6.09,0,.18,16,3.8);solid(-6.09,0,.18,16,3.8)
  for(const sign of [-1,1]){
    block(sign*3.57,1.9,8.09,4.86,3.8,.18,plaster,finish.plaster)
    solid(sign*3.57,8.09,4.86,.18,3.8)
    block(5.963*sign,.45,0,.074,.90,16,0xb7c9c3)
    block(5.938*sign,.912,0,.118,.049,16,trim)
    block(5.931*sign,.068,0,.126,.136,16,0x45555b)
    block(5.93*sign,3.655,0,.145,.29,16,0xe2e2d9)
    block(sign*3.57,.071,7.946,4.86,.142,.108,trim)
    block(sign*1.122,1.21,7.99,.104,2.42,.25,trim)
  }
  block(0,3.10,8.09,2.3,1.4,.18,plaster,finish.plaster)
  block(0,2.41,7.99,2.36,.114,.25,trim)
  block(0,.071,-7.951,12,.142,.098,trim)
  partName='白橡木门套、压口和密封胶条'
  // The clear opening is unchanged. Both leaves swing into the corridor.
  const inset=matte(paint(256,512,c=>{
    const r=seeded(312)
    c.fillStyle='#b57b46';c.fillRect(0,0,256,512)
    for(let i=0;i<460;i++){
      const x=r()*256
      c.beginPath();c.moveTo(x,0);c.bezierCurveTo(x+4*r(),161,x-6*r(),310,x,512)
      c.strokeStyle=i%3?'rgba(69,37,19,.12)':'rgba(255,208,143,.23)'
      c.lineWidth=.4+r()*1.45;c.stroke()
    }
  }),.47)
  const doorLite=matte(undefined,.20,.22)
  doorLite.transparent=true;doorLite.opacity=.44;doorLite.depthWrite=false
  const wallShade=unlit(paint(256,256,c=>{
    for(let i=0;i<27;i++){
      c.fillStyle='rgba(32,20,8,.031)'
      c.fillRect(i,i,256-i*2,256-i*2)
    }
  }))
  wallShade.transparent=true;wallShade.depthWrite=false
  const dark=0x283639
  for(const s of [-1,1]){
    block(s*1.15,1.195,7.852,.148,2.39,.044,0xc39468,wood)
    block(s*1.076,1.183,7.878,.016,2.364,.072,dark)
    block(s*1.116,1.188,7.826,.009,2.365,.009,0xdeba83,shine)
    block(s*1.15,.106,7.849,.153,.212,.058,0xacb7b8,shine)
    block(s*1.047,.006,8.001,.048,.010,.26,0x546066,shine)
    // Local X runs from the hinges to the latch, local -Z faces the room.
    const swing=s*(s>0?1.24:1.05)
    const at=(u:number,v:number,h:number):Point=>[s*(1.057-u*cos(swing))+v*sin(swing),h,8.13+u*Math.abs(sin(swing))+v*cos(swing)]
    const leaf=(u:number,h:number,v:number,w:number,l:number,d:number,col:number,m:T.Material=wood)=>
      block(...at(u,v,h),w,l,d,col,m,0,swing)
    const rail=(a:number,b:number,h:number,k:number,v:number,size:number,col:number)=>
      rod(at(a,v,h),at(b,v,k),size,col)
    partName='开启门扇、嵌装观察窗与防撞板'
    leaf(.52,.532,0,1.04,1.034,.05,0xc79364,inset)
    leaf(.52,2.166,0,1.04,.336,.05,0xc79364,inset)
    for(const u of [.109,.931])leaf(u,1.523,0,.218,.949,.05,0xbc8556)
    for(const u of [.215,.825])leaf(u,1.524,0,.033,.964,.057,0x674832)
    for(const h of [1.058,1.99])leaf(.52,h,0,.6,.033,.057,0x76513c)
    leaf(.52,1.524,0,.585,.902,.008,0x9bc0c6,doorLite)
    leaf(.52,.132,-.029,1.011,.211,.007,0xa9aeab,shine)
    leaf(1.032,1.174,0,.016,2.31,.053,0x80492d)
    for(const h of [.18,1.12,2.035]){
      rail(.005,.005,h,h+.144,-.031,.034,0xc1c2ba)
      leaf(.04,h+.072,-.029,.066,.142,.005,0xb2ac9f,shine)
    }
    leaf(.935,1.04,-.032,.074,.226,.016,0xabb0ab,shine)
    rod(at(.933,-.043,1.076),at(.933,-.094,1.076),.029,steel)
    rail(.938,.787,1.076,1.076,-.096,.027,0xc1c7c4)
    rod(at(.937,-.04,.975),at(.937,-.046,.975),.023,dark)
    leaf(.296,2.262,-.048,.35,.077,.06,0x839094,shine)
    rod(at(.37,-.083,2.29),[s*.48,2.353,8.16],.017,steel)
  }
  partName='过梁、门槛和门外走廊'
  block(0,2.41,7.849,2.454,.142,.052,0xbe8b5c,wood)
  block(0,2.35,7.837,2.16,.014,.046,dark)
  block(0,.007,8,2.16,.014,.242,0x959998,shine)
  for(let i=-2;i<=2;i++)block(0,.015,8+i*.033,2.12,.003,.012,dark)
  // Place the return wall, tiled landing, bumper rail and luminaires at
  // different depths so there is real parallax at the threshold.
  const hallwayFloor=matte(paint(1536,384,c=>{
    const r=seeded(1218)
    c.fillStyle='#969288';c.fillRect(0,0,1536,384)
    for(let i=0;i<18;i++)for(let j=0;j<5;j++){
      c.fillStyle='hsl(38,15%,'+(70+6*r())+'%)';c.fillRect(i*88,j*88,87,87)
    }
    for(let i=0;i<57000;i++){
      c.fillStyle=i%2?'#56534e2c':'#ffffef38';c.fillRect(r()*1536,r()*384,2*r(),2*r())
    }
    const g=c.createLinearGradient(0,0,0,384)
    for(const [p,a] of [[0,.6],[.12,.13],[.55,.01],[.94,.25],[1,.64]])g.addColorStop(p,'rgba(28,25,21,'+a+')')
    c.fillStyle=g;c.fillRect(0,0,1536,384)
  }),.44)
  panel(0,-.001,9.6,12,3.2,hallwayFloor,0,-PI/2)
  block(0,1.9,11.19,12,3.8,.16,plaster,finish.plaster)
  block(0,.49,11.069,12,.98,.08,0xb1c5c1)
  block(0,.067,11.012,12,.134,.042,steel)
  block(0,1.01,11.014,12,.058,.084,0xab7951,wood)
  block(0,3.82,9.6,12,.11,3.2,plaster,finish.plaster)
  for(const s of [-1,1]){
    block(s*5.97,1.91,9.6,.06,3.82,3.2,plaster,finish.plaster)
    block(s*2.14,3.735,9.6,2.42,.053,.22,steel)
    block(s*2.14,3.703,9.6,2.33,.015,.188,0xfff0d5,light)
    block(s*2.65,1.84,10.935,.281,3.68,.34,0xdcd6c3,finish.plaster)
  }
  // A recessed departmental notice case on the far wall.
  block(0,1.97,11.023,2.67,1.354,.156,0x54615f,shine)
  block(0,1.97,10.932,2.568,1.264,.034,0x244942)
  const notice=matte(paint(1024,452,c=>{
    c.fillStyle='#295454';c.fillRect(0,0,1024,452)
    label(c,'教学公告栏',48,62,37,'#efd6a1',550)
    label(c,'教务管理中心',792,59,24,'#c5dbd2')
    line(c,42,82,982,82,'#f5deac',2)
    const r=seeded(909)
    for(let i=0;i<6;i++){
      c.save();c.translate(46+i*159,107+r()*8);c.rotate((r()-.5)*.04)
      c.fillStyle=['#f3efdf','#dce6eb','#f5efe5'][i%3];c.fillRect(0,0,135,201)
      c.fillStyle=i%2?'#a85b3f':'#304a56';c.fillRect(18,16,98,7)
      for(let j=0;j<14;j++)c.fillRect(11,35+j*9,48+r()*66,2)
      dot(c,101,169,12,'#c05a4788');dot(c,71,6,3,'#f4c162');c.restore()
    }
    label(c,'课程安排      /      讲座预告      /      实验室开放时间',46,417,23,'#c6d7cf')
  }))
  panel(0,1.97,10.91,2.51,1.21,notice,PI)
  partName='应急疏散灯箱、导光面板和检修件'
  const exit=matte(paint(1152,360,c=>{
    const g=c.createLinearGradient(0,0,0,360)
    g.addColorStop(0,'#026340');g.addColorStop(.41,'#118357');g.addColorStop(1,'#045432')
    c.fillStyle=g;c.fillRect(0,0,1152,360)
    c.strokeStyle='#e1fff4';c.lineWidth=5;c.strokeRect(12,12,1128,336)
    c.strokeStyle='#edfff6';c.lineWidth=31;c.lineJoin='round'
    c.beginPath();c.moveTo(201,176);c.lineTo(66,176);c.lineTo(130,111)
    c.moveTo(66,176);c.lineTo(130,242);c.stroke()
    c.fillStyle='#eafff0';c.fillRect(246,46,209,268)
    c.fillStyle='#046447';c.fillRect(276,69,148,228)
    c.strokeStyle='#ecfff6';c.lineWidth=22;c.lineCap='round'
    dot(c,333,111,21,'#ecfff6')
    for(const pts of [[364,154,333,202,392,258,439,258],[286,183,303,144,362,154,395,191],[333,202,303,254,254,254]]){
      c.beginPath();for(let j=0;j<pts.length;j+=2)c.lineTo(pts[j],pts[j+1]);c.stroke()
    }
    c.textAlign='center';label(c,'安全出口',795,178,126,'#effff1',650)
    label(c,'E  X  I  T',798,286,76,'#effff1',600)
  }),.34)
  exit.emissiveMap=exit.map;exit.emissive.set(0xe0ffe6);exit.emissiveIntensity=.57
  panel(-.012,2.791,7.994,.955,.413,wallShade,PI)
  block(0,2.812,7.953,.86,.296,.089,0x394749)
  block(0,2.812,7.905,.849,.288,.023,0xb4c1bc,shine)
  panel(0,2.814,7.891,.79,.247,exit,PI)
  for(const s of [-1,1])for(const a of [-1,1])
    rod([s*.407,2.812+a*.12,7.895],[s*.407,2.812+a*.12,7.889],.011,steel)
  rod([0,2.961,7.974],[0,3.783,7.974],.022,0xd6d6c9,basic)
  block(0,3.48,7.966,.044,.021,.04,0xa1a193)
  block(.378,2.677,7.888,.014,.006,.006,0x68ed87,light)
  partName='推拉窗导轨与窗洞'
  // Four aluminium windows, each with a pair of independent roller shades.
  block(-6.09,.472,0,.18,.944,16,plaster,finish.plaster)
  block(-6.09,3.586,0,.18,.428,16,plaster,finish.plaster)
  // Tensioned sunscreen cloth. Work in physical metres so the woven yarns,
  // heat-sealed selvedge and hem keep their size on different drop lengths.
  const sunscreen=new T.MeshStandardMaterial({
    map:finish.fabric.map,normalMap:finish.fabric.normalMap,normalScale:new T.Vector2(.21,.21),
    roughness:.86,metalness:0,transparent:true,opacity:.86,depthWrite:false
  })
  materials.add(sunscreen)
  sunscreen.shadowSide=T.DoubleSide
  sunscreen.name='日光卷帘 · 透光经纬纱与双层热合边'
  sunscreen.customProgramCacheKey=()=>'classroom-sunscreen-1'
  sunscreen.onBeforeCompile=shader=>{
    const vary='varying vec4 screenEdge;\n'
    shader.vertexShader=vary+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec2 clothSize=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));
      screenEdge=vec4(uv*clothSize,(1.-uv)*clothSize);
      vMapUv=screenEdge.xy*3.72;
      vNormalMapUv=vMapUv;
    `)
    shader.fragmentShader=vary+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float across=screenEdge.x-.828;
      float depthBelowRoll=screenEdge.w;
      float sideDistance=min(screenEdge.x,screenEdge.z);
      float doubleLayer=1.-smoothstep(.003,.011,min(sideDistance,screenEdge.y*.35));
      float reveal=1.-.44*exp(-depthBelowRoll*29.)-.16*exp(-screenEdge.y*76.);
      // Soft diffusion of the upper transom and centre stile through
      // the textile, projected using the directional light and recess depth.
      float post=1.-smoothstep(.008,.069,abs(across-.059));
      float transom=1.-smoothstep(.011,.083,abs(depthBelowRoll-.595));
      float litArea=1.-.13*max(post,transom);
      vec3 daylight=diffuseColor.rgb*vec3(1.35,1.40,1.44)*litArea;
      outgoingLight=mix(outgoingLight,daylight,.58)*reveal*(1.-.12*doubleLayer);
      diffuseColor.a=min(1.,.865+.127*doubleLayer+.12*(1.-reveal));
      #include <opaque_fragment>
    `)
  }
  // Self-occlusion on the painted reveal. It follows the junctions at
  // the actual jambs, sill and track instead of adding coplanar decals.
  const reveal=matte(finish.plaster.map??undefined,.89,0)
  reveal.name='窗洞灰泥 · 窗框、台板与顶轨接触遮蔽'
  reveal.normalMap=finish.plaster.normalMap
  reveal.normalScale.set(.082,.082)
  reveal.color.copy(finish.plaster.color)
  const coatReveal=reveal.onBeforeCompile
  reveal.customProgramCacheKey=()=>'classroom-reveal-1'
  reveal.onBeforeCompile=(shader,r)=>{
    coatReveal.call(reveal,shader,r)
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 jambPoint=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
      float jambZ=abs(mod(jambPoint.z+2.,4.)-2.);
      float sideShadow=exp(-abs(.267-jambZ)*27.);
      float ledgeShadow=exp(-abs(jambPoint.y-1.009)*15.);
      float topShadow=exp(-abs(jambPoint.y-3.41)*10.);
      outgoingLight*=1.-.39*sideShadow-.29*ledgeShadow-.46*topShadow;
      #include <opaque_fragment>
    `)
  }
  const roller=new T.CylinderGeometry(.5,.5,1,20)
  roller.name='卷管 · 织物包覆圆筒'
  const clutch=turnedPart('离合器压盖、传动轮与挡圈',[
    [0,-.5],[.39,-.5],[.44,-.43],[.44,-.29],[.353,-.24],
    [.353,.17],[.5,.19],[.5,.33],[.44,.43],[.31,.49],[0,.49]
  ],16)
  const hemBar=new RoundedBoxGeometry(.022,.036,1.654,1,.004)
  hemBar.name='椭圆包边铝合金配重条'
  const bead=new T.OctahedronGeometry(.5,0)
  bead.name='拉链 · 尼龙珠'
  const bn=bead.attributes.normal,bp=bead.attributes.position
  for(let j=0;j<bp.count;j++)bn.setXYZ(j,2*bp.getX(j),2*bp.getY(j),2*bp.getZ(j))
  const drops=[[1.012,.861],[.362,.142],[.649,.247],[.119,.445]]
  function rollerShade(mid:number,side:number,drop:number){
    const z=mid+side*.849,top=3.338,x=-5.777
    const radius=sqrt(.031**2+(2.32-drop)*.00055/PI)
    const fabricX=x+radius,bottom=top-drop,controlZ=mid+side*1.703
    partName='卷管、支架和传动侧盖'
    block(x,top,z,2*radius,1.656,2*radius,0xd1cec0,basic,PI/2,0,0,true,roller)
    for(const end of [-1,1]){
      const axisZ=z+end*.84
      block(x,3.376,axisZ,.097,.115,.018,0xd2d3cd,shine)
      rod([x,top,axisZ-.016],[x,top,axisZ+.016],.029,steel,shine,false)
      rod([x+.041,3.384,axisZ],[x+.054,3.384,axisZ],.012,0x58636b,shine,false)
    }
    block(x,top,controlZ,.082,.036,.082,0xf1eede,basic,side*PI/2,0,0,false,clutch)
    partName='日光卷帘与下摆配重'
    block(fabricX,top-drop*.5,z,1.656,drop,1,0xdad7c8,sunscreen,0,PI/2,0,true,plane)
    block(fabricX,bottom-.012,z,1,1,1,0xd5d6cf,shine,0,0,0,true,hemBar)
    block(fabricX+.011,bottom-.002,z,.003,.005,1.646,0x8c918e,basic,0,0,0,false)
    for(const end of [-1,1])block(fabricX,bottom-.012,z+end*.827,.024,.037,.011,0x737e81)
    partName='闭环珠链与窗框张紧座'
    const stop=1.711,diam=.054
    // Each chain is kept under tension between the clutch and the fixed
    // return wheel. The beads share a single batch and skip the shadow pass.
    for(const sign of [-1,1]){
      const px=x+sign*diam*.5
      rod([px,stop,controlZ],[px,top,controlZ],.0026,0x948c75,basic,false)
      for(let j=0;j<121;j++){
        const y=stop+.012+j*.01335
        block(px,y,controlZ,.0059,.0062,.0059,0xe4dfcb,basic,0,0,0,false,bead)
      }
    }
    block(-5.899,stop,controlZ,.03,.086,.036,0xafb5b4,shine,0,0,0,false)
    block(-5.838,stop,controlZ,.133,.027,.016,0x999e9b,shine,0,0,0,false)
    rod([x,stop,controlZ-.014],[x,stop,controlZ+.014],diam+.011,0xd4d0bc,basic,false)
    rod([x,stop,controlZ-.019],[x,stop,controlZ+.019],.019,0x646e70,shine,false)
  }
  for(let i=0;i<=4;i++){
    const z=-8+4*i
    partName='窗间柱 · 灰泥与嵌缝条'
    block(-6.046,2.15,z,.255,2.47,.54,plaster,reveal)
    for(const s of [-1,1])block(-5.919,2.165,z+s*.262,.013,2.348,.013,0x5e6665)
    if(i===4)continue
    const mid=z+2
    for(const side of [-1,1])rollerShade(mid,side,drops[i][side<0?0:1])
    partName='窗框、锁扣与铝合金吊轨'
    block(-5.936,.966,mid,.414,.095,3.55,0xe0dfd8)
    block(-5.971,2.16,mid-1.69,.12,2.4,.1,trim)
    block(-5.971,2.16,mid+1.69,.12,2.4,.1,trim)
    for(const y of [1.04,2.83,3.34])block(-5.955,y,mid,.132,.058,3.44,0x758289,shine)
    for(const offset of [-.847,0,.847]){
      block(-5.973,2.18,mid+offset,.095,2.31,.048,0x778992,shine)
      block(-5.926,2.18,mid+offset+.022,.014,2.3,.016,0x28343c)
      block(-5.92,2.18,mid+offset-.021,.012,2.3,.014,0xd4dedf)
    }
    for(const s of [-1,1]){
      const z=mid+s*.062
      rod([-5.859,1.75,z],[-5.859,1.99,z],.022,steel)
      for(const y of [1.75,1.99]){
        if(s===1)block(-5.909,y,mid,.048,.045,.153,0x596769,shine)
        rod([-5.892,y,z],[-5.857,y,z],.025,steel)
      }
    }
    block(-5.81,3.549,mid,.365,.2,4,0xcfd3ca)
    block(-5.79,3.437,mid,.219,.044,4,0x777f80)
    block(-5.706,3.417,mid,.026,.031,3.536,0xd7d8d0,shine)
    block(-5.789,3.414,mid,.119,.014,3.56,0x404e54)
  }
  solid(-5.893,0,.33,16,.98)
  // A thin pane contributes a cool, grazing reflection. Window mullions cast
  // the sun shadows and the pane itself is excluded from the depth pass.
  const glass=windowGlass(false)
  materials.add(glass)
  for(const z of [-6,-2,2,6])panel(-6.055,2.17,z,3.4,2.33,glass,PI/2)
  partName='校园远景与远处树带'
  const backdrop=unlit(paint(2560,960,outside))
  panel(-56,3.64,0,195,73.125,backdrop,PI/2)
  // Glazing is recessed behind masonry piers and projecting sills. Keep
  // distant elevations outside the classroom shadow map.
  const facade=new T.MeshLambertMaterial({emissive:0x60594d})
  facade.name='远楼 · 水刷石、红砖与日光空气散射'
  materials.add(facade)
  facade.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',
      'outgoingLight=mix(outgoingLight*1.32,vec3(.72,.84,.90),.21);\n#include <opaque_fragment>')
  }
  const skyPane=unlit(paint(384,320,c=>{
    const reflected=c.createLinearGradient(0,0,27,320)
    reflected.addColorStop(0,'#647d88');reflected.addColorStop(.12,'#a4b7be')
    reflected.addColorStop(.32,'#c2d4d5');reflected.addColorStop(1,'#879b99')
    c.fillStyle=reflected;c.fillRect(0,0,384,320)
    const d=seeded(6821)
    for(let i=0;i<57;i++){
      const v=278+32*sin(i*.14)+d()*55
      dot(c,7*i,v,9+d()*38,'rgba(91,116,107,.125)')
    }
    c.fillStyle='#64747c';c.fillRect(0,0,384,12);c.fillRect(0,66,384,5)
    c.fillStyle='#c1c3b6';c.fillRect(0,71,384,6)
    for(let i=0;i<=4;i++){
      c.fillStyle='#65747a';c.fillRect(i*96-4,0,7,320)
      c.fillStyle='#dce0d8';c.fillRect(i*96-3,1,4,320)
    }
  }))
  const patina=seeded(210)
  partName='远楼 · 窗洞立柱、退进玻璃、滴水与檐线'
  for(const [x,z0,n,floors,base] of [[-31,-33,7,3,-5.71],[-27.8,-5,6,3,-6.43],[-34.7,18,6,4,-6.85]]){
    const bay=3.44,run=n*bay,mid=z0+run*.5,h=3.46
    const pier=(dx:number,y:number,z:number,w:number,height:number,d:number,c:number)=>
      block(x+dx,y,z,w,height,d,c,facade,0,0,0,false)
    pier(-1.8,base+floors*h*.5,mid,2.55,floors*h,run,0x535453)
    for(let level=0;level<floors;level++){
      const y=base+level*h
      pier(-.25,y+.446,mid,.73,.892,run,0xc78765)
      pier(-.24,y+3.312,mid,.746,.293,run,0xd6c5af)
      pier(-.186,y+.881,mid,.842,.115,run+.081,0xf6f1de)
      pier(-.223,y+3.202,mid,.891,.087,run+.08,0xe9e0cb)
      for(let i=0;i<=n;i++){
        const z=z0+i*bay
        pier(-.19,y+2.05,z,.694,2.236,.61,0xead5b9)
        if(i===n)continue
        panel(x-.444,y+2.05,z+bay*.5,2.845,2.257,skyPane,PI/2,0,
          [0xe0e8ef,0xe9efea,0xc6d5df,0xe7e2d8,0xb0c0c9][Math.floor(patina()*5)])
        pier(-.407,y+2.018,z+bay*.5,.126,2.138,.053,0xd5d7c9)
        pier(-.218,y+3.1,z+bay*.5,.374,.103,2.839,0x74614e)
      }
    }
    const roof=base+floors*h
    pier(-.095,roof+.047,mid,1.13,.197,run+.6,0xe7d7c4)
    pier(-.33,roof+.379,mid,.427,.502,run+.23,0xc79578)
    pier(-.31,roof+.633,mid,.496,.072,run+.36,0xe4d2b8)
    const u=z0+run*.32
    pier(-2.65,roof+.633,u,2.9,1.26,3.4,0xe4d4bd)
    pier(-2.65,roof+1.278,u,3.17,.096,3.78,0xac8168)
  }
  partName='远处林带与行道树'
  const distant=new T.TextureLoader().load(textureURL('forest'))
  distant.colorSpace=T.SRGBColorSpace;distant.anisotropy=4;textures.add(distant)
  const tree=unlit(distant)
  tree.onBeforeCompile=s=>{
    // Integrate the far belt through a layer of air. Alpha-to-coverage
    // alone leaves dark high-contrast silhouettes at the skyline.
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',
      'outgoingLight=mix(outgoingLight,vec3(.51,.67,.71),.31);\n#include <opaque_fragment>')
  }
  tree.alphaTest=.38;tree.alphaToCoverage=true
  const distantPlanes=[0,1].map(side=>{
    const g=new T.PlaneGeometry(),uv=g.attributes.uv
    for(let i=0;i<uv.count;i++)uv.setX(i,(uv.getX(i)+side)*.5)
    return g
  })
  for(let i=0;i<13;i++){
    const size=(6.8+rng()*4.2)*(foliage.count?.64:1)
    const distance=foliage.count?20.7:11.4
    block(-distance-rng()*3,(foliage.count?-1.23:.25)+rng()*1.44,-31+i*5.1,
      size*.94,size,1,i%2?0xfdf8eb:0xc9dee2,tree,0,PI/2,0,false,distantPlanes[i%2])
  }

  partName='吊杆、灯槽与回风格栅'
  // Recessed acoustic ceiling, suspended LED bars, air returns and projector.
  for(let i=-9;i<=9;i++)block(i*.6,3.787,0,.014,.017,16,0xc0c4c2,basic,0,0,0,false)
  for(let i=-6;i<=6;i++)block(0,3.785,i*1.2,12,.017,.015,0xc0c4c2,basic,0,0,0,false)
  for(const x of [-3.6,0,3.6])for(const z of [-5.4,-1.8,1.8,5.4]){
    for(const s of [-1,1]){
      rod([x+s*.59,3.519,z],[x+s*.59,3.79,z],.016,trim,shine,false)
      block(x,3.473,z+s*.098,1.52,.055,.018,0xa5afad)
      block(x,3.461,z+s*.045,1.43,.023,.08,0xfffced,light,0,0,0,false)
    }
    block(x,3.508,z,1.53,.047,.228,0xd4d7d5)
  }
  for(const x of [-2.1,2.1])for(const z of [-4.2,3]){
    block(x,3.751,z,.568,.06,.55,0xf4f4ec)
    for(let k=0;k<4;k++)block(x,3.725-k*.007,z,.52-k*.098,.012,.50-k*.096,k%2?0xe1e1da:0x879698)
  }
  partName='投影仪镜头与吊架'
  rod([0,3.34,-3.78],[0,3.8,-3.78],.053,steel)
  block(0,3.26,-3.78,.49,.16,.351,0xe0e3de)
  block(0,3.264,-3.601,.28,.096,.011,0x334347)
  for(let i=-6;i<=6;i++)block(i*.019,3.264,-3.594,.009,.092,.009,0x657479)
  rod([.13,3.256,-3.95],[.13,3.256,-3.996],.119,0x1e343e)
  rod([.13,3.256,-3.996],[.13,3.256,-4],.081,0xcef3ff,light)

  partName='黑板滑轨与粉笔托'
  // Real chalk runners frame a bright, colour-stable central screen.
  const board=matte(paint(4096,1024,blackboard),.69)
  block(0,2.09,-7.939,10.24,2.59,.12,steel)
  panel(0,2.09,-7.873,10.12,2.46,board)
  for(const y of [.838,3.342])block(0,y,-7.838,10.22,.057,.094,0xb7c5c2,shine)
  block(0,.785,-7.768,10.19,.036,.28,0x97acae,shine)
  block(0,.803,-7.644,10.2,.062,.023,trim)
  for(const x of [-4.09,3.27,4.41]){
    block(x,.828,-7.738,.157,.04,.076,0xa07c59)
    block(x,.804,-7.738,.154,.012,.076,0x263e35)
    for(let i=0;i<3;i++)rod([x+.149,.818,-7.69-i*.037],[x+.234,.818,-7.70-i*.037],
      .017,[0xffefc8,0xffc779,0xfffdf0][i],basic)
  }
  partName='粉笔槽、黑板导向轮和幕布卷筒'
  for(const s of [-1,1]){
    block(5.073*s,2.09,-7.845,.042,2.463,.078,0xb7c3c4,shine)
    block(2.612*s,2.09,-7.851,.039,2.47,.051,0x9aabab,shine)
    block(2.637*s,2.09,-7.856,.01,2.46,.04,0x263739)
    block(2.683*s,1.86,-7.795,.043,.332,.054,0x273536)
    for(const y of [1.706,2.014])
      block(2.683*s,y,-7.831,.055,.035,.07,0xaac1c0,shine)
    for(let i=0;i<7;i++)
      rod([s*(2.53+i*.41),.84,-7.793],[s*(2.53+i*.41),.84,-7.784],.013,steel)
    block(s*2.486,3.652,-7.795,.07,.214,.24,0x4c5755)
    block(s*2.388,3.711,-7.872,.088,.145,.236,0xb6b9b7,shine)
    rod([s*2.398,3.671,-7.822],[s*2.398,3.773,-7.822],.028,0xaeb6b7)
    panel(s*2.46,2.085,-7.868,.24,2.48,wallShade)
  }
  rod([-2.465,3.616,-7.755],[2.465,3.616,-7.755],.087,0x949b96)
  block(0,2.26,-7.796,4.9,2.793,.102,0x1f2829)
  block(0,3.689,-7.771,5.02,.119,.174,0xc6cece)
  block(0,.856,-7.73,4.918,.05,.126,trim)
  const slide=paint(1792,1008,c=>lecture(c,0))
  // The projector adds radiance to a lit matte canvas. A raised black
  // level and light falloff stop the projection looking like a flat HUD.
  const screen=matte(slide,.94,0)
  screen.color.setScalar(.31);screen.emissiveMap=slide
  screen.emissive.set(0xfff7e9);screen.emissiveIntensity=.89
  const compile=screen.onBeforeCompile.bind(screen)
  screen.onBeforeCompile=(s,r)=>{
    compile(s,r)
    s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      vec2 offsetScreen=vMapUv-vec2(.51,.54);
      float sagScreen=sin(42.*vMapUv.x+2.*vMapUv.y)*.009;
      totalEmissiveRadiance=totalEmissiveRadiance*(1.-.39*dot(offsetScreen,offsetScreen)+sagScreen)
        +vec3(.034,.038,.039);
    `)
  }
  screen.customProgramCacheKey=()=>'hall-woven-screen'
  panel(0,2.26,-7.738,4.76,2.6775,screen)
  rod([-2.468,.873,-7.698],[2.468,.873,-7.698],.056,0xc0c1b7)
  for(const s of [-1,1])rod([s*2.432,.873,-7.698],[s*2.485,.873,-7.698],.061,0x30393b)
  block(0,.836,-7.694,.14,.027,.022,0x323638)
  solid(0,-7.821,10.23,.36,3.62)
  partName='吸声格栅与分频扬声器'
  // Front wall speakers and timber acoustic slats.
  for(const sign of [-1,1]){
    for(let i=0;i<6;i++)block(sign*(5.215+i*.131),1.9,-7.94,.079,3.79,.091,0xad977e,wood)
    block(sign*5.5,3.01,-7.773,.297,.496,.258,0x27333a)
    for(const dy of [-.07,.118]){
      rod([sign*5.5,3.01+dy,-7.642],[sign*5.5,3.01+dy,-7.63],dy>0?.096:.198,0x121c23)
      rod([sign*5.5,3.01+dy,-7.63],[sign*5.5,3.01+dy,-7.622],dy>0?.039:.082,0x4b555d)
    }
  }
  partName='讲台踢脚、格栅与包边'
  // Lectern with an inset monitor, microphone, touch console and nameplate.
  solid(-3.31,-5.85,1.7,.805,1.3)
  block(-3.31,.058,-5.85,1.52,.724*.16,.707,steel)
  block(-3.31,.51,-5.85,1.454,.871,.622,0xb18b69,wood)
  block(-3.31,.49,-5.524,1.146,.752,.036,teal)
  for(const x of [-3.96,-2.66])for(let i=-1;i<=1;i++)block(x+i*.05,.52,-5.513,.02,.813,.033,0xf5e3c5,wood)
  const rim=new RoundedBoxGeometry(1.692,.062,.802,2,.01);rim.name='圆角封边讲台'
  block(-3.31,.957,-5.85,1,1,1,0xecd1b4,wood,0,0,0,true,rim)
  block(-3.31,.925,-5.85,1.61,.01,.728,0xa8824a,shine)
  for(const x of [-3.8,-2.82])for(const y of [.278,.768])
    rod([x,y,-5.515],[x,y,-5.5],.022,0xbaa37b)
  for(let i=-1;i<=1;i++)block(-3.31,.29+i*.036,-5.505,.62,.017,.008,0x18242b)
  rod([-2.69,.987,-5.833],[-2.69,1.011,-5.833],.1,0x28303d)
  rod([-2.69,1.011,-5.833],[-2.69,1.019,-5.833],.052,0x969e9f)
  block(-3.31,.903,-5.85,1.589,.04,.708,0x3b4a4d)
  if(showSchoolMark){
    const nameplate=matte(paint(768,200,c=>{
      c.fillStyle='#e5ddc7';c.fillRect(0,0,768,200);c.textAlign='center'
      schoolMark(c,28,11,712,'#153755')
    }))
    panel(-3.31,.586,-5.504,.975,.254,nameplate)
  }
  partName='话筒、键盘与显示器'
  block(-3.47,1,-5.73,.356,.024,.211,steel)
  rod([-3.47,1,-5.729],[-3.47,1.206,-5.765],.052,trim)
  block(-3.47,1.207,-5.785,.491,.294,.038,0x31424a,basic,-.21)
  block(-3.47,1.21,-5.805,.45,.26,.011,0x5982a2,light,-.21)
  block(-3.49,1,-6.04,.404,.019,.139,0x23303a)
  for(let j=0;j<4;j++)for(let i=0;i<13;i++)block(-3.67+i*.03,1.012,-6.084+j*.029,.025,.008,.023,trim)
  rod([-2.69,.99,-5.833],[-2.69,1.303,-5.867],.016,steel)
  rod([-2.69,1.303,-5.867],[-2.83,1.399,-6.052],.017,steel)
  rod([-2.826,1.396,-6.047],[-2.87,1.426,-6.099],.046,0x192127)

  // Rounded student desks, moulded seats and splayed tubular frames.
  // The clear knee area runs from the chair all the way to the front rail.
  const top=new RoundedBoxGeometry(.986,.04,.56,1,.012)
  const pad=new RoundedBoxGeometry(.47,.059,.445,1,.026)
  top.name='护臂圆角台面';pad.name='注塑座垫'
  const outline=new T.Shape()
  outline.moveTo(-.19,-.143).lineTo(.19,-.143).quadraticCurveTo(.224,-.143,.226,-.1)
  outline.lineTo(.234,.082).quadraticCurveTo(.234,.143,.176,.143)
  outline.lineTo(-.176,.143).quadraticCurveTo(-.234,.143,-.234,.082)
  outline.lineTo(-.226,-.1).quadraticCurveTo(-.224,-.143,-.19,-.143)
  const grip=new T.Path()
  grip.moveTo(-.092,.061).lineTo(.092,.061)
  grip.absarc(.092,.081,.02,-PI/2,PI/2,false).lineTo(-.092,.101)
  grip.absarc(-.092,.081,.02,PI/2,PI*1.5,false)
  outline.holes.push(grip)
  const back=new T.ExtrudeGeometry(outline,{depth:.024,bevelSize:.004,bevelThickness:.004,bevelSegments:2,curveSegments:4})
  back.translate(0,0,-.012)
  const pos=back.attributes.position,normal=back.attributes.normal
  const bent=new T.Vector3()
  // The extruder emits unindexed cap triangles around the handhold. Splitting
  // their normals after bending made every back reflect a diagonal triangle.
  // Transform the original normals by the inverse-transpose of the bend.
  for(let i=0;i<pos.count;i++){
    const u=pos.getX(i)/.186
    pos.setZ(i,pos.getZ(i)+.015*(1-u*u))
    bent.fromBufferAttribute(normal,i)
    bent.x+=.03*u/.186*bent.z
    bent.normalize()
    normal.setXYZ(i,bent.x,bent.y,bent.z)
  }
  back.name='弧形靠背与贯穿式提手'
  // Map mould wear in chair-local metres. Reuse a single scuff field,
  // with an independent offset and polish level for each injection moulding.
  const scuffs=paint(512,512,c=>{
    const rand=seeded(683)
    c.fillStyle='#aaaaaa';c.fillRect(0,0,512,512)
    for(let i=0;i<340;i++){
      const x=rand()*512,y=rand()*512
      const faded=i%3===0
      line(c,x,y,x+rand()**3*63,y+rand()*12-6,faded?'#fffc':'#5556',.8+rand())
    }
  })
  scuffs.wrapS=scuffs.wrapT=T.RepeatWrapping
  scuffs.colorSpace=T.NoColorSpace
  const shell=finish.coat(new T.MeshStandardMaterial({roughnessMap:scuffs,roughness:.83,metalness:0}),'polymer')
  shell.name='注塑椅壳 · 提手抛光与细划痕'
  materials.add(shell)
  // The page block meets both covers, with a low saddle at the binding
  // and a raised fore-edge on the turned page. Scale only the lift per book.
  const notebook=new T.PlaneGeometry(.321,.22,24,6)
  notebook.name='讲义 · 书脊折沟与翘角'
  const sheet=notebook.attributes.position
  for(let i=0;i<sheet.count;i++){
    const u=sheet.getX(i)/.1605,v=sheet.getY(i)/.11
    const swell=sin(PI*Math.sqrt(Math.abs(u)))**2
    const curl=max(0,1-(1-u)*3-(1+v)*.64)**2
    sheet.setZ(i,.014*swell*(1+.17*v)+.024*curl)
  }
  notebook.computeVertexNormals()
  const print=matte(paint(768,512,c=>{
    c.save();c.translate(0,256)
    c.fillStyle='#f7f4e7';c.fillRect(0,0,384,256)
    for(let j=0;j<11;j++)for(let i=0;i<2;i++)line(c,13+i*192,38+j*19,174+i*192,38+j*19,'#b5c4cc',1)
    line(c,192,0,192,256,'#b7ae9a',4)
    label(c,'计算机图形学',14,29,17,'#3e586c',600)
    label(c,'N · L = cos θ',22,78,15,'#324a65',500,'Georgia')
    for(let j=0;j<5;j++)for(let i=0;i<18;i++){
      const x=211+i*7,y=46+j*19
      line(c,x,y+2*sin(i*3),x+7,y+1+sin(i*4)*3,'#586c80',1.4)
    }
    c.restore()
    for(let i=1;i<4;i++){
      c.save();c.translate(i%2*384,i===1?256:0)
      c.fillStyle=['','#f3ede2','#fbfbf9','#d8e5df'][i]
      c.fillRect(0,0,384,256)
      const dye=['','#a44832','#285083','#276159'][i]
      if(i!==2){
        c.fillStyle=dye;c.fillRect(0,0,192,i===3?256:98)
        label(c,i===1?'光照与明暗':'图形学实验',14,43,25,'#faf3db',600)
        label(c,i===1?'LIGHTING':'LAB   03',14,72,17,'#fbdfac')
      }else{
        label(c,'习题与思考',18,32,21,dye,600)
        for(let t=0;t<9;t++)line(c,16,56+21*t,174,56+21*t,'#8e9aa2',1)
      }
      if(i===1)for(let j=0;j<5;j++)line(c,14,126+j*21,158+j%2*15,126+j*21,'#997f68',4)
      if(i===3)for(let j=0;j<4;j++)dot(c,36+j*37,159,15,['#e5e6cc','#daa764','#dc774b','#82868d'][j])
      c.fillStyle=i===2?'#e7dca1':'#c1d0d4';c.fillRect(206,16,164,96)
      dot(c,288,64,34,dye)
      line(c,288,64,336,28,'white',3)
      for(let j=0;j<8;j++)line(c,209,131+14*j,313+(j*43)%53,131+14*j,'#637481',3)
      line(c,192,0,192,256,'#8d7d7233',7)
      c.restore()
    }
  }))
  // Select an atlas quadrant from the physical page width. All four
  // formats remain in the same instanced batch and use the same UV seams.
  const originalPrint=print.onBeforeCompile.bind(print)
  print.customProgramCacheKey=()=>'study-notes-atlas'
  print.onBeforeCompile=(shader,renderer)=>{
    originalPrint(shader,renderer)
    shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`
      #include <uv_vertex>
      float sheetIndex=floor((length(instanceMatrix[0].xyz)-.76)*10.+.5);
      vMapUv=(.988*vMapUv+.006+vec2(mod(sheetIndex,2.),floor(sheetIndex*.5)))*.5;
    `)
  }
  let notes=0
  for(const seat of seats){
    const {deskX:x,originZ:z,yaw}=seat,deskZ=z-.55
    solid(x,deskZ,.986,.56,.745)
    solid(seat.x,seat.z+.022,.503+.47*Math.abs(sin(yaw)),.539+.425*Math.abs(sin(yaw)),.882)
    const tint=[0xfff6ef,0xe1d6c7,0xfffae6,0xf3dfc9][Math.floor(rng()*4)]
    partName="课桌封边与前挡板"
    block(x,.725,deskZ,1,1,1,tint,wood,0,0,0,true,top)
    const apron=[0xa9794c,0x91694b,0xad815d,0xb88e62][Math.floor(scatter()*4)]
    block(x,.695,deskZ,.966,.023,.526,apron,wood)
    block(x,.563,deskZ-.228,.851,.211,.024,0x93a5a8)
    block(x,.676,deskZ-.196,.891,.052,.054,trim)
    partName='焊接置物架与支承横梁'
    for(const edge of [-.201,-.056])rod([x-.43,.531,deskZ+edge],[x+.43,.531,deskZ+edge],.013,steel)
    for(let i=-3;i<=3;i++)rod([x+i*.109,.539,deskZ-.204],[x+i*.109,.539,deskZ-.052],.008,steel,shine,false)
    for(const side of [-1,1]){
      const dx=x+side*.43
      rod([dx,.524,deskZ-.2],[dx,.633,deskZ-.2],.016,steel)
      rod([dx,.524,deskZ-.056],[dx,.633,deskZ-.056],.016,steel)
      partName='桌椅承重架与防滑脚套'
      block(dx,.354,deskZ,.048,.62,.082,trim,shine)
      block(dx,.647,deskZ,.045,.062,.477,0x667986,shine)
      block(dx,.042,deskZ,.056,.042,.451,0x536775,shine)
      for(const dir of [-1,1]){
        block(dx,.028,deskZ+dir*.218,.061,.056,.072,0x233341)
      }
      block(x+side*.38,.615,deskZ-.223,.015,.042,.036,steel,shine)
    }
    chairPose=new T.Matrix4().makeTranslation(seat.x,0,seat.z)
      .multiply(new T.Matrix4().makeRotationY(yaw))
      .multiply(new T.Matrix4().makeTranslation(-x,0,-z))
    for(const side of [-1,1]){
      for(const dir of [-1,1]){
        const foot:Point=[x+side*.222,.026,z+dir*.219]
        rod(foot,[x+side*.18,.416,z+dir*.148],.025,steel)
        rod([foot[0],0,foot[2]],[foot[0],.039,foot[2]],.033,0x182933,basic)
      }
      rod([x+side*.18,.37,z+.142],[x+side*.187,.765,z+.271],.027,steel)
      rod([x+side*.19,.39,z-.172],[x+side*.19,.39,z+.172],.028,steel)
    }
    partName="注塑座椅与沉头紧固件"
    block(x,.408,z,.419,.027,.393,0x263b49)
    block(x,.4305,z,1,1,1,0x34576b,shell,0,0,0,true,pad)
    const seatTint=[0x42677a,0x557d8c,0x3e5c6d,0x456571][Math.floor(scatter()*4)]
    block(x,.704,z+.254,1,1,1,seatTint,shell,.137,0,0,true,back)
    for(const side of [-1,1]){
      rod([x+side*.185,.721,z+.283],[x+side*.185,.721,z+.288],.011,0x405969)
    }
    for(const side of [-1,1])rod([x+side*.185,.721,z+.272],[x+side*.185,.721,z+.284],.025,0x9caab0)
    chairPose=undefined
    // Reserve 25 cm along the student's edge for the seated forearms.
    partName="讲义、课本与签字笔"
    const p=rng(),booksZ=deskZ-.124-.015*p
    if(p<.29){
      const dx=x+(rng()-.5)*.3,angle=.44*(rng()-.5)
      const kind=(++notes)%4,w=.76+kind*.1,d=[.86,.97,.84,.94][kind]
      block(dx,.7465,booksZ,.328*w,.003,.226*d,p<.10?0x99553d:p<.19?0x293831:0x385569,basic,0,angle)
      block(dx,.7525,booksZ,.321*w,.009,.22*d,0xe9dcc1,basic,0,angle)
      block(dx,.7574,booksZ,w,d,.56+p*2.72,0xffffff,print,-PI/2,angle,0,true,notebook)
      if(p<.205){
        const offset=(p<.1?-1:1)*.254,turn=.54*sin(z*5+x*.75)
        const pen=(s:number):Point=>[dx+offset+s*sin(turn),.752,booksZ+s*cos(turn)]
        rod(pen(-.094),pen(-.055),.015,0xb1b8b5)
        rod(pen(.078),pen(.091),.007,0x303e41)
        rod(pen(-.055),pen(.078),.012,p<.061?0x872f21:0x213849)
      }
    }else if(p<.47){
      const dx=x+.234
      block(dx,.757,booksZ,.174,.024,.244,0xe8ddc7)
      block(dx,.771,booksZ,.183,.005,.249,rng()<.5?0x926150:0x2a5768)
      block(dx+.009,.774,booksZ-.045,.088,.001,.016,0xe0cc95)
      block(dx+.009,.774,booksZ-.025,.061,.001,.006,0xe0cc95)
      block(dx-.078,.775,booksZ,.009,.004,.246,0xecce90)
    }
  }

  partName='展板压框与吸声条'
  // A small teaching gallery runs along the right-hand wall, between
  // acoustic fins. Each poster illustrates a different rendering concept.
  const gallery=matte(paint(3072,1344,c=>{
    c.scale(2,2)
    for(let i=0;i<3;i++){
      c.save();c.translate(i*512,0)
      c.fillStyle=['#19425a','#d5bb95','#34645f'][i];c.fillRect(0,0,512,672)
      const ink=i===1?'#393835':'#fff6df'
      label(c,'0'+(i+1)+'  /  GRAPHICS',48,75,24,ink,500)
      label(c,['几何','光照','材质'][i],44,183,86,ink,650)
      label(c,['GEOMETRY','LIGHTING','MATERIALS'][i],49,227,23,ink)
      if(!i){
        for(let j=0;j<13;j++){
          c.strokeStyle=ink;c.lineWidth=1.6;c.beginPath()
          c.ellipse(256,439,147,147*max(.017,Math.abs(cos(j*.24))),.47,0,tau);c.stroke()
          c.beginPath();c.ellipse(256-sin(.47)*cos(j*.24)*147,439+cos(.47)*cos(j*.24)*147,
            147*sin(j*.24),sin(j*.24)*12,.47,0,tau);c.stroke()
        }
      }else sphere(c,256,436,147,i===1?.78:.22,i===2?1:0)
      line(c,40,605,472,605,ink,1)
      label(c,['曲面采样与经纬线','漫反射与表面法线','粗糙度与反射'][i],42,641,19,ink,500)
      label(c,'G Q    /    0'+(i+1),388,639,14,ink,600)
      const grain=seeded(679+i)
      for(let j=0;j<12000;j++){
        c.fillStyle=j%2?'#f2ebcd13':'#13252516'
        c.fillRect(grain()*512,grain()*672,1.2,.75)
      }
      c.restore()
    }
  }))
  const acrylic=matte(undefined,.19,.21)
  acrylic.transparent=true;acrylic.opacity=.087;acrylic.depthWrite=false
  for(let i=0;i<3;i++){
    const z=(i-1)*4.21
    for(const s of [-1,1])for(let j=-1;j<=1;j++)
      block(5.959,2.22,z+s*1.851+j*.091,.072,2.515,.046,0xcba881,wood)
    partName='画框铝压边、哑光卡纸和安装背板'
    panel(5.996,2.159,z+.025,1.30,1.652,wallShade,-PI/2)
    block(5.97,2.192,z,.046,1.368,1.056,0x493e35)
    block(5.919,2.192,z,.063,1.435,1.11,0x684832,wood)
    for(const edge of [-1,1]){
      block(5.87,2.192,z+edge*.541,.076,1.439,.041,0x806143,wood)
      block(5.87,2.192+edge*.698,z,.076,.042,1.05,0x8e704e,wood)
      block(5.840,2.192,z+edge*.518,.018,1.363,.009,0xb89969,shine)
      block(5.840,2.192+edge*.674,z,.018,.009,1.032,0xb89969,shine)
      for(const a of [-1,1])rod([5.84,2.192+edge*.702,z+a*.54],[5.826,2.192+edge*.702,z+a*.54],.013,0x9b907e)
    }
    block(5.87,2.192,z,.036,1.359,1.037,0xf9f3e6)
    const geo=new T.PlaneGeometry(.958,1.257),uv=geo.attributes.uv
    for(let k=0;k<uv.count;k++)uv.setX(k,(i+uv.getX(k))/3)
    block(5.849,2.192,z,1,1,1,0xffffff,gallery,0,-PI/2,0,false,geo)
    panel(5.843,2.192,z,1.027,1.338,acrylic,-PI/2,0,0x7f9da6)
  }
  const pot=turnedPart('陶盆卷口与圈足',[[0,0],[.166,0],[.166,.022],[.16,.031],[.175,.046],[.219,.403],[.232,.409],[.236,.458],[.235,.48],[.229,.487],[.209,.487],[.207,.454],[0,.454]],24)
  partName='釉陶盆与阔叶植栽'
  for(const sign of [-1,1]){
    const x=5.18*sign,z=-7.18
    solid(x,z,.67,.67,1.44)
    block(x,0,z,1,1,1,0xd1c2ac,basic,0,0,0,true,pot)
    rod([x,.456,z],[x,.483,z],.42,0x524233,basic)
    for(let j=0;j<21;j++){
      const a=j*2.399,growth=.4+.66*rng(),span=.14+.21*rng()
      const dx=sin(a)*span,dz=cos(a)*span
      rod([x,.49,z],[x+dx,.43+growth,z+dz],.009,0x3c6234,basic)
      for(let k=0;k<3;k++){
        const t=.46+.24*k,y=.49+(growth-.06)*t
        const lean=.76+.48*rng(),l=.266+.079*rng(),yaw=a+.75*sin(j+k)
        block(x+dx*t+sin(yaw)*sin(lean)*l*.5,y+cos(lean)*l*.5,z+dz*t+cos(yaw)*sin(lean)*l*.5,
          .089,l,.30,[0x326643,0x628137,0x47834b][k],finish.leaf,lean,yaw,.18,true,finish.blade)
      }
    }
  }
  // One InstancedMesh per geometry/material pair. There is no frame-by-frame
  // geometry allocation. Only the slide bitmap changes during the lecture.
  for(const {geo,mat,cast,items,colors,parts} of batches.values()){
    const mesh=new T.InstancedMesh(geo,mat,items.length)
    tagBatch(mesh,'教室',parts)
    for(let i=0;i<items.length;i++){mesh.setMatrixAt(i,items[i]);mesh.setColorAt(i,colors[i])}
    mesh.castShadow=cast;mesh.receiveShadow=mat instanceof T.MeshStandardMaterial
    if(mat===sunscreen)mesh.renderOrder=2 // inside the reflective glazing
    instances.push(mesh);scene.add(mesh)
  }
  batches.clear()
  let page=0
  function update(t:number,index:number){
    foliage.update(t)
    const next=max(0,min(2,Math.floor(index)))
    if(next===page)return
    page=next
    lecture(slide.image.getContext('2d')!,page)
    slide.needsUpdate=true
  }
  function dispose(){
    for(const mesh of instances)mesh.dispose()
    for(const g of geometries)if(g!==finish.blade)g.dispose()
    for(const m of materials)m.dispose()
    for(const tex of textures)tex.dispose()
    foliage.dispose();finish.dispose();sun.shadow.dispose();scene.clear()
    instances.length=0;geometries.clear();materials.clear();textures.clear()
  }
  return {scene,obstacles,seats,update,dispose}
}
