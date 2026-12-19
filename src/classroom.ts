import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

type Ctx=CanvasRenderingContext2D
type Point=[x:number,y:number,z:number]
type Obstacle={x:number,z:number,w:number,d:number,h:number}
type Seat={x:number,z:number}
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
  for(let i=0;i<32;i++)for(let j=0;j<18;j++)dot(c,i*56+18,j*56+14,1.6,'#a1cce72a')
  c.fillStyle=aqua;c.fillRect(88,66,12,44)
  label(c,'计算机图形学    /    光与材质',124,103,44,aqua,600)
  c.textAlign='right';label(c,'南昌大学共青学院',1700,103,37,'#b3d6eb')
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
  for(let i=0;i<27000;i++) {
    c.fillStyle=i%2?'#cce6ce1f':'#18433972'
    c.fillRect(rand()*4096,rand()*1024,1+rand()*3,rand()*4)
  }
}

function oak(c:Ctx){
  const r=seeded(91)
  c.fillStyle='#e6ba88';c.fillRect(0,0,768,384)
  for(let j=0;j<1840;j++){
    const y=r()*384,x=r()*1030-350,len=70+r()*724
    const a=r()*2.5+.5
    c.strokeStyle=r()>.46?'#7d472611':'#fff2c426';c.lineWidth=r()**3*2+.28
    c.beginPath()
    for(let i=0;i<=len;i+=16){
      const k=x+i
      c.lineTo(k,y+a*sin(k*.013+y*.028)+2*sin(k*.006+y*.012)+r()*.65)
    }
    c.stroke()
  }
}

