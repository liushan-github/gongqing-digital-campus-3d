import * as T from 'three'
import {interiorMaterials,windowTrees,mitredStock,turnedPart,tagBatch,windowGlass} from './interiorMaterials'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {textureURL} from './resources'

type Point={x:number,z:number}
type Obstacle=Point&{w:number,d:number,h:number}
type Shelf=Point&{name:string}
type Tile=[number,number,number,number]
type Context=CanvasRenderingContext2D
const {sin,cos,PI}=Math
const categories=['文学艺术','计算机科学','历史文化','经济管理']
const titles=[
  '边城 春水 诗经 山居笔记 朝花夕拾 呐喊 飞鸟集 写作课 美学散步 人间草木 围城 艺术的故事',
  '计算机网络 数据结构 算法导论 操作系统 人工智能 图形学 离散数学 数据库系统 软件工程 程序设计 编译原理 机器学习',
  '史记 国史大纲 中国通史 中国文化史 丝绸之路 山海经 万历十五年 世界简史 资治通鉴 文明史 中国建筑史 唐诗鉴赏',
  '经济学原理 组织行为学 宏观经济学 管理学 会计基础 商业伦理 经济史 市场营销 财务管理 统计学 国际贸易 博弈论'
].map(s=>s.split(' '))

const palette=['#142f48','#b85034','#ffcc48','#c0dce6','#ece7d9','#4076a8','#3e776c',
    '#7e283e','#ef713c','#c4cbd1','#79a8a0','#252334','#d9b579','#5a5368','#174b49','#fdf8eb']

// Each subject gets sixteen designs. Extra editions use a second colourway.
const edition=(j:number)=>j%12+(j>=36&&j%12<4?12:0)
const jacketDye=(k:number,n:number)=>(k*3+n*7+5)%16
const darkInk=(id:number)=>[2,3,4,9,10,12,15].includes(id)

// The same texture atlas serves the physical spines, end caps, wayfinding
// boards and terminals. Inset UVs keep adjacent tiles out of the mip chain.
function drawAtlas(c:Context,jackets:number[]){
  const fonts='"PingFang SC","Microsoft YaHei",sans-serif'
  function text(s:string,x:number,y:number,size:number,ink:string,max:number,face=fonts){
    c.fillStyle=ink;c.font='600 '+size+'px '+face;c.textAlign='center';c.textBaseline='middle'
    c.fillText(s,x,y,max)
  }
  function fill(x:number,y:number,w:number,h:number,color:string){
    c.fillStyle=color;c.fillRect(x,y,w,h)
  }
  for(let k=0;k<4;k++){
    for(let j=0;j<64;j++){
      const x=j*32,y=k*224,id=jacketDye(k,edition(j))
      jackets.push(id)
      fill(x,y,32,224,palette[id])
      const ink=darkInk(id)?'#262826':'#fff0c9'
      const name=titles[k][j%12]
      const style=(j*23+k*7+id)%10
      if(style===0)fill(x+4,y+16,24,3,ink)
      if(style===1){
        fill(x+1,y+21,30,38,'#ebdfc9')
        text(name,x+16,y+36,9,'#363e3e',28)
        text(String(j+1),x+16,y+96,17,ink,25)
      }else if(style===2){
        c.save();c.translate(x+16,y+88);c.rotate(-Math.PI/2);text(name,0,0,15,ink,132);c.restore()
      }else if(style===6||style===7){
        const band=style===6?'#f2e6cd':'#223d40'
        fill(x,y+13,32,116,band)
        fill(x+3,y+18,26,2,palette[id])
        Array.from(name).forEach((ch,i)=>text(ch,x+16,y+33+i*17,14,style===6?'#343733':'#efe0bd',22))
        fill(x+3,y+123,26,2,palette[id])
      }else if(style===8){
        for(const offset of [12,17,127,132])fill(x+2,y+offset,28,2,'#d5b370')
        text(String(j+1).padStart(2,'0'),x+16,y+38,19,ink,24,'Georgia,serif')
        c.save();c.translate(x+16,y+88);c.rotate(-PI/2);text(name,0,0,13,ink,67);c.restore()
      }else{
        if(style===3)fill(x,y+2,32,23,'#152e3b90')
        if(style===9)fill(x,y+134,32,90,'#24343275')
        Array.from(name).forEach((ch,i)=>text(ch,x+16,y+(style===4?23:37)+i*(style===5?16:19),style===5?13:17,ink,22))
      }
      const labelY=y+150+(j*13+id)%31,tagW=style%3===0?22:30
      fill(x+16-tagW/2,labelY,tagW,24+style,['#f2eddb','#d4ccad','#e5e3de'][j%3])
      fill(x+16-tagW/2,labelY+1,tagW,style%2?3:6,['#a14530','#367392','#568064','#c59b45'][k])
      text(['I2','TP','K1','F2'][k]+j,x+16,labelY+14,9,'#26302f',tagW-3)
      for(let n=0;n<7;n++)fill(x+8+2*n,labelY+19,n%3?1:1.7,4,'#373c3b')
      if(labelY<y+169)text(['文','研','典','商'][k],x+16,y+209,11,ink,20)
      const g=c.createLinearGradient(x,0,x+32,0)
      g.addColorStop(0,'#080403ae');g.addColorStop(.13,'#fffde534')
      g.addColorStop(.28,'#ffffff00');g.addColorStop(.78,'#36170512');g.addColorStop(1,'#160904a8')
      c.fillStyle=g;c.fillRect(x,y,32,224)
      const foot=c.createLinearGradient(0,y+194,0,y+224)
      foot.addColorStop(0,'#160a0400');foot.addColorStop(1,'#160a048c')
      c.fillStyle=foot;c.fillRect(x,y+194,32,30)
    }
    const x=k*512
    fill(x,896,512,144,'#124741')
    fill(x+20,906,5,124,'#c99d5d')
    text('0'+(k+1),x+95,966,74,'#ead497',125,'Georgia,serif')
    text(categories[k],x+325,950,53,'#fff7df',320)
    text(['LITERATURE & ART','COMPUTER SCIENCE','HISTORY & CULTURE','ECONOMICS'][k],x+325,1005,20,'#e9d2a5',314)
  }
  const green='#153e39',ivory='#fff4d6',gold='#edca8a'
  fill(0,1040,1024,544,green)
  // Open-book emblem
  c.strokeStyle=gold;c.lineWidth=8
  for(const s of [-1,1]){
    c.beginPath();c.moveTo(512,1211);c.lineTo(512,1116)
    c.quadraticCurveTo(512+s*29,1088,512+s*77,1094)
    c.lineTo(512+s*77,1188);c.quadraticCurveTo(512+s*36,1182,512,1211);c.stroke()
    c.beginPath();c.moveTo(512+s*95,1110);c.lineTo(512+s*95,1208);c.lineTo(512+s*32,1214);c.stroke()
  }
  text('南昌大学共青学院',512,1294,60,ivory,850,'"Songti SC",serif')
  text('图  书  馆',512,1415,106,gold,810,'"Songti SC",serif')
  text('GONGQING COLLEGE    ·    LIBRARY',512,1520,28,gold,910,'Georgia,serif')
  // This strip is shared by 64 front covers and keeps the existing
  // 2048-square atlas. Use larger typographic forms for distant mip levels.
  for(let k=0;k<4;k++)for(let n=0;n<16;n++){
    const x=n*32+(k%2)*512,y=1584+Math.floor(k/2)*48,id=jacketDye(k,n)
    const ink=darkInk(id)?'#1b242c':'#fcf7e9',accent=palette[(id+5)%16]
    c.save();c.translate(x,y)
    fill(0,0,32,48,palette[id])
    const title=titles[k][n%12],family='"Songti SC",serif'
    if(k===0){
      if(n%2)fill(10,0,22,48,'#f8f5ea')
      c.fillStyle=accent;c.beginPath();c.arc(12,32,6+n%4,0,2*PI);c.fill()
      fill(0,37,32,11,'#20362cc0')
      Array.from(title).forEach((ch,i)=>text(ch,23,8+6*i,5,n%2?'#2f2524':ink,7,family))
    }else if(k===1){
      fill(0,1,32,15,n%2?'#192335':'#f1f3ef')
      text(title,17,9,6,n%2?ivory:'#112331',25)
      for(let i=0;i<4;i++)for(let j=0;j<4;j++)if((i*7+j+n)%3)
        fill(6+i*5,20+j*5,4,4,i%2?accent:ink)
    }else if(k===2){
      if(n%3===0){c.strokeStyle=gold;c.lineWidth=.9;c.strokeRect(4,3,25,42)}
      if(n%3===1)fill(0,11,32,37,'#f3e6cb')
      const pigment=n%3===1?'#362918':ink
      text(title,17,16,5,pigment,25,family)
      for(let j=0;j<3;j++)for(let m=0;m<23;m++){
        const h=4+3*sin((m+n)*.25+j)+2*cos(m*.55)
        fill(5+m,38-h-j*2,1,1.5,pigment)
      }
      fill(22,39,4,4,'#bf4529')
    }else{
      text('VOL '+(n+1),10,6,3,ink,13)
      text(title,17,13,5,ink,26)
      for(let j=0;j<5;j++){
        const h=5+((n*3+j*8)%17)
        fill(5+j*4.5,42-h,3.6,h,j%2?accent:ink)
      }
    }
    fill(0,0,2.2,48,'#17080840')
    c.restore()
  }
  for(let k=0;k<2;k++){
    const x=1024+k*512
    fill(x,1040,512,640,'#ebf3e8');fill(x,1040,512,86,green)
    text('共青学院图书馆',x+256,1086,34,ivory,450)
    text(k?'自助还书':'自助借书',x+256,1207,58,green,450)
    text(k?'RETURN':'BORROW',x+256,1266,22,'#57716e',450)
    c.fillStyle='#b4d5c9';c.beginPath();c.arc(x+256,1390,85,0,2*PI);c.fill()
    fill(x+203,1355,106,70,green);fill(x+212,1366,88,12,gold)
    fill(x+212,1397,36,12,ivory)
    text('请放置校园卡',x+256,1520,32,green,420)
    fill(x+42,1580,428,65,green);text('开始办理',x+256,1614,31,ivory,400)
  }
  for(const [i,s] of ['综合阅览区  ↑','出口  ↑','自助借还','请保持安静'].entries()){
    const x=i*512
    fill(x,1680,512,168,green)
    text(s,x+256,1740,56,ivory,438)
    text(['READING AREA','EXIT','SELF SERVICE','QUIET ZONE'][i],x+256,1804,23,gold,435)
  }
  fill(0,1850,1024,198,'#bcb398')
  text('读 万 卷 书    行 万 里 路',512,1947,65,'#4c3e2d',945,'"STKaiti","Songti SC",serif')
  // Four face-out display jackets use the last 384 px of this atlas.
  for(let i=0;i<4;i++){
    const x=1664+96*i,y=1850
    const ground=['#974022','#215465','#87683d','#38573f'][i]
    fill(x,y,96,144,ground)
    fill(x+5,y,2,144,'#270e0477')
    fill(x+9,y,1,144,'#f3dec88a')
    fill(x+12,y+12,80,1,gold)
    text(['边城','图形学','中国建筑史','经济学原理'][i],x+52,y+39,19,ivory,76,'"Songti SC",serif')
    for(let b=0;b<16;b++){
      const d=b*3+i*5
      fill(x+17+b*4,y+80+12*sin(d*.22),3,18+9*cos(d*.33),b%3?gold:ivory)
    }
    fill(x+12,y+118,80,1,gold)
    text('馆藏精选',x+52,y+130,8,ivory,54)
  }
  // Two spreads in the unused strip of the atlas. The centre fold shades
  // both leaves, with a separate highlight along each curl.
  for(let i=0;i<2;i++){
    const x=1024+i*320
    const paper=c.createLinearGradient(x,0,x+320,0)
    for(const [p,t] of [[0,'#eee3cc'],[.32,'#fff9e9'],[.5,'#bfae93'],[.67,'#fff9e9'],[1,'#eee3cc']] as const)
      paper.addColorStop(p,t)
    c.fillStyle=paper;c.fillRect(x,1850,320,198)
    text(i?'中国建筑史':'山居笔记',x+80,1916,18,green,116,'"Songti SC",serif')
    fill(x+61,1936,38,2,'#bf7950')
    text(i?'梁思成':'余秋雨',x+80,1955,10,green,96)
    for(let line=0;line<14;line++){
      const y=1887+line*10
      if(line===4)fill(x+183,y-2,79,7,'#edcf87')
      fill(x+183,y,line%5===4?68:109,2,'#776b59')
    }
    text('序',x+193,1871,12,green,30)
  }
}