function terrazzo(c:Ctx,seats:Seat[]){
  const r=seeded(86)
  for(let i=0;i<15;i++)for(let j=0;j<20;j++){
    const x=i*80,y=j*80
    c.fillStyle='hsl(39,16%,'+(80+r()*3)+'%)';c.fillRect(x,y,80,80)
    c.fillStyle='#837e7088';c.fillRect(x,y,80,.8);c.fillRect(x,y,.8,80)
    c.fillStyle='#fffded77';c.fillRect(x+.8,y+.8,79,.7);c.fillRect(x+.8,y+.8,.7,79)
  }
  for(let i=0;i<74000;i++){
    c.fillStyle=i%2?'#4e4b392a':'#fffceb6b'
    c.fillRect(r()*1200,r()*1600,.38+r()*1.9,.28+r()*1.17)
  }
  // World-space baked contact shadows, the texture's top is the teaching wall.
  c.save();c.translate(600,800);c.scale(100,100)
  for(const {x,z} of seats){
    falloff(c,x,z-.46,.97,1.03,.27);falloff(c,x,z,.5,.49,.34)
    for(const side of [-1,1]){
      for(const dz of [-.215,.22])falloff(c,x+side*.222,z+dz,.11,.106,.72)
      for(const dz of [-.79,-.34])falloff(c,x+side*.43,z+dz,.16,.132,.68)
      falloff(c,x+side*.43,z-.56,.093,.33,.5)
    }
  }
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

// A distant tree line and academic blocks sit well behind the window openings.
// Separate tree crowns in front of this backdrop give the window view parallax.
function outside(c:Ctx){
  const r=seeded(164)
  const sky=c.createLinearGradient(0,0,0,630)
  sky.addColorStop(0,'#78b8e2');sky.addColorStop(.51,'#d8edf6');sky.addColorStop(1,'#ffebc4')
  c.fillStyle=sky;c.fillRect(0,0,2560,960)
  for(let j=0;j<3;j++){
    c.beginPath();c.moveTo(0,960)
    for(let x=0;x<2580;x+=6)c.lineTo(x,412+49*j+sin(x*.012+2*j)*36+sin(x*.03)*10+r()*8)
    c.lineTo(2580,960);c.fillStyle=['#b6ccca','#96b7b0','#759e88'][j];c.fill()
  }
  for(let block=0;block<6;block++){
    const x=block*472-24,y=391+116*r(),w=396
    c.fillStyle='#d7bc9e';c.fillRect(x,y,w,430)
    c.fillStyle='#af6454';c.fillRect(x-8,y-10,w+16,17)
    c.fillStyle='#ffedd4';c.fillRect(x+122,y-29,148,29)
    c.fillStyle='#9d6b55';c.fillRect(x+116,y-36,160,7)
    for(let j=0;j<6;j++)for(let i=0;i<9;i++){
      const u=x+i*44,v=y+9+j*62
      c.fillStyle='#f1e4ce';c.fillRect(u,v,44,59)
      c.fillStyle=r()>.42?'#88a7b8':'#537488';c.fillRect(u+7,v+6,29,39)
      c.fillStyle='#d8d1c1';c.fillRect(u+21,v+6,2,39);c.fillRect(u+7,v+16,29,2)
      c.fillStyle='#c19375';c.fillRect(u,v,44,4)
    }
  }
  for(let i=0;i<1900;i++){
    const x=r()*2560,y=689+sin(.013*x)*45+r()*320
    dot(c,x,y,r()*34,'hsl('+(78+r()*43)+',26%,'+(32+r()*30)+'%)')
  }
}
function crown(c:Ctx){
  const r=seeded(501)
  function twig(x:number,y:number,length:number,a:number,depth:number){
    const u=x+length*sin(a),v=y-length*cos(a)
    line(c,x,y,u,v,'#514639',max(1,depth**2*.52))
    if(depth)for(const sign of [-1,1])twig(u,v,length*(.64+.23*r()),a+sign*(.27+r()*.56),depth-1)
    else for(let i=0;i<80;i++){
      const t=r()*tau,d=r()**.8*74
      dot(c,u+cos(t)*d,v+sin(t)*d*.66,2+6*r(),'hsl('+(65+r()*45)+',39%,'+(32+r()*32-sin(t)*12)+'%)')
    }
  }
  twig(347,814,184,.08,6)
}

// Transparent surfaces and emissive screens stay separate from the shared
// batches. A chair leg, wall panel and light casing can share one box draw.
export function createClassroom(){
  const scene=new T.Scene(),obstacles:Obstacle[]=[],seats:Seat[]=[]
  scene.name='计算机图形学教室'
  scene.background=new T.Color(0xc6e6fa)
  const rng=seeded(378)
  for(let j=0;j<5;j++)for(const sign of [1,-1])for(const x of [1.32,2.36,3.56,4.60]){
    seats.push({x:x*sign,z:-2.36+1.95*j})
  }
  const textures=new Set<T.CanvasTexture>(),geometries=new Set<T.BufferGeometry>()
  const materials=new Set<T.Material>(),instances:T.InstancedMesh[]=[]
  function paint(w:number,h:number,draw:Draw){
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
    draw(canvas.getContext('2d')!)
    const map=new T.CanvasTexture(canvas)
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;textures.add(map)
    return map
  }
  function matte(map?:T.Texture,roughness=.66,metalness=.045){
    const m=new T.MeshStandardMaterial({map:map??null,roughness,metalness})
    materials.add(m);return m
  }
  function unlit(map?:T.Texture){
    const m=new T.MeshBasicMaterial({map:map??null,toneMapped:false})
    materials.add(m);return m
  }
  const basic=matte(),wood=matte(paint(768,384,oak),.46),shine=matte(undefined,.39,.33)
  const light=unlit(),plaster=0xeae8df,trim=0x536573,steel=0x475660,teal=0x275165,linen=0xfff8ea
  const unit=new T.BoxGeometry(),plane=new T.PlaneGeometry(),pole=new T.CylinderGeometry(.5,.5,1,10)
  type Batch={geo:T.BufferGeometry,mat:T.Material,cast:boolean,items:T.Matrix4[],colors:T.Color[]}
  const batches=new Map<string,Batch>()
  const transform=new T.Object3D()
  function place(geo:T.BufferGeometry,mat:T.Material,color:number,cast=true){
    geometries.add(geo)
    const key=geo.id+'.'+mat.uuid+'.'+cast
    if(!batches.has(key))batches.set(key,{geo,mat,cast,items:[],colors:[]})
    const batch=batches.get(key)!
    transform.updateMatrix()
    batch.items.push(transform.matrix.clone());batch.colors.push(new T.Color(color))
  }
  function block(x:number,y:number,z:number,w:number,h:number,d:number,color:number,mat:T.Material=basic,
    rx=0,ry=0,rz=0,cast=true,geo:T.BufferGeometry=unit){
    transform.position.set(x,y,z);transform.scale.set(w,h,d)
    transform.rotation.set(rx,ry,rz,'YXZ');place(geo,mat,color,cast)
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
  // depth map handles window mullions, blades of the curtains and furniture.
  const sun=new T.DirectionalLight(0xffdb9d,3.6)
  sun.position.set(-18,8.2,6.7);sun.target.position.set(0,0,0)
  sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
  Object.assign(sun.shadow.camera,{left:-10.3,right:10.3,top:8.5,bottom:-6,near:.6,far:35})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.bias=-.00013;sun.shadow.normalBias=.011
  sun.shadow.autoUpdate=false;sun.shadow.needsUpdate=true
  const diffuse=new T.HemisphereLight(0xfffaf4,0xdacdbd,1.86)
  const skylight=new T.DirectionalLight(0xc9e6ff,1.05)
  skylight.position.set(-8,6,-2)
  const overhead=new T.DirectionalLight(0xfff7ea,.76)
  overhead.position.set(3,7,5)
  scene.add(diffuse,sun,sun.target,skylight,overhead)
  const screenSpill=new T.PointLight(0x8bcfff,3.6,4.5)
  screenSpill.position.set(0,2,-7.4);scene.add(screenSpill)

  panel(0,0,0,12,16,matte(paint(1200,1600,c=>terrazzo(c,seats)),.53),0,-PI/2)
  block(0,3.88,0,12.3,.16,16.2,0xf8f6ed)
  block(0,1.9,-8.09,12.2,3.8,.18,plaster)
  block(6.09,1.9,0,.18,3.8,16,plaster)
  solid(0,-8.09,12.2,.18,3.8);solid(6.09,0,.18,16,3.8);solid(-6.09,0,.18,16,3.8)
  for(const sign of [-1,1]){
    block(sign*3.57,1.9,8.09,4.86,3.8,.18,plaster)
    solid(sign*3.57,8.09,4.86,.18,3.8)
    block(5.963*sign,.45,0,.074,.90,16,0xb7c9c3)
    block(5.938*sign,.912,0,.118,.049,16,trim)
    block(5.931*sign,.068,0,.126,.136,16,0x45555b)
    block(5.93*sign,3.655,0,.145,.29,16,0xe2e2d9)
    block(sign*3.57,.071,7.946,4.86,.142,.108,trim)
    block(sign*1.122,1.21,7.99,.104,2.42,.25,trim)
  }
  block(0,3.10,8.09,2.3,1.4,.18,plaster)
  block(0,2.41,7.99,2.36,.114,.25,trim)
  block(0,.071,-7.951,12,.142,.098,trim)
  // A short return and landing let the player see a corridor through the door.
  block(0,-.051,9.6,12,.1,3.2,0xd7d4c4)
  block(0,1.9,11.19,12,3.8,.16,plaster)
  block(0,.47,11.06,12,.94,.12,0x668780)
  block(0,3.82,9.6,12,.11,3.2,plaster)
  const exit=unlit(paint(512,140,c=>{
    c.fillStyle='#137052';c.fillRect(0,0,512,140);c.textAlign='center'
    label(c,'←  安全出口  EXIT',256,92,54,'white',700)
  }))
  block(0,2.72,7.915,.90,.26,.13,trim);panel(0,2.72,7.847,.87,.238,exit,PI)

  // Four bays of sliding aluminium windows and folded fabric drapes.
  block(-6.09,.472,0,.18,.944,16,plaster)
  block(-6.09,3.586,0,.18,.428,16,plaster)
  const cloth=matte(undefined,.95),curtain=new T.PlaneGeometry(.72,2.77,40,10)
  const cp=curtain.attributes.position
  for(let i=0;i<cp.count;i++){
    const u=cp.getX(i),v=cp.getY(i),a=u*52+.7*sin(v*1.9+u)
    cp.setXYZ(i,u*(1-.19*Math.exp(-((v+.35)**2)*4)),v+.014*cos(a),.058*sin(a)+.05*cos(v*2.6))
  }
  curtain.computeVertexNormals();cloth.side=T.DoubleSide
  for(let i=0;i<=4;i++){
    const z=-8+4*i
    block(-6.08,2.15,z,.21,2.47,.54,plaster)
    block(-5.892,2.15,z,.079,2.5,.087,trim)
    if(i>0&&i<4){
      block(-5.76,2.125,z,1,1,1,0x74989b,cloth,0,PI/2,0,true,curtain)
      block(-5.67,1.783,z,.065,.08,.59,0x576f76)
    }
    if(i===4)continue
    const mid=z+2
    block(-5.936,.966,mid,.414,.095,3.55,0xe0dfd8)
    block(-5.971,2.16,mid-1.69,.12,2.4,.1,trim)
    block(-5.971,2.16,mid+1.69,.12,2.4,.1,trim)
    for(const y of [1.04,2.83,3.34])block(-5.955,y,mid,.132,.058,3.44,0x758289,shine)
    for(const offset of [-.847,0,.847]){
      block(-5.973,2.18,mid+offset,.095,2.31,.048,0x778992,shine)
      block(-5.92,2.18,mid+offset-.021,.012,2.3,.014,0xd4dedf)
    }
    for(const s of [-1,1])rod([-5.886,1.75,mid+s*.087],[-5.886,1.99,mid+s*.087],.026,steel)
    block(-5.81,3.549,mid,.365,.2,4,0xcfd3ca)
    block(-5.79,3.437,mid,.219,.044,4,0x52636c)
  }
  solid(-5.893,0,.33,16,.98)
  const backdrop=unlit(paint(2560,960,outside))
  panel(-31,2.8,0,112,42,backdrop,PI/2)
  const tree=unlit(paint(704,816,crown))
  tree.alphaTest=.52
  for(let i=0;i<8;i++){
    const size=6+rng()*4
    panel(-10-rng()*4,-1.40+rng()*2.1,-19+i*5.4,size*.91,size,tree,PI/2,0,i%2?0xfdf8df:0xb8cfc8)
  }

  // Recessed acoustic ceiling, suspended LED bars, air returns and projector.
  for(let i=-9;i<=9;i++)block(i*.6,3.787,0,.014,.017,16,0xc0c4c2,basic,0,0,0,false)
  for(let i=-6;i<=6;i++)block(0,3.787,i*1.2,12,.017,.015,0xc0c4c2,basic,0,0,0,false)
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
  rod([0,3.34,-3.78],[0,3.8,-3.78],.053,steel)
  block(0,3.26,-3.78,.49,.16,.351,0xe0e3de)
  block(0,3.264,-3.601,.28,.096,.011,0x334347)
  for(let i=-6;i<=6;i++)block(i*.019,3.264,-3.594,.009,.092,.009,0x657479)
  rod([.13,3.256,-3.95],[.13,3.256,-3.996],.119,0x1e343e)
  rod([.13,3.256,-3.996],[.13,3.256,-4],.081,0xcef3ff,light)

  // Real chalk runners frame a bright, colour-stable central screen.
  const board=matte(paint(4096,1024,blackboard),.91)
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
  block(0,2.26,-7.796,4.9,2.793,.102,0x17252d)
  block(0,3.689,-7.771,5.02,.119,.174,0xc6cece)
  block(0,.856,-7.73,4.918,.05,.126,trim)
  const slide=paint(1792,1008,c=>lecture(c,0))
  panel(0,2.26,-7.738,4.76,2.6775,unlit(slide))
  solid(0,-7.821,10.23,.36,3.62)
  // Front wall speakers and timber acoustic slats.
  for(const sign of [-1,1]){
    for(let i=0;i<6;i++)block(sign*(5.215+i*.131),1.9,-7.94,.079,3.79,.091,0xad977e,wood)
    block(sign*5.5,3.01,-7.773,.297,.496,.258,0x27333a)
    for(const dy of [-.07,.118]){
      rod([sign*5.5,3.01+dy,-7.642],[sign*5.5,3.01+dy,-7.63],dy>0?.096:.198,0x121c23)
      rod([sign*5.5,3.01+dy,-7.63],[sign*5.5,3.01+dy,-7.622],dy>0?.039:.082,0x4b555d)
    }
  }
  // Lectern with an inset monitor, microphone, touch console and nameplate.
  solid(-3.31,-5.85,1.7,.805,1.3)
  block(-3.31,.058,-5.85,1.52,.724*.16,.707,steel)
  block(-3.31,.51,-5.85,1.454,.871,.622,0xb18b69,wood)
  block(-3.31,.49,-5.524,1.146,.752,.036,teal)
  for(const x of [-3.96,-2.66])for(let i=-1;i<=1;i++)block(x+i*.05,.52,-5.513,.02,.813,.033,0xf5e3c5,wood)
  block(-3.31,.957,-5.85,1.692,.062,.802,0xecd1b4,wood)
  block(-3.31,.903,-5.85,1.589,.04,.708,0x3b4a4d)
  const nameplate=matte(paint(768,200,c=>{
    c.fillStyle='#e5ddc7';c.fillRect(0,0,768,200);c.textAlign='center'
    label(c,'南昌大学共青学院',384,96,77,'#16374b',650,chalk)
    label(c,'GONGQING COLLEGE OF NANCHANG UNIVERSITY',384,154,24,'#24465d',550)
  }))
  panel(-3.31,.586,-5.504,.975,.254,nameplate)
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
  const back=new RoundedBoxGeometry(.476,.294,.033,1,.016)
  const shell=matte(undefined,.514,.028)
  const print=matte(paint(384,256,c=>{
    c.fillStyle='#f7f4e7';c.fillRect(0,0,384,256)
    for(let j=0;j<11;j++)for(let i=0;i<2;i++)line(c,13+i*192,38+j*19,174+i*192,38+j*19,'#b5c4cc',1)
    line(c,192,0,192,256,'#b7ae9a',4)
    label(c,'计算机图形学',14,29,17,'#3e586c',600)
    label(c,'N · L = cos θ',22,78,15,'#324a65',500,'Georgia')
    for(let j=0;j<5;j++)for(let i=0;i<18;i++){
      const x=211+i*7,y=46+j*19
      line(c,x,y+2*sin(i*3),x+7,y+1+sin(i*4)*3,'#586c80',1.4)
    }
  }))
  for(const {x,z} of seats){
    const deskZ=z-.55
    solid(x,deskZ,.986,.56,.745);solid(x,z,.495,.515,.882)
    const tint=[0xfff6ef,0xeee9df,0xfffeef,0xf8f2e3][Math.floor(rng()*4)]
    block(x,.725,deskZ,1,1,1,tint,wood,0,0,0,true,top)
    block(x,.695,deskZ,.966,.023,.526,0x946b45,wood)
    block(x,.563,deskZ-.228,.851,.211,.024,0x93a5a8)
    block(x,.676,deskZ-.196,.891,.052,.054,trim)
    for(const side of [-1,1]){
      const dx=x+side*.43
      block(dx,.354,deskZ,.048,.62,.082,trim,shine)
      block(dx,.647,deskZ,.045,.062,.477,0x667986,shine)
      block(dx,.042,deskZ,.056,.042,.451,0x536775,shine)
      for(const dir of [-1,1]){
        block(dx,.028,deskZ+dir*.218,.061,.056,.072,0x233341)
        const foot:Point=[x+side*.222,.026,z+dir*.219]
        rod(foot,[x+side*.18,.416,z+dir*.148],.025,steel)
        rod([foot[0],0,foot[2]],[foot[0],.039,foot[2]],.033,0x182933,basic)
      }
      rod([x+side*.18,.37,z+.142],[x+side*.187,.765,z+.271],.027,steel)
      rod([x+side*.19,.39,z-.172],[x+side*.19,.39,z+.172],.028,steel)
    }
    block(x,.414,z,.427,.033,.403,0x263b49)
    block(x,.4305,z,1,1,1,0x34576b,shell,0,0,0,true,pad)
    block(x,.704,z+.254,1,1,1,0x42677a,shell,.137,0,0,true,back)
    block(x,.806,z+.286,.322,.014,.012,0x73919b)
    for(const side of [-1,1])rod([x+side*.185,.721,z+.272],[x+side*.185,.721,z+.284],.025,0x9caab0)
    // Reserve 25 cm along the student's edge for the seated forearms.
    const p=rng(),booksZ=deskZ-.135
    if(p<.29){
      const dx=x+(rng()-.5)*.31,angle=.3*(rng()-.5)
      block(dx,.7505,booksZ,.328,.011,.226,0x385569,basic,0,angle)
      panel(dx,.757,booksZ,.321,.22,print,angle,-PI/2)
      rod([dx+.185,.752,booksZ-.105],[dx+.212,.752,booksZ+.078],.012,0x225584)
    }else if(p<.47){
      const dx=x+.234
      block(dx,.757,booksZ,.174,.024,.244,0xe8ddc7)
      block(dx,.771,booksZ,.183,.005,.249,rng()<.5?0x926150:0x2a5768)
      block(dx-.078,.775,booksZ,.009,.004,.246,0xecce90)
    }
  }

  // A small teaching gallery runs along the right-hand wall, between
  // acoustic fins. Each poster illustrates a different rendering concept.
  const gallery=matte(paint(1536,672,c=>{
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
      c.restore()
    }
  }))
  for(let i=0;i<3;i++){
    const z=(i-1)*4.21
    for(const s of [-1,1])for(let j=-1;j<=1;j++)
      block(5.959,2.22,z+s*1.851+j*.091,.072,2.515,.046,0xcba881,wood)
    block(5.924,2.192,z,.095,1.431,1.11,trim)
    block(5.866,2.192,z,.025,1.366,1.045,0xf9f3e6)
    const geo=new T.PlaneGeometry(.958,1.257),uv=geo.attributes.uv
    for(let k=0;k<uv.count;k++)uv.setX(k,(i+uv.getX(k))/3)
    block(5.85,2.192,z,1,1,1,0xffffff,gallery,0,-PI/2,0,false,geo)
  }
  for(const sign of [-1,1]){
    const x=5.18*sign,z=-7.18
    solid(x,z,.67,.67,1.44)
    rod([x,0,z],[x,.466,z],.424,0xd1c2ac,basic)
    rod([x,.403,z],[x,.487,z],.468,0xe3d3bf,basic)
    rod([x,.479,z],[x,.491,z],.423,0x524233,basic)
    for(let j=0;j<27;j++){
      const a=j*2.399,growth=.4+.66*rng(),span=.14+.21*rng()
      const dx=sin(a)*span,dz=cos(a)*span
      rod([x,.49,z],[x+dx,.43+growth,z+dz],.009,0x3c6234,basic)
      for(let k=0;k<3;k++){
        const t=.46+.24*k,y=.49+(growth-.06)*t
        block(x+dx*t+sin(a)*.055,y,z+dz*t+cos(a)*.055,.096,.013,.255,
          [0x426c3f,0x63924f,0x82a54f][k],basic,-.43+.34*rng(),a+.72*sin(j+k),.19)
      }
    }
  }
  // One InstancedMesh per geometry/material pair. There is no frame-by-frame
  // geometry allocation. Only the slide bitmap changes during the lecture.
  for(const {geo,mat,cast,items,colors} of batches.values()){
    const mesh=new T.InstancedMesh(geo,mat,items.length)
    mesh.name='教室 · '+(mat===wood?'木作':mat===shine?'五金':mat===light?'照明':mat===shell?'座椅':'陈设')
    for(let i=0;i<items.length;i++){mesh.setMatrixAt(i,items[i]);mesh.setColorAt(i,colors[i])}
    mesh.castShadow=cast;mesh.receiveShadow=mat instanceof T.MeshStandardMaterial
    instances.push(mesh);scene.add(mesh)
  }
  batches.clear()
  let page=0
  function update(_t:number,index:number){
    const next=max(0,min(2,Math.floor(index)))
    if(next===page)return
    page=next
    lecture(slide.image.getContext('2d')!,page)
    slide.needsUpdate=true
  }
  function dispose(){
    for(const mesh of instances)mesh.dispose()
    for(const g of geometries)g.dispose()
    for(const m of materials)m.dispose()
    for(const tex of textures)tex.dispose()
    sun.shadow.dispose();scene.clear()
    instances.length=0;geometries.clear();materials.clear();textures.clear()
  }
  return {scene,obstacles,seats,update,dispose}
}