export function createLibrary(outdoor?:T.Scene):{
  scene:T.Scene,obstacles:Obstacle[],seats:Point[],shelves:Shelf[],
  update:(t:number,slide:number)=>void,dispose:()=>void
}{
  const scene=new T.Scene(),room=new T.Group()
  scene.name='南昌大学共青学院图书馆';scene.add(room)
  scene.background=new T.Color(0xd8edfb)
  scene.fog=new T.FogExp2(0xeaf1e7,.012)
  const obstacles:Obstacle[]=[],seats:Point[]=[],shelves:Shelf[]=[]
  const textures=new Set<T.Texture>()
  const finish=interiorMaterials(scene,true)
  const foliage=windowTrees(scene,outdoor,true)
  let seed=198503
  function r(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  function canvas(w:number,h:number,paint:(c:Context)=>void){
    const cv=document.createElement('canvas')
    cv.width=w;cv.height=h;paint(cv.getContext('2d')!)
    const map=new T.CanvasTexture(cv)
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=6;textures.add(map)
    return map
  }
  const jackets:number[]=[]
  const atlas=canvas(2048,2048,c=>drawAtlas(c,jackets))
  const wood=finish.wood
  const matte=finish.coat(new T.MeshStandardMaterial({roughness:.75}))
  const metal=finish.coat(new T.MeshStandardMaterial({roughness:.31,metalness:.54}))
  const exteriorWall=new T.MeshStandardMaterial({roughness:.86})
  const bulbs=new T.MeshBasicMaterial({color:new T.Color(3.8,3.25,2.38)})
  const glass=windowGlass(true)
  const railGeo=mitredStock('铣边板与压条',.013)
  // Cut the radius in metres before normalising for instancing. Scaling a
  // rounded unit cube would stretch the end fillets along the entire plank.
  const plank=new RoundedBoxGeometry(2.085,.035,.324,1,.006)
  plank.scale(1/2.085,1/.035,1/.324);plank.name='层板 · 六毫米圆弧收边'
  const upright=new RoundedBoxGeometry(.038,2.12,.321,1,.007)
  upright.scale(1/.038,1/2.12,1/.321);upright.name='立板 · 七毫米圆弧收边'
  const panelGeo=mitredStock('墙板与收口缝',.00065)
  const roundGeo=new RoundedBoxGeometry(1,1,1,2,.088)
  roundGeo.name='翻边软座与封边桌板'
  const cylinder=new T.CylinderGeometry(.5,.5,1,14)
  cylinder.name='支承圆管与十字螺柱'
  const potGeo=turnedPart('陶盆 · 底足、腹线与卷唇',[
    [0,-.5],[.33,-.5],[.37,-.49],[.38,-.43],[.47,.23],[.48,.375],[.5,.38],[.5,.46],[.492,.5],[.458,.5],[.448,.44],[.446,.38]
  ],24)
  const shadeGeo=turnedPart('绿釉灯罩 · 内翻边、滚筋与穿线颈',[
    [.471,-.48],[.5,-.47],[.50,-.414],[.486,-.385],[.48,-.334],
    [.444,-.221],[.383,.051],[.354,.222],[.342,.277],[.306,.358],
    [.259,.409],[.196,.425],[.175,.465],[.173,.5],[.08,.50],[.08,.38]
  ],24)
  const lampFoot=turnedPart('台灯车削底盘 · 三层阶口',[
    [0,-.5],[.468,-.5],[.5,-.44],[.5,-.16],[.48,-.08],[.405,.08],[.35,.22],[.35,.34],[.31,.49],[0,.49]
  ],24)
  const seatLeg=turnedPart('橡木椅腿 · 榫肩与收脚',[
    [0,-.5],[.386,-.5],[.392,-.445],[.446,.28],[.5,.449],[.5,.50],[0,.50]
  ],12)
  // Only the two fore-edge bevels of each book remain visible behind
  // the printed spine. Extrude this section once for all copies.
  const section=new T.Shape()
  section.moveTo(-.5,-.5).lineTo(.5,-.5).lineTo(.5,.475).lineTo(.451,.5)
    .lineTo(-.451,.5).lineTo(-.5,.475).closePath()
  const page=new T.ExtrudeGeometry(section,{depth:1,steps:1,bevelEnabled:false})
  page.translate(0,0,-.5).rotateX(PI/2);page.name='书芯切口与圆脊'
  const paperEdges=canvas(128,64,c=>{
    c.fillStyle='#fcf5e7';c.fillRect(0,0,128,64)
    for(let i=1;i<128;i+=2){
      c.fillStyle=i%7?'#88603f38':'#613c2178';c.fillRect(i,0,1,64)
    }
    for(const i of [0,124]){c.fillStyle='#735139';c.fillRect(i,0,4,64)}
  })
  const pages=finish.coat(new T.MeshStandardMaterial({map:paperEdges,roughness:.93}))
  const p=page.attributes.position
  for(let i=0;i<p.count;i++)page.attributes.uv.setXY(i,p.getX(i)+.5,p.getZ(i)+.5)
  const imprint=new T.PlaneGeometry(1,1)
  imprint.name='书与层板接触阴影'
  const ink=canvas(96,96,c=>{
    // The wider part of the penumbra runs across the book's narrow foot.
    const pixels=c.createImageData(96,96)
    for(let j=0;j<96;j++){
      const z=Math.max(0,Math.abs(j-47.5)-37)/5
      for(let i=0;i<96;i++){
        const x=Math.max(0,Math.abs(i-47.5)-23)/12,index=(j*96+i)*4
        pixels.data[index]=38;pixels.data[index+1]=18;pixels.data[index+2]=6
        pixels.data[index+3]=125*Math.exp(-.5*(x*x+z*z))
      }
    }
    c.putImageData(pixels,0,0)
  })
  const shade=new T.MeshBasicMaterial({map:ink,transparent:true,depthWrite:false,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
  metal.name='黄铜与烤漆 · 金属镜面'
  matte.name='纸张与粉末涂层'
  glass.name='窗玻璃 · 天光反射'
  bulbs.name='乳白扩散灯罩'
  let partName='书架立板、层板与封边'
  const leafGeo=finish.blade
  type Batch={g:T.BufferGeometry,m:T.Material,matrices:T.Matrix4[],colors:T.Color[],parts:string[]}
  const batches=new Map<string,Batch>()
  const tmp=new T.Object3D()
  function stamp(g:T.BufferGeometry,m:T.Material,c:number,x:number,y:number,z:number,w:number,h:number,d:number,yaw=0,pitch=0,roll=0){
    const id=g.id+':'+m.uuid
    let b=batches.get(id)
    if(!b){b={g,m,matrices:[],colors:[],parts:[]};batches.set(id,b)}
    tmp.position.set(x,y,z);tmp.scale.set(w,h,d);tmp.rotation.set(pitch,yaw,roll,'YXZ');tmp.updateMatrix()
    b.matrices.push(tmp.matrix.clone());b.colors.push(new T.Color(c));b.parts.push(partName)
  }
  const box=(m:T.Material,c:number,x:number,y:number,z:number,w:number,h:number,d:number,a=0)=>
    stamp(Math.max(w,h,d)>3.25?panelGeo:railGeo,m,c,x,y,z,w,h,d,a)
  const cyl=(m:T.Material,c:number,x:number,y:number,z:number,w:number,h:number)=>
    stamp(cylinder,m,c,x,y,z,w,h,w)
  function block(x:number,z:number,w:number,d:number,h:number,shade=true){
    obstacles.push({x,z,w,d,h})
    if(shade)contact(x,z,w,d,.38)
  }
  const cream=0xf5ede0,green=0x19493e,brass=0xd5ab69,iron=0x293736,walnut=0xa37b59,oakTone=0xf9e9d4
  // A single indexed mesh carries all printed surfaces, including spines.
  const pos:number[]=[],uv:number[]=[],idx:number[]=[]
  function label(tile:Tile,x:number,y:number,z:number,w:number,h:number,a=0,roll=0){
    const [u0,v,tw,th]=tile,n=pos.length/3
    // A half-round spine carries three print facets. The flat board and
    // terminal UVs retain a single uninterrupted rectangle.
    const steps=tw===32?3:1
    for(let k=0;k<=steps;k++){
      const i=k/steps,u=(i-.5)*w,lift=steps===1?0:.0034*sin(i*PI)
      for(const j of [0,1]){
        const dy=(j-.5)*h,along=u*cos(roll)-dy*sin(roll)
        pos.push(x+along*cos(a)+lift*sin(a),y+dy*cos(roll)+u*sin(roll),z-along*sin(a)+lift*cos(a))
        uv.push((u0+1.4+i*(tw-2.8))/2048,1-(v+1.4+(1-j)*(th-2.8))/2048)
      }
      if(k){
        const l=n+2*(k-1)
        idx.push(l,l+2,l+3,l,l+3,l+1)
      }
    }
  }
  function jacket(k:number,nCover:number,x:number,y:number,z:number,w:number,h:number,a:number,roll:number,halfDepth:number){
    for(const face of [-1,1]){
      const n=pos.length/3
      for(const d of [face,-face])for(const j of [0,1]){
        const u=face*w*.5,v=(j-.5)*h,depth=d*halfDepth
        const along=u*cos(roll)-v*sin(roll)
        pos.push(x+along*cos(a)+depth*sin(a),y+v*cos(roll)+u*sin(roll),z-along*sin(a)+depth*cos(a))
        uv.push(((k%2)*512+nCover*32+16-d*face*15)/2048,1-(1585+Math.floor(k/2)*48+(1-j)*46)/2048)
      }
      idx.push(n,n+2,n+3,n,n+3,n+1)
    }
  }
  function board(tile:Tile,x:number,y:number,z:number,w:number,h:number,a=0){
    box(metal,brass,x,y,z,w+.038,h+.038,.042,a)
    label(tile,x+sin(a)*.0245,y,z+cos(a)*.0245,w,h,a)
  }
  const skylight=new T.HemisphereLight(0xc7e6ff,0xe4af84,.91)
  // Static sun depth covers the actual window apertures, shelves and lamps.
  // The low-angle beam and cool ambient fill separate the reading area from
  // the book stacks, where light is warmer and more diffuse.
  const sun=new T.DirectionalLight(0xffdeb0,3.73)
  sun.position.set(-17,8.2,-7.3)
  sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
  Object.assign(sun.shadow.camera,{left:-10.6,right:10.6,top:8.2,bottom:-5.2,near:.6,far:35})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.bias=-.00014;sun.shadow.normalBias=.012
  sun.shadow.autoUpdate=false;sun.shadow.needsUpdate=true
  const fill=new T.DirectionalLight(0xffe5c9,.54)
  fill.position.set(3,5,5)
  const daylight=new T.DirectionalLight(0xaddaff,1.02)
  daylight.position.set(-5,3,-5)
  sun.name='西窗日照 · 静态格栅投影'
  daylight.name='侧窗天空散射 · 蓝色补光'
  room.add(skylight,sun,sun.target,fill,daylight)
  for(const z of [-4,3]){
    const l=new T.PointLight(0xffcc92,5.8,7,1.88)
    l.name='阅读区吊灯 · 暖光与距离衰减';l.position.set(0,3.08,z);room.add(l)
  }
  // Floor plan in metres. Keep baked occlusion close to the physical feet.
  const contacts:number[][]=[]
  function contact(x:number,z:number,w:number,d:number,strength=.56,touching=false){
    contacts.push([x,z,w,d,strength,Number(touching)])
  }
  function floorPaint(c:Context){
    const ppm=96
    c.scale(ppm,ppm);c.translate(6,8)
    for(let i=-8;i<8;i++)for(let j=-10;j<10;j++){
      const v=195+Math.floor(11*r())
      c.fillStyle='rgb('+v+','+(v-6)+','+(v-18)+')';c.fillRect(i*.8,j*.8,.8,.8)
      c.fillStyle='rgba(91,75,63,.28)';c.fillRect(i*.8,j*.8,.8,.008);c.fillRect(i*.8,j*.8,.008,.8)
    }
    for(let k=0;k<48000;k++){
      c.fillStyle=k%2?'#564b3e23':'#fffbf641';c.fillRect(r()*12-6,r()*16-8,.008+r()*.015,.009+r()*.009)
    }
    for(const s of [-1,1]){
      c.fillStyle='#ad8759';c.fillRect(s*1.41-.013,-8,.026,16)
      c.fillStyle='#6e7a6e';c.fillRect(s*3.13-1.88,-6.65,3.76,5.9)
      c.fillStyle='#a29e7f';c.fillRect(s*3.13-1.8,-6.57,3.6,5.74)
      c.fillStyle='#4d6861';c.fillRect(s*3.13-1.775,-6.545,3.55,5.69)
      for(let k=0;k<530;k++){
        c.fillStyle=k%2?'#a4a78b34':'#293a393d'
        c.fillRect(s*3.13-1.775,-6.545+k*.0107,3.55,.006)
      }
    }
    for(const x of [-6,6])contact(x,0,.18,16,.57)
    for(const z of [-8,8])contact(0,z,12,.2,.54)
    // Accumulate smooth, separable shadow kernels instead of drawing six
    // opaque nested rectangles. The narrow part grounds the legs and the
    // broad falloff softens the light under each table.
    const pixels=c.getImageData(0,0,1152,1536)
    const tint=pixels.data
    if(tint){
      function kernel(centre:number,width:number,sigma:number,extent:number){
        const start=Math.max(0,Math.floor((centre-width*.5-2.8*sigma)*ppm))
        const end=Math.min(extent,Math.ceil((centre+width*.5+2.8*sigma)*ppm))
        const values=[]
        for(let i=start;i<end;i++){
          const d=Math.max(0,Math.abs((i+.5)/ppm-centre)-width*.5)/sigma
          values.push(Math.exp(-d*d*.5))
        }
        return {start,values}
      }
      for(const [x,z,w,d,amount,touching] of contacts){
        const falloff=touching?[[.012,.65],[.038,.25],[.078,.08]]:[[.05,.26],[.155,.18]]
        for(const [radius,strength] of falloff){
          const width=radius*Math.min(1,.53+Math.min(w,d)*1.65)
          const a=kernel(x+6,w,width,1152),b=kernel(z+8,d,width,1536)
          for(let j=0;j<b.values.length;j++){
            const alpha=b.values[j]*strength*amount
            let k=4*((b.start+j)*1152+a.start)
            for(const wx of a.values){
              const f=alpha*wx
              tint[k]*=1-.92*f;tint[k+1]*=1-.97*f;tint[k+2]*=1-f
              k+=4
            }
          }
        }
      }
      c.putImageData(pixels,0,0)
    }
  }

  // Avoid reusing a pair of jackets across neighbouring bays. A return to
  // the same title is possible only after intervening volumes.
  const catalog=categories.map(()=>({recent:[] as number[],pairs:new Set<number>()}))
  function nextSpine(k:number){
    const {recent,pairs}=catalog[k],prev=recent[0]
    for(let n=0;n<64;n++){
      const j=Math.floor(64*r()),color=jackets[64*k+j]
      if(n<63&&(recent.includes(j)||recent.slice(0,2).some(i=>jackets[64*k+i]===color)||
        (prev!==undefined&&(prev%12===j%12||pairs.has(prev*64+j)))))continue
      if(prev!==undefined)pairs.add(prev*64+j)
      recent.unshift(j)
      if(recent.length>17)recent.pop()
      return j
    }
    return 0
  }
  // Six shelves per bay. Hardcovers vary in height, trim, colour and setback.
  function caseFace(x:number,z:number,side:number,k:number,wall=false){
    const a=side*PI/2
    function panel(c:number,u:number,y:number,v:number,w:number,h:number,d:number,m:T.Material=wood){
      box(m,c,x+side*v,y,z-side*u,w,h,d,a)
    }
    partName='书架立柱、背衬与踢脚'
    panel(0x614535,0,1.066,-.012,2.08,2.08,.027)
    panel(0x684734,0,.063,.138,2.09,.102,.283)
    panel(brass,0,.101,.278,2.09,.009,.009,metal)
    panel(0x272321,0,.014,.142,2.095,.028,.282,matte)
    contact(x+side*.142,z,.276,2.054,.65,true)
    for(const p of [-1,0,1])stamp(upright,wood,oakTone,x+side*.153,1.1,z-side*p*1.022,.038,2.12,.321,a)
    for(let row=0;row<7;row++){
      partName='层板承托、黄铜挡条与销钉'
      const y=.126+row*.322
      const oak=[0xf9e9d4,0xebd9c1,0xffedd1,0xf4e2cf][(row*3+k+(side>0?1:0))%4]
      stamp(plank,wood,oak,x+side*.15,y,z,2.085,.035,.324,a)
      panel(0xb08a56,0,y,.316,2.09,.017,.008,matte)
      for(const q of [-1,1]){
        panel(iron,q*.981,y-.023,.242,.036,.043,.108,metal)
        stamp(cylinder,metal,brass,x+side*.302,y-.026,z-side*q*.981,.016,.017,.016,a,PI*.5)
      }
      if(row>0){
        // Recess the source behind the lip. The shelf material already
        // computes the diffuse spill, avoiding a subpixel emissive line.
        partName='书架下照灯槽'
        panel(0x775137,0,y-.022,.277,1.956,.01,.033,matte)
      }
      if(row===6)break
      partName='分册书芯与平装护封'
      for(const sign of [-1,1]){
        // Work in shelf-local metres. Reserve enough room for the full
        // projected width of each tilted volume, including both corners.
        let left=.032
        // One featured title per aisle face. Keep the book's complete
        // stand inside a reserved 21 cm bay; no extra material or pass.
        if(!wall&&row===[4,2,3,4][k]&&sign===(k%2?1:-1)){
          partName='馆藏精选 · 展示托架与护封'
          const u=sign*.137
          panel(iron,u,y+.02,.167,.19,.005,.174,metal)
          panel(iron,u,y+.113,.186,.125,.181,.006,metal)
          const linen=[0x913f25,0x265466,0x765337,0x345b43][k]
          const thickness=[.025,.036,.032,.04][k],back=.234-thickness
          panel(linen,u,y+.143,back-.001,.163,.241,.002,matte)
          panel(linen,u-.080,y+.143,.234-thickness/2,.003,.241,thickness,matte)
          // Show the recessed fore-edge, grouped into stitched signatures.
          for(let fold=0;fold<6;fold++){
            const t=thickness/6
            panel(fold%2?0xe1d5b9:0xc9b69c,u,y+.143,back+(fold+.5)*t,
              fold%2?.156:.154,.237,t,matte)
          }
          panel(linen,u,y+.143,.236,.163,.241,.004,matte)
          label([1664+k*96,1850,96,144],x+side*.239,y+.143,z-side*u,.163,.241,a)
          panel(brass,u,y+.031,.249,.17,.017,.006,metal)
          left+=.213
          partName='分册书芯与平装护封'
        }
        const folios=r()<.26
        const sparse=r()<[.31,.58,.18,.46][k]
        const stack=r()<(sparse?.12:.24),split=stack?.032+r()*.61:1
        const gap=sparse&&!stack?.19+r()*.42:1
        let stacked=false,vacant=false,support=0
        const end=.987-(sparse?.12+.19*r():.078*r()**4)
        while(left<end-.03){
          if(!vacant&&left>=gap&&end-left>.17){
            vacant=true
            support=0
            const space=Math.min(.104+.137*r(),end-left-.06)
            // Folded steel bookend, with its short foot in the vacant space.
            partName='烤漆书挡与卷边'
            panel(green,sign*(left+.004),y+.108,.157,.007,.18,.184,metal)
            panel(green,sign*(left+.042),y+.02,.157,.083,.004,.184,metal)
            panel(brass,sign*(left+.005),y+.195,.157,.011,.008,.184,metal)
            partName='分册书芯与平装护封'
            left+=space
          }
          if(!stacked&&left>=split&&end-left>.188){
            stacked=true
            support=0
            const width=Math.min(.182+r()*.054,end-left-.004)
            const n=2+Math.floor(r()*4),base=left+width*.5
            let level=y+.0175
            stamp(imprint,shade,0xffffff,x+side*.15,level+.0002,z-side*sign*base,width+.04,.25,1,a,-PI/2)
            for(let i=0;i<n;i++){
              const t=.018+.032*r(),w=width-.014-.024*r(),u=sign*(base+.011*(r()-.5))
              const v=.239+r()*.034,yy=level+t*.5
              panel(cream,u,yy,v-.107,w,t-.004,.208,matte)
              const j=nextSpine(k),cover=parseInt(palette[jackets[64*k+j]].slice(1),16)
              panel(cover,u,yy,v,w+.004,t,.009,matte)
              panel(cover,u,yy-t*.5+.001,v-.107,w+.003,.002,.211,matte)
              panel(cover,u,yy+t*.5-.002,v-.107,w+.003,.004,.211,matte)
              label([32*j,224*k,32,224],x+side*(v+.0048),yy,z-side*u,t,w+.004,a,PI/2)
              level+=t
            }
            left+=width+.011
          }
          if(left>=end-.031)break
          // A leaning volume needs a taller upright neighbour. Its upper
          // inside corner touches that neighbour and its lower inside corner
          // touches the shelf. Never lean across a gap or a horizontal stack.
          const lean=support>.197&&r()<(sparse?.27:.105)
          const tilt=lean?sign*(.115+.197*r()):0
          if(!lean&&support)left+=.0009
          // Mix short stitched booklets, paperbacks, clothbound textbooks
          // and occasional large reference works, each with its own trim.
          const pick=r(),format=folios?(pick<.07?1:pick<.53?2:3):
            (pick<(sparse?.38:.16)?0:pick<.66?1:pick<.88?2:3)
          const w=Math.min(end-left,[.014,.027,.047,.065][format]+r()*[.010,.017,.017,.014][format])
          const h=Math.min([.164,.185,.203,.225][format]+r()*.054,lean?support-.003:.272)
          const span=w*cos(tilt)+h*Math.abs(sin(tilt))
          if(left+span>end+.0001)break
          const hh=h*cos(tilt)+w*Math.abs(sin(tilt))
          const j=nextSpine(k),depth=h*(.64+.15*r())
          const u=sign*(left+span*.5),v=Math.max(depth+.016,.203+.066*r()+(r()<.1?.023:0))-depth*.5,yy=y+.0175+hh*.5
          stamp(page,pages,r()<.5?0xdebfa5:0xefe2c9,x+side*v,yy,z-side*u,w-.003,h,depth,a,0,tilt)
          jacket(k,edition(j),x+side*v,yy,z-side*u,w,h,a,tilt,depth*.5)
          label([32*j,224*k,32,224],x+side*(v+depth*.5),yy,z-side*u,w,h,a,tilt)
          const foot=u+h*sin(tilt)*.5
          stamp(imprint,shade,0xffffff,x+side*v,y+.0177,z-side*foot,w+.04,depth+.05,1,a,-PI/2)
          support=lean?0:h
          left+=span+(lean?.002:0)
        }
      }
    }
    partName='顶楣、索引牌和吊杆'
    panel(oakTone,0,2.175,.15,2.12,.055,.34)
    panel(green,0,2.107,.22,2.039,.086,.15,matte)
    if(!wall){
      // A suspended sign reads along the aisle, plus a repeat on the end cap.
      board([k*512,896,512,144],x+side*.20,2.405,z,1.04,.292,a)
      for(const s of [-1,1])cyl(metal,brass,x+side*.2,2.232,z+s*.39,.019,.13)
    }
  }
  for(let i=0;i<4;i++){
    const sign=i%2===0?-1:1,x=sign*2.27,z=i<2?4:1.75
    shelves.push({x:sign*1.05,z,name:categories[i]})
    block(x,z,.65,2.12,2.55,false)
    caseFace(x,z,-sign,i);caseFace(x,z,sign,i,true)
    partName='端头承重底座、铝合金压条与脚垫'
    for(const side of [-1,1]){
      box(wood,0x73503b,x,.053,z+side*1.051,.618,.09,.046)
      box(metal,brass,x,.074,z+side*1.076,.616,.008,.009)
      box(matte,0x201f1c,x,.012,z+side*1.057,.608,.024,.039)
      contact(x,z+side*1.054,.59,.037,.55,true)
    }
    partName='端头榫板、槽线与标牌'
    for(const side of [-1,1]){
      box(metal,iron,x+side*.304,1.105,z+1.077,.011,2.02,.012)
      for(const y of [.17,2.04])stamp(cylinder,metal,brass,x+side*.265,y,z+1.081,.026,.011,.026,0,PI*.5)
    }
    box(wood,oakTone,x,1.136,z+1.056,.666,2.118,.041)
    box(wood,walnut,x,.96,z+1.08,.492,1.613,.018)
    board([i*512,896,512,144],x,1.661,z+1.098,.575,.17)
    for(let j=-2;j<=2;j++)box(wood,oakTone,x+j*.086,.88,z+1.102,.032,1.12,.025)
    if(i<2){
      const tile:Tile=[i*512,896,512,144]
      board(tile,x,2.745,z+1.05,1.16,.326)
      for(const s of [-1,1])cyl(metal,iron,x+s*.41,3.353,z+1.05,.011,.882)
    }
    caseFace(sign*5.95,z,-sign,(i+2)%4,true)
    block(sign*5.795,z,.35,2.12,2.205,false)
  }

  // Warm green upholstery, solid oak legs and a low curved back. The writing
  // edge is .26 m ahead of the seat and has no low apron across the knees.
  function chair(x:number,z:number){
    partName='阅读椅 · 榫接椅腿、脚垫与横撑'
    block(x,z,.5,.52,.858,false)
    contact(x,z,.37,.38,.21)
    for(const s of [-1,1]){
      for(const q of [-1,1]){
        stamp(seatLeg,wood,walnut,x+s*.198,.193,z+q*.192,.053,.373,.053,0,-q*.115,s*.117)
        cyl(matte,iron,x+s*.219,.006,z+q*.213,.041,.012)
        cyl(metal,brass,x+s*.218,.021,z+q*.211,.042,.010)
        contact(x+s*.22,z+q*.214,.04,.04,.87,true)
      }
      stamp(cylinder,wood,walnut,x+s*.191,.265,z,.023,.36,.023,0,PI*.5)
      stamp(cylinder,wood,walnut,x+s*.205,.616,z+.204,.033,.45,.033,0,.105)
    }
    partName='阅读椅 · 织物靠背、座包、铜扣'
    stamp(roundGeo,wood,oakTone,x,.39,z,.507,.054,.497)
    stamp(roundGeo,finish.fabric,0x386659,x,.438,z-.013,.493,.044,.475)
    stamp(roundGeo,wood,oakTone,x,.762,z+.236,.516,.232,.047,0,.078)
    stamp(roundGeo,finish.fabric,0x3a685b,x,.758,z+.206,.478,.191,.029,0,.078)
    for(const s of [-1,1])stamp(cylinder,metal,brass,x+s*.204,.768,z+.266,.019,.008,.019,0,PI*.5)
  }
  const top=.745
  function openBook(x:number,z:number,a:number,edition:number){
    partName='翻开的书册 · 书衣与扉页'
    box(matte,edition?green:0x884335,x,top+.002,z,.36,.004,.236,a)
    box(matte,cream,x,top+.009,z,.352,.01,.228,a)
    const start=pos.length/3
    for(let i=0;i<=16;i++){
      const t=i/16,u=(t-.5)*.352,curve=sin(Math.sqrt(Math.abs(2*t-1))*PI)
      for(const j of [0,1]){
        const v=(.5-j)*.228
        pos.push(x+u*cos(a)+v*sin(a),top+.015+.013*curve,z-u*sin(a)+v*cos(a))
        uv.push((1026+edition*320+t*316)/2048,(2+j*194)/2048)
      }
      if(i){
        const n=start+2*(i-1)
        idx.push(n,n+2,n+3,n,n+3,n+1)
      }
    }
  }
  function deskLamp(x:number,z:number){
    partName='阅读台灯 · 加重底座、旋钮与灯杆'
    stamp(lampFoot,metal,brass,x,top+.017,z,.165,.034,.165)
    cyl(matte,iron,x+.045,top+.03,z+.021,.021,.018)
    cyl(metal,brass,x+.045,top+.04,z+.021,.016,.004)
    cyl(metal,0x5b4931,x,top+.04,z,.106,.025)
    cyl(metal,brass,x,top+.266,z,.02,.456)
    stamp(cylinder,metal,brass,x,top+.463,z+.049,.021,.164,.021,0,PI*.5)
    partName='阅读台灯 · 弯臂、搪瓷灯罩与遮光环'
    cyl(metal,brass,x,top+.455,z,.043,.04)
    cyl(metal,brass,x,top+.103,z,.025,.108)
    stamp(shadeGeo,metal,green,x,top+.422,z+.114,.276,.132,.276)
    cyl(metal,brass,x,top+.356,z+.114,.276,.012)
    cyl(bulbs,0xffffff,x,top+.347,z+.114,.262,.007)
    cyl(metal,brass,x,top+.50,z+.114,.046,.028)
  }
  for(const z of [-1.58,-4.82]){
    for(const x of [-2.12,2.12,-3.8,3.8]){
      seats.push({x,z});chair(x,z)
      deskLamp(x+Math.sign(x)*.478,z-.984)
    }
    for(const s of [-1,1]){
      partName='阅览桌 · 贴皮面板、封边与横梁'
      const x=s*2.96,dz=z-.74
      block(x,dz,3.15,.96,top,false)
      contact(x,dz,2.76,.66,.17)
      stamp(roundGeo,wood,0xffebcb,x,top-.03,dz,3.15,.06,.96)
      box(wood,walnut,x,top-.067,dz,2.994,.026,.825)
      for(const q of [-1,1]){
        partName='阅览桌 · 钢制短脚、固定耳与螺栓'
        for(const edge of [-1,1]){
          const xt=x+q*1.39
          box(metal,iron,xt,.623,dz+edge*.313,.105,.038,.083)
          stamp(cylinder,metal,brass,xt+q*.055,.623,dz+edge*.313,.015,.009,.015,0,0,PI*.5)
        }
        box(wood,oakTone,x+q*1.39,.35,dz,.082,.69,.79)
        box(metal,iron,x+q*1.39,.023,dz,.09,.046,.802)
        contact(x+q*1.39,dz,.091,.803,.89,true)
      }
      box(wood,walnut,x,.47,dz-.359,2.78,.334,.042)
      partName='桌面插座 · 线槽、阻尼铰链与插孔'
      stamp(cylinder,metal,brass,x,top+.014,dz-.327,.011,.317,.011,0,0,PI*.5)
      // Cable hatch and power sockets
      box(metal,iron,x,top+.006,dz-.273,.355,.012,.118)
      for(const q of [-1,1]){
        box(matte,cream,x+q*.078,top+.014,dz-.273,.094,.007,.078)
        for(const p of [-1,1])box(metal,iron,x+q*.078+p*.015,top+.018,dz-.273,.008,.001,.023)
      }
      partName='桌面书册 · 封皮、切页与压金书签'
      for(let i=0;i<3;i++){
        const a=r()*.16-.08
        box(matte,[0x8f4e3b,0x354841,0xb79c68][i],x,top+.018+i*.038,dz+.073,.255,.036,.184,a)
        box(matte,cream,x,top+.018+i*.038,dz+.073,.246,.029,.19,a)
      }
      box(metal,brass,x,top+.115,dz+.073,.163,.003,.034)
      // Leave the seated reader's reach and the lamp bases clear.
      if(z>-2)openBook(s*1.76,dz-.038,.13*s,s>0?1:0)
      else if(s<0)openBook(-3.42,dz+.035,-.18,1)
    }
  }

  // Pinnate areca fronds. All pinnae share a single mesh. A folded diamond
  // cross section gives each leaflet a central ridge and a darker underside.
  const pinnae:number[]=[],leafColors:number[]=[],leafFaces:number[]=[]
  function areca(x:number,z:number){
    partName='散尾葵 · 丛生竹节茎与弓形叶轴'
    const up=new T.Vector3(0,1,0)
    // The window and the cabinet constrain growth towards the back wall.
    // Use the same envelope for the petioles and their leaflets.
    function canopy(p:T.Vector3){
      const q=p.clone()
      if((q.x-x)*x<0)q.x=x+(q.x-x)*.62
      if(q.z<z)q.z=z+(q.z-z)*.63
      return q
    }
    function stem(start:T.Vector3,end:T.Vector3,diameter:number,color:number){
      const from=canopy(start),to=canopy(end)
      const v=to.clone().sub(from),mid=from.clone().lerp(to,.5)
      stamp(cylinder,matte,color,mid.x,mid.y,mid.z,diameter,v.length()+.002,diameter,
        Math.atan2(v.x,v.z),Math.atan2(Math.hypot(v.x,v.z),v.y))
    }
    const phase=2*PI*r()
    for(let cane=0;cane<5;cane++){
      const b=phase+cane*2.4,radius=cane===0?.015:.07+.052*r()
      const base=new T.Vector3(x+radius*sin(b),.447,z+radius*cos(b))
      const tip=base.clone().add(new T.Vector3(radius*.68*sin(b),cane===0?.66:.32+r()*.31,radius*.68*cos(b)))
      stem(base,tip,.021+r()*.013,0x717738)
      for(let n=1;n<6;n++){
        const joint=base.clone().lerp(tip,n/6)
        stem(joint,joint.clone().addScaledVector(up,.005),.035,0xb1a461)
      }
      for(let f=0;f<3;f++){
        const a=b+(f-1)*1.94+r()*.56
        const outward=new T.Vector3(sin(a),0,cos(a)),across=new T.Vector3(cos(a),0,-sin(a))
        const root=base.clone().lerp(tip,.72+.14*f)
        const vertical=cane===0?.8+r()*.2:.08+f*.28+r()*.21
        const spread=.68-.43*vertical+.09*r()
        const rise=.14+.86*vertical+r()*.16,bend=1.04-.65*vertical
        const arc=(t:number)=>root.clone().addScaledVector(outward,spread*t*(.32+.68*t))
          .addScaledVector(up,rise*t+bend*t*(1-t))
        const tint=new T.Color([0x447035,0x607e34,0x4d783b,0x749440,0x39643d][Math.floor(r()*5)])
        const pairs=9+Math.floor(r()*4)
        let last=root
        for(let n=1;n<=pairs;n++){
          const t=.2+.8*n/pairs,hub=arc(t)
          stem(last,hub,.013-.008*t,t>.43?0x829744:0x758136)
          last=hub
          const tangent=arc(t+.01).sub(arc(t-.01)).normalize()
          const normal=new T.Vector3().crossVectors(across,tangent).normalize()
          for(const side of [-1,1]){
            const start=hub.clone().addScaledVector(tangent,side*.004)
            const span=(.16+.16*sin(PI*t))*(1.07-.41*t)*(.84+r()*.32)
            const sweep=.25+.66*t*t+r()*.18
            const dir=across.clone().multiplyScalar(side).addScaledVector(tangent,sweep).normalize()
            const cross=tangent.clone().addScaledVector(across,-side*sweep).normalize()
            const width=.011+.011*r(),droop=.24+.38*r()
            const hue=tint.clone().multiplyScalar((.63+.47*t)*(.84+.33*r()))
            const first=pinnae.length/3
            for(let m=0;m<=4;m++){
              const s=m*.25,curve=sin(PI*s)**.65
              const mid=start.clone().addScaledVector(dir,span*s)
                .addScaledVector(up,span*(.19*sin(PI*s)-droop*s*s))
              const half=width*(.022+curve*(1.17-.42*s))
              for(let h=0;h<4;h++){
                const p=mid.clone().addScaledVector(cross,half*[1,0,-1,0][h])
                  .addScaledVector(normal,half*[0,.32,0,-.09][h])
                const light=[.79,1.24,.9,.6][h]*(.72+.31*s)
                const point=canopy(p)
                pinnae.push(point.x,point.y,point.z)
                leafColors.push(hue.r*light,hue.g*light,hue.b*light)
                if(m){
                  const j=first+(m-1)*4+h,k=first+(m-1)*4+(h+1)%4
                  leafFaces.push(j,k,k+4,j,k+4,j+4)
                }
              }
            }
          }
        }
      }
    }
  }
  function palm(x:number,z:number,size=1,feathered=false){
    partName='阅览区绿植 · 陶盆、卷边与叶柄'
    block(x,z,.42*size,.42*size,1.54*size)
    stamp(potGeo,matte,0xe2dbcb,x,.225*size,z,.44*size,.448*size,.44*size)
    cyl(metal,brass,x,.418*size,z,.447*size,.022*size)
    cyl(matte,0x403429,x,.448*size,z,.41*size,.012*size)
    if(feathered){areca(x,z);return}
    for(let i=0;i<25;i++){
      const a=i*2.399,lean=.2+r()*.88,length=size*(.61+r()*.72)
      const dirX=sin(a)*sin(lean),dirZ=cos(a)*sin(lean)
      for(const [g,t,w,l,c] of [[cylinder,.27,.011,.55,0x54743d],[leafGeo,.713,.18,.702,[0x356541,0x879d49,0x497746,0x325838][i%4]]] as const)
        stamp(g,g===leafGeo?finish.leaf:matte,c,x+dirX*length*t,.44*size+cos(lean)*length*t,z+dirZ*length*t,
          w*size,length*l,g===leafGeo?size*.65:w*size,a,lean,.02)
    }
  }
  for(const s of [-1,1]){
    palm(s*2.07,-7.31,1,true);palm(s*5.39,-.356,.85);palm(s*5.35,6.81,.82)
  }
  const fronds=new T.BufferGeometry()
  fronds.setAttribute('position',new T.Float32BufferAttribute(pinnae,3))
  fronds.setAttribute('color',new T.Float32BufferAttribute(leafColors,3))
  fronds.setIndex(leafFaces);fronds.computeVertexNormals()
  const arecas=new T.Mesh(fronds,finish.leaf)
  arecas.name='馆徽两侧散尾葵 · 羽状小叶与中肋'
  arecas.castShadow=arecas.receiveShadow=true
  room.add(arecas)
  // Side walls and the back wall are interrupted by actual window openings.
  // Timber sills, stepped reveals, bronze mullions and upper transoms give
  // depth both from the desk and from across the room.
  function windows(x:number,z:number,w:number,a:number,n:number){
    function part(m:T.Material,c:number,u:number,y:number,v:number,b:number,h:number,d:number){
      box(m,c,x+u*cos(a)+v*sin(a),y,z-u*sin(a)+v*cos(a),b,h,d,a)
    }
    partName='窗台、窗扇压线与隔热胶条'
    part(finish.plaster,cream,0,.338,0,w,.676,.16)
    part(finish.plaster,cream,0,3.535,0,w,.53,.16)
    part(wood,oakTone,0,.676,.045,w,.063,.266)
    part(metal,iron,0,3.245,0,w,.076,.15)
    part(metal,iron,0,2.806,.016,w,.036,.094)
    part(metal,iron,0,.728,.016,w,.044,.099)
    part(glass,0xe8f4ff,0,1.98,0,w,2.54,.018)
    for(let k=0;k<=n;k++){
      const u=w*(k/n-.5)
      part(metal,iron,u,1.98,.018,.057,2.54,.112)
      part(metal,0x708584,u,1.98,.076,.019,2.51,.008)
      for(const sign of [-1,1])part(matte,0x152526,u+.033*sign,1.97,.019,.012,2.46,.021)
      if(k>0&&k<n){
        part(metal,brass,u,1.63,.091,.036,.145,.029)
        part(metal,iron,u+.039,1.63,.12,.115,.022,.035)
      }
    }
    for(let k=0;k<5;k++)part(wood,oakTone,0,3.21-k*.053,.139,w,.019,.069)
    for(const s of [-1,1])part(matte,cream,s*(w*.5-.08),1.99,.02,.16,2.62,.237)
  }
  for(const s of [-1,1]){
    windows(6.08*s,-4,8,-s*PI/2,5)
    windows(4.09*s,-8.08,3.82,0,3)
    box(finish.plaster,cream,6.08*s,1.9,4,.16,3.8,8)
    box(wood,walnut,s*5.96,.078,0,.08,.156,16)
    box(wood,walnut,s*3.82,.078,-7.97,4.36,.156,.08)
  }
  partName='馆徽墙 · 竖木格栅、书柜与拉手'
  box(wood,walnut,0,1.9,-8.08,4.38,3.8,.16)
  for(let i=-23;i<=23;i++)box(wood,oakTone,i*.093,1.89,-7.962,.061,3.78,.092)
  board([0,1040,1024,544],0,2.055,-7.874,3.12,1.65)
  box(wood,walnut,0,.33,-7.78,3.15,.66,.397)
  box(wood,oakTone,0,.686,-7.78,3.24,.053,.45)
  block(0,-7.78,3.24,.45,.716)
  for(let i=-2;i<=2;i++){
    box(wood,oakTone,i*.618,.344,-7.565,.609,.56,.021)
    box(metal,brass,i*.618,.577,-7.544,.089,.012,.02)
  }

  // Acoustic ceiling with recessed, warm rectangular luminaires. Timber
  // battens and a row of pendants frame the sightline from the entrance.
  partName='矿棉吊顶、龙骨与线性灯槽'
  box(finish.plaster,0xfbf8f1,0,3.877,0,12.2,.15,16.2)
  for(let i=-9;i<=9;i++)box(matte,0xc9c5b9,i*.6,3.793,0,.012,.016,16)
  for(let i=-6;i<=6;i++)box(matte,0xc9c5b9,0,3.791,i*1.2,12,.016,.012)
  for(const s of [-1,1]){
    for(let k=0;k<8;k++)box(wood,oakTone,s*(1.19+k*.087),3.737,0,.052,.123,16)
    for(let i=-3;i<=3;i++)for(const x of [2.7,5.1]){
      const z=i*2.4+.6
      box(metal,0xbab7ae,s*x,3.771,z,.579,.039,1.159)
      box(bulbs,cream,s*x,3.748,z,.527,.014,1.103)
    }
    box(bulbs,cream,s*5.94,3.641,0,.075,.05,16)
  }
  partName='中庭吊灯 · 灯盘、铜颈与吊杆'
  for(const z of [-6.5,-3.7,-.9,2.1,5.45]){
    cyl(metal,iron,0,3.445,z,.017,.69)
    cyl(metal,brass,0,3.18,z,.061,.2)
    stamp(shadeGeo,metal,green,0,3.057,z,.467,.218,.467)
    cyl(metal,brass,0,2.95,z,.475,.017)
    cyl(bulbs,cream,0,2.937,z,.453,.013)
  }
  board([0,1680,512,168],0,2.686,.32,1.15,.38)
  for(const s of [-1,1])cyl(metal,brass,s*.45,3.333,.32,.012,.912)

  // Entry vestibule, glazing and two independently moving sliding leaves.
  partName='自动门 · 框扇、毛条与滑轨'
  const doors:T.Group[]=[]
  for(const z of [7.846,7.908])box(metal,iron,0,.004,z,4.43,.008,.019)
  for(const s of [-1,1]){
    box(metal,brass,1.44*s,2.65,7.798,.71,.019,.024)
    box(matte,iron,.062*s,2.715,7.784,.067,.048,.044)
  }
  const frame=new T.MeshStandardMaterial({color:iron,metalness:.21,roughness:.4})
  const rail=new T.MeshStandardMaterial({color:brass,metalness:.3,roughness:.48})
  for(const s of [-1,1]){
    box(finish.plaster,cream,s*4.1,1.9,8.08,3.8,3.8,.16)
    box(metal,iron,s*2.2,1.37,7.965,.086,2.74,.147)
    box(glass,cream,s*1.658,1.34,7.996,1.036,2.68,.028)
    box(metal,brass,s*1.658,1.16,7.965,1.036,.085,.018)
    box(metal,iron,s*1.119,1.34,7.991,.048,2.68,.068)
    const door=new T.Group();door.name=s<0?'自动门 · 左扇':'自动门 · 右扇'
    doors.push(door);room.add(door)
    function panel(m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number){
      const o=new T.Mesh(railGeo,m)
      o.name=m===glass?'安全玻璃':m===frame?'铝合金包边':'防撞条与把手'
      o.position.set(x,y,z);o.scale.set(w,h,d);door.add(o)
    }
    panel(glass,0,1.346,0,1.066,2.61,.025)
    panel(rail,0,1.16,0,1.066,.085,.027)
    if(s<0)panel(frame,.56,1.34,0,.009,2.675,.062)
    for(const q of [-1,1]){
      panel(frame,q*.54,1.34,0,.04,2.69,.056)
      panel(frame,0,1.34+q*1.29,0,1.11,.093,.058)
      panel(rail,-s*.416,1.16+q*.251,-.053,.022,.026,.091)
    }
    panel(rail,-s*.416,1.16,-.091,.026,.558,.029)
  }
  box(wood,walnut,0,3.24,8.05,4.4,1.12,.14)
  box(metal,iron,0,2.71,7.918,4.52,.139,.23)
  board([512,1680,512,168],0,3.068,7.947,1.12,.368,PI)
  board([1024,1680,512,168],3.75,2.366,7.941,1.34,.44,PI)
  board([0,1850,1024,198],-3.89,1.94,7.949,2.71,.524,PI)
  partName='寄存柜 · 柜门、锁眼与锁片'
  // Lockers opposite the terminals.
  box(wood,walnut,-3.77,.624,7.754,2.693,1.248,.492)
  block(-3.77,7.754,2.693,.492,1.248)
  for(let i=0;i<6;i++)for(let j=0;j<3;j++){
    const x=-4.89+i*.447,y=.26+j*.38
    box(wood,oakTone,x,y,7.497,.433,.369,.025)
    box(metal,iron,x-.146,y+.062,7.473,.058,.074,.028)
    box(metal,brass,x-.146,y+.062,7.455,.028,.034,.012)
  }
  partName='借还机 · 机身、读卡平台、扫码头'
  const scanner=new T.Mesh(railGeo,new T.MeshBasicMaterial({color:0x4ef7bf}))
  scanner.scale.set(.354,.007,.004)
  const scanners=[scanner,scanner.clone()]
  for(const [i,x] of [3.25,4.25].entries()){
    const z=7.593
    block(x,z,.796,.73,1.86)
    stamp(roundGeo,matte,cream,x,.918,z,.771,1.823,.534)
    box(metal,iron,x,.084,z,.803,.148,.607)
    box(metal,green,x,.544,z-.26,.687,.765,.034)
    box(metal,iron,x,1.403,z-.248,.602,.767,.073)
    label([1024+i*512,1040,512,640],x,1.403,z-.288,.529,.664,PI)
    stamp(roundGeo,metal,iron,x,.919,z-.19,.82,.066,.512)
    box(metal,0x819a95,x,.955,z-.29,.477,.013,.228)
    box(matte,0x15292b,x,.963,z-.305,.407,.007,.156)
    box(bulbs,0x4fe4a1,x,1.021,z-.287,.117,.015,.02)
    box(metal,iron,x,.716,z-.279,.37,.058,.022)
    scanners[i].position.set(x,.97,z-.32);room.add(scanners[i])
  }
  // Daylight outside has depth: tree cutouts move against a separate campus
  // facade, planting beds and the far row as the spectator walks past a pane.
  partName='窗外建筑、铺装与树阵'
  const trees=new T.TextureLoader().load(textureURL('forest'))
  trees.colorSpace=T.SRGBColorSpace;textures.add(trees)
  const exterior=new T.MeshBasicMaterial({map:trees,alphaTest:.29,alphaToCoverage:true,side:T.DoubleSide})
  const crowns=[new T.PlaneGeometry(),new T.PlaneGeometry()]
  crowns.forEach((g,i)=>{
    const u=g.getAttribute('uv')
    for(let j=0;j<u.count;j++)u.setX(j,(i+u.getX(j))*.5)
  })
  const lawnMap=new T.TextureLoader().load(textureURL('lawn-diffuse'))
  textures.add(lawnMap)
  lawnMap.colorSpace=T.SRGBColorSpace
  lawnMap.anisotropy=6;lawnMap.wrapS=lawnMap.wrapT=T.RepeatWrapping;lawnMap.repeat.set(14,14)
  const lawn=new T.MeshStandardMaterial({map:lawnMap,roughness:.86})
  box(lawn,0xe4f8c7,0,-2.49,0,86,.16,86)
  for(let k=0;k<4;k++){
    const a=k*PI/2,s=sin(a),q=cos(a)
    const outside=(m:T.Material,c:number,u:number,y:number,v:number,w:number,h:number,d:number)=>
      box(m,c,u*q+v*s,y,v*q-u*s,w,h,d,a)
    outside(exteriorWall,0xd8d4c6,0,-2.39-k*.005,10,25,.079,3.4)
    outside(exteriorWall,0xad6b55,0,3.82,25,35,12.64,2)
    for(let i=0;i<3;i++){
      outside(exteriorWall,cream,0,-.71+i*3.5,23.91,35,.213,.357)
      for(let j=-5;j<=5;j++){
        outside(exteriorWall,0xe5d9c4,j*3,1.056+i*3.5,23.91,2.36,2.28,.201)
        for(const f of [-1,1])outside(exteriorWall,0x536e77,j*3+f*.536,1.056+i*3.5,23.762,.985,2.012,.112)
      }
    }
    outside(exteriorWall,cream,0,10.149,25,35.9,.279,2.64)
    for(let row=0;row<2;row++)for(let j=-5;j<=5;j++){
      const h=7.5+r()*4.1,v=(foliage.count?15.2:12.8)+row*4.17+r()*2.4,u=j*3.72+r()*2.85
      stamp(crowns[(j+7+row)%2],exterior,row?0xa9c59d:0xfff8d7,
        u*q+v*s,h*.466-2.45,v*q-u*s,h*(.93+r()*.35),h,1,a+.35*r()-.175)
    }
  }

  const floor=new T.Mesh(new T.PlaneGeometry(12,16),finish.stone(canvas(1152,1536,floorPaint)))
  floor.receiveShadow=true
  floor.rotation.x=-PI/2;floor.name='阅读室地面及光影';room.add(floor)
  const ordered=new T.BufferGeometry()
  ordered.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  ordered.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  ordered.setIndex(idx);ordered.computeVertexNormals()
  const print=finish.coat(new T.MeshStandardMaterial({
    map:atlas,roughness:.58,emissiveMap:atlas,emissive:new T.Color(.15,.14,.13)
  }),'bindings')
  const printing=new T.Mesh(ordered,print)
  printing.receiveShadow=true
  printing.name='书脊、分类索引和馆内标识';room.add(printing)
  for(const {g,m,matrices,colors,parts} of batches.values()){
    const mesh=new T.InstancedMesh(g,m,matrices.length)
    matrices.forEach((tx,i)=>{mesh.setMatrixAt(i,tx);mesh.setColorAt(i,colors[i])})
    tagBatch(mesh,'图书馆',parts)
    const interior=m!==exteriorWall&&m!==exterior&&m!==lawn&&m!==bulbs&&!m.transparent
    mesh.castShadow=interior
    mesh.receiveShadow=interior
    room.add(mesh)
  }
  batches.clear()
  function update(t:number,slide:number){
    foliage.update(t)
    const opening=.56+T.MathUtils.clamp(slide,0,1)*1.092
    doors.forEach((d,i)=>d.position.set(i?opening:-opening,0,7.874))
    scanners.forEach((l,i)=>{l.position.z=7.29+.062*sin(2.85*t+i)})
  }
  update(0,0)
  function dispose(){
    const geometry=new Set<T.BufferGeometry>(),materials=new Set<T.Material>()
    room.traverse(o=>{
      if(!(o instanceof T.Mesh))return
      if(o instanceof T.InstancedMesh)o.dispose()
      geometry.add(o.geometry)
      for(const mat of [o.material].flat())materials.add(mat)
    })
    geometry.delete(finish.blade)
    for(const mat of [finish.wood,finish.fabric,finish.leaf,finish.plaster])materials.delete(mat)
    geometry.forEach(g=>g.dispose())
    materials.forEach(m=>m.dispose())
    textures.forEach(t=>t.dispose())
    sun.shadow.dispose();foliage.dispose();finish.dispose()
    scene.remove(room);room.clear();textures.clear()
  }
  return {scene,obstacles,seats,shelves,update,dispose}
}
