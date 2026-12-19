import * as T from 'three'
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

// The same texture atlas serves the physical spines, end caps, wayfinding
// boards and terminals. Inset UVs keep adjacent tiles out of the mip chain.
function drawAtlas(c:Context,r:()=>number){
  const palette=['#284b53','#805040','#d6b572','#b67d5e','#d7cfb6','#446477','#4d695d',
    '#753a35','#a35b42','#b9b8a3','#677b83','#333e51','#c19768','#706756','#284a42']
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
      const x=j*32,y=k*224,id=Math.floor(r()*palette.length)
      fill(x,y,32,224,palette[id])
      const ink=[2,4,9,12].includes(id)?'#262826':'#fff0c9'
      const name=titles[k][j%12]
      if(j%3===0)fill(x+4,y+16,24,3,ink)
      Array.from(name).forEach((ch,i)=>text(ch,x+16,y+36+i*19,17,ink,22))
      fill(x+1,y+166,30,31,'#f2eddb')
      fill(x+1,y+167,30,5,['#a14530','#367392','#568064','#c59b45'][k])
      text(['I2','TP','K1','F2'][k]+j,x+16,y+182,9,'#26302f',26)
      fill(x+8,y+191,16,1,'#373c3b')
      text('文',x+16,y+209,11,ink,20)
      const g=c.createLinearGradient(x,0,x+32,0)
      g.addColorStop(0,'#080403ae');g.addColorStop(.13,'#fffde534')
      g.addColorStop(.28,'#ffffff00');g.addColorStop(.78,'#36170512');g.addColorStop(1,'#160904a8')
      c.fillStyle=g;c.fillRect(x,y,32,224)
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
}

export function createLibrary():{
  scene:T.Scene,obstacles:Obstacle[],seats:Point[],shelves:Shelf[],
  update:(t:number,slide:number)=>void,dispose:()=>void
}{
  const scene=new T.Scene(),room=new T.Group()
  scene.name='南昌大学共青学院图书馆';scene.add(room)
  scene.background=new T.Color(0xd8edfb)
  scene.fog=new T.FogExp2(0xeaf1e7,.012)
  const obstacles:Obstacle[]=[],seats:Point[]=[],shelves:Shelf[]=[]
  const textures=new Set<T.Texture>()
  let seed=198503
  function r(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  function canvas(w:number,h:number,paint:(c:Context)=>void){
    const cv=document.createElement('canvas')
    cv.width=w;cv.height=h;paint(cv.getContext('2d')!)
    const map=new T.CanvasTexture(cv)
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;textures.add(map)
    return map
  }
  const oak=canvas(1024,512,c=>{
    c.fillStyle='#e5bc8b';c.fillRect(0,0,1024,512)
    for(let y=0;y<512;y+=64){
      c.fillStyle='rgba(111,58,12,'+r()*.15+')';c.fillRect(0,y,1024,64)
    }
    for(let i=0;i<2100;i++){
      const y=r()*512,x=r()*1024,len=75+r()*600,phase=r()*2*PI
      c.strokeStyle=r()<.42?'rgba(255,245,202,.19)':'rgba(95,46,13,.13)'
      c.lineWidth=.18+r()*.96;c.beginPath()
      for(let j=0;j<=20;j++){
        const u=x+len*j/20
        c.lineTo(u,y+sin(phase+j*.33)*.9+sin(u*.018+y*.06)*1.6)
      }
      c.stroke()
    }
  })
  oak.wrapS=oak.wrapT=T.RepeatWrapping
  const atlas=canvas(2048,2048,c=>drawAtlas(c,r))
  const wood=new T.MeshStandardMaterial({map:oak,roughness:.63})
  // Project grain in metres along each board's long edge.
  wood.onBeforeCompile=s=>{
    s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 sizes=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      vec3 p=position*sizes;
      vec2 grain=abs(normal.y)>.7?p.xz:(abs(normal.z)>.7?p.xy:p.zy);
      if(sizes.y>max(sizes.x,sizes.z))grain=grain.yx;
      vMapUv=grain*vec2(.61,1.28)+instanceMatrix[3].xz*vec2(.36,.63)+instanceMatrix[3].y;
    `)
  }
  const matte=new T.MeshStandardMaterial({roughness:.78})
  const metal=new T.MeshStandardMaterial({roughness:.37,metalness:.31})
  const bulbs=new T.MeshBasicMaterial({color:new T.Color(3.8,3.25,2.38)})
  const glass=new T.MeshBasicMaterial({color:0xc5edef,transparent:true,opacity:.13,depthWrite:false})
  const boxGeo=new T.BoxGeometry(),roundGeo=new RoundedBoxGeometry(1,1,1,2,.102)
  const cylinder=new T.CylinderGeometry(.5,.5,1,14),potGeo=new T.CylinderGeometry(.5,.37,1,22)
  const shadeGeo=new T.CylinderGeometry(.27,.5,1,24)
  const leafGeo=new T.SphereGeometry(.5,7,5)
  type Batch={g:T.BufferGeometry,m:T.Material,matrices:T.Matrix4[],colors:T.Color[]}
  const batches=new Map<string,Batch>()
  const tmp=new T.Object3D()
  function stamp(g:T.BufferGeometry,m:T.Material,c:number,x:number,y:number,z:number,w:number,h:number,d:number,yaw=0,pitch=0,roll=0){
    const id=g.id+':'+m.uuid
    let b=batches.get(id)
    if(!b){b={g,m,matrices:[],colors:[]};batches.set(id,b)}
    tmp.position.set(x,y,z);tmp.scale.set(w,h,d);tmp.rotation.set(pitch,yaw,roll,'YXZ');tmp.updateMatrix()
    b.matrices.push(tmp.matrix.clone());b.colors.push(new T.Color(c))
  }
  const box=(m:T.Material,c:number,x:number,y:number,z:number,w:number,h:number,d:number,a=0)=>
    stamp(boxGeo,m,c,x,y,z,w,h,d,a)
  const cyl=(m:T.Material,c:number,x:number,y:number,z:number,w:number,h:number)=>
    stamp(cylinder,m,c,x,y,z,w,h,w)
  const block=(x:number,z:number,w:number,d:number,h:number)=>obstacles.push({x,z,w,d,h})
  const cream=0xf5ede0,green=0x19493e,brass=0xd5ab69,iron=0x293736,walnut=0xa37b59,oakTone=0xf9e9d4
  // A single indexed mesh carries all printed surfaces, including spines.
  const pos:number[]=[],uv:number[]=[],idx:number[]=[]
  function label(tile:Tile,x:number,y:number,z:number,w:number,h:number,a=0){
    const [u,v,tw,th]=tile,n=pos.length/3
    for(const [i,j] of [[0,0],[1,0],[1,1],[0,1]]){
      pos.push(x+(i-.5)*w*cos(a),y+(j-.5)*h,z-(i-.5)*w*sin(a))
      uv.push((u+1.4+i*(tw-2.8))/2048,1-(v+1.4+(1-j)*(th-2.8))/2048)
    }
    idx.push(n,n+1,n+2,n,n+2,n+3)
  }
  function board(tile:Tile,x:number,y:number,z:number,w:number,h:number,a=0){
    box(metal,brass,x,y,z,w+.038,h+.038,.042,a)
    label(tile,x+sin(a)*.022,y,z+cos(a)*.022,w,h,a)
  }
  const skylight=new T.HemisphereLight(0xfff6e6,0xd7c4af,1.78)
  const sun=new T.DirectionalLight(0xffe4bd,1.75)
  sun.position.set(-6,8,-4)
  const fill=new T.DirectionalLight(0xfff5e8,.92)
  fill.position.set(3,5,5)
  room.add(skylight,sun,fill)
  for(const z of [-4,3]){
    const l=new T.PointLight(0xffe4b5,7.8,7,1.7)
    l.position.set(0,3.08,z);room.add(l)
  }
  // Floor plan in metres. Small, soft contact shadows are stamped into this
  // surface once, without a per-frame SSAO or shadow-camera pass.
  const contacts:number[][]=[]
  function contact(x:number,z:number,w:number,d:number,strength=.56){contacts.push([x,z,w,d,strength])}
  function floorPaint(c:Context){
    const ppm=96
    c.scale(ppm,ppm);c.translate(6,8)
    for(let i=-8;i<8;i++)for(let j=-10;j<10;j++){
      const v=203+Math.floor(10*r())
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
      c.fillStyle='#64736a';c.fillRect(s*3.13-1.775,-6.545,3.55,5.69)
      for(let k=0;k<530;k++){
        c.fillStyle=k%2?'#a4a78b34':'#293a393d'
        c.fillRect(s*3.13-1.775,-6.545+k*.0107,3.55,.006)
      }
    }
    // Bands of daylight split by the side-window mullions.
    c.save();c.transform(1,.42,0,1,0,0)
    for(let j=0;j<5;j++){
      const g=c.createLinearGradient(-5,0,1.7,0)
      g.addColorStop(0,'#ffecb94c');g.addColorStop(.69,'#ffedbd99');g.addColorStop(1,'#fff9d300')
      c.fillStyle=g;c.fillRect(-5,-5.05+j*1.49,6.7,1.38)
    }
    c.restore()
    for(const {x,z,w,d,h} of obstacles)contact(x,z,w+.06,d+.06,Math.min(.68,.26+h*.19))
    for(const x of [-6,6])contact(x,0,.18,16,.57)
    for(const z of [-8,8])contact(0,z,12,.2,.54)
    for(const [x,z,w,d,amount] of contacts){
      for(const q of [.02,.05,.11,.20,.34,.51]){
        const b=q*Math.min(1,.17+Math.min(w,d)*1.75)
        c.fillStyle='rgba(27,20,13,'+(amount*(.31-q*.51))+')'
        c.beginPath();c.roundRect(x-w/2-b,z-d/2-b,w+b*2,d+b*2,b+.026);c.fill()
      }
    }
  }

  // Six shelves per bay. Hardcovers vary in height, trim, colour and setback.
  function caseFace(x:number,z:number,side:number,k:number,wall=false){
    const a=side*PI/2
    function panel(c:number,u:number,y:number,v:number,w:number,h:number,d:number,m:T.Material=wood){
      box(m,c,x+side*v,y,z-side*u,w,h,d,a)
    }
    panel(0x614535,0,1.066,-.012,2.08,2.08,.027)
    panel(walnut,0,.056,.132,2.03,.112,.27)
    for(const p of [-1,0,1])panel(oakTone,p*1.022,1.1,.153,.038,2.12,.321)
    for(let row=0;row<7;row++){
      const y=.126+row*.322
      panel(oakTone,0,y,.15,2.085,.035,.324)
      panel(0xc59962,0,y,.316,2.09,.017,.008,metal)
      if(row===6)break
      for(const sign of [-1,1]){
        let left=.036,uMax=.998
        if(r()<.27){
          uMax-=.23
          for(let i=0;i<3+row%3;i++){
            const yy=y+.033+i*.036
            panel(cream,sign*.887,yy,.156,.202,.032,.221,matte)
            panel([0x3a5654,0x8c543a,0x364956][i%3],sign*.887,yy,.269,.208,.033,.009,matte)
            panel(brass,sign*.887,yy,.275,.085,.006,.002,matte)
          }
        }
        let j=Math.floor(64*r())
        while(left<uMax-.032){
          const w=Math.min(uMax-left,.029+r()*.035),h=.203+r()*.071
          const u=sign*(left+w*.5),v=.224+.053*r(),yy=y+.018+h/2
          // Paper block and printed front share a flush edge. A slight inset
          // on both sides gives neighbouring books a real reveal.
          panel(r()<.5?0xcebfa5:0xe1d6bd,u,yy,v-.094,w-.003,h,.188,matte)
          label([32*(j%64),224*k,32,224],x+side*(v+.001),yy,z-side*u,w-.0006,h,a)
          j+=r()<.21?0:1;left+=w
        }
      }
    }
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
    block(x,z,.65,2.12,2.55)
    caseFace(x,z,-sign,i);caseFace(x,z,sign,i,true)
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
    block(sign*5.795,z,.35,2.12,2.205)
  }

  // Warm green upholstery, solid oak legs and a low curved back. The writing
  // edge is .26 m ahead of the seat and has no low apron across the knees.
  function chair(x:number,z:number){
    block(x,z,.5,.52,.858)
    for(const s of [-1,1]){
      for(const q of [-1,1]){
        stamp(cylinder,wood,walnut,x+s*.198,.212,z+q*.192,.041,.427,.041,0,q*.115,-s*.117)
        contact(x+s*.22,z+q*.21,.042,.042,.72)
      }
      stamp(cylinder,wood,walnut,x+s*.205,.616,z+.204,.033,.45,.033,0,.105)
    }
    stamp(roundGeo,wood,oakTone,x,.39,z,.507,.054,.497)
    stamp(roundGeo,matte,0x346056,x,.438,z-.013,.493,.044,.475)
    stamp(roundGeo,wood,oakTone,x,.762,z+.236,.516,.232,.047,0,.078)
    stamp(roundGeo,matte,0x365f52,x,.758,z+.206,.478,.191,.029,0,.078)
    for(const s of [-1,1])stamp(cylinder,metal,brass,x+s*.204,.768,z+.266,.019,.008,.019,0,PI*.5)
  }
  const top=.745
  const lampPool=new T.MeshBasicMaterial({
    map:canvas(128,128,c=>{
      const glow=c.createRadialGradient(64,64,0,64,64,64)
      glow.addColorStop(0,'#ffda91');glow.addColorStop(.55,'#ffcd638a');glow.addColorStop(1,'#ffca4c00')
      c.fillStyle=glow;c.fillRect(0,0,128,128)
    }),blending:T.AdditiveBlending,transparent:true,depthWrite:false,opacity:.22
  })
  const poolGeo=new T.PlaneGeometry()
  function deskLamp(x:number,z:number){
    cyl(metal,brass,x,top+.015,z,.158,.029)
    cyl(metal,0x5b4931,x,top+.04,z,.106,.025)
    cyl(metal,brass,x,top+.266,z,.02,.456)
    stamp(cylinder,metal,brass,x,top+.463,z+.049,.021,.164,.021,0,PI*.5)
    stamp(shadeGeo,metal,green,x,top+.422,z+.114,.276,.132,.276)
    cyl(metal,brass,x,top+.356,z+.114,.276,.012)
    cyl(bulbs,0xffffff,x,top+.347,z+.114,.262,.007)
    cyl(metal,brass,x,top+.50,z+.114,.046,.028)
    stamp(poolGeo,lampPool,0xffffff,x-.12*Math.sign(x),top+.001,z+.201,.76,.78,1,0,-PI*.5)
  }
  for(const z of [-1.58,-4.82]){
    for(const x of [-2.12,2.12,-3.8,3.8]){
      seats.push({x,z});chair(x,z)
      deskLamp(x+Math.sign(x)*.478,z-.984)
    }
    for(const s of [-1,1]){
      const x=s*2.96,dz=z-.74
      block(x,dz,3.15,.96,top)
      stamp(roundGeo,wood,0xffebcb,x,top-.03,dz,3.15,.06,.96)
      box(wood,walnut,x,top-.067,dz,3.078,.026,.89)
      for(const q of [-1,1]){
        box(wood,oakTone,x+q*1.39,.35,dz,.082,.69,.79)
        box(metal,iron,x+q*1.39,.023,dz,.09,.046,.802)
        contact(x+q*1.39,dz,.08,.77)
      }
      box(wood,walnut,x,.47,dz-.359,2.78,.334,.042)
      // Cable hatch and power sockets
      box(metal,iron,x,top+.006,dz-.273,.355,.012,.118)
      for(const q of [-1,1]){
        box(matte,cream,x+q*.078,top+.014,dz-.273,.094,.007,.078)
        for(const p of [-1,1])box(metal,iron,x+q*.078+p*.015,top+.018,dz-.273,.008,.001,.023)
      }
      for(let i=0;i<3;i++){
        const a=r()*.16-.08
        box(matte,[0x8f4e3b,0x354841,0xb79c68][i],x,top+.018+i*.038,dz+.073,.255,.036,.184,a)
        box(matte,cream,x,top+.018+i*.038,dz+.073,.246,.029,.19,a)
      }
      box(metal,brass,x,top+.115,dz+.073,.163,.003,.034)
    }
  }

  // Potted palms use clusters of tilted blades instead of flat, intersecting
  // cards. The thin stems share one instanced geometry with rails and lamps.
  function palm(x:number,z:number,size=1){
    block(x,z,.42*size,.42*size,1.54*size)
    stamp(potGeo,matte,0xe2dbcb,x,.225*size,z,.44*size,.448*size,.44*size)
    cyl(metal,brass,x,.418*size,z,.447*size,.022*size)
    cyl(matte,0x403429,x,.448*size,z,.41*size,.012*size)
    for(let i=0;i<25;i++){
      const a=i*2.399,lean=.2+r()*.88,length=size*(.61+r()*.72)
      const dirX=sin(a)*sin(lean),dirZ=cos(a)*sin(lean)
      for(const [g,t,w,l,c] of [[cylinder,.27,.013,.55,0x54743d],[leafGeo,.713,.153,.702,[0x356541,0x779044,0x497746,0x325838][i%4]]] as const)
        stamp(g,matte,c,x+dirX*length*t,.44*size+cos(lean)*length*t,z+dirZ*length*t,w*size,length*l,w*.32*size,a,lean,.03)
    }
  }
  for(const s of [-1,1]){
    palm(s*2.07,-7.31);palm(s*5.39,-.356,.85);palm(s*5.35,6.81,.82)
  }
  // Side walls and the back wall are interrupted by actual window openings.
  // Timber sills, stepped reveals, bronze mullions and upper transoms give
  // depth both from the desk and from across the room.
  function windows(x:number,z:number,w:number,a:number,n:number){
    function part(m:T.Material,c:number,u:number,y:number,v:number,b:number,h:number,d:number){
      box(m,c,x+u*cos(a)+v*sin(a),y,z-u*sin(a)+v*cos(a),b,h,d,a)
    }
    part(matte,cream,0,.338,0,w,.676,.16)
    part(matte,cream,0,3.535,0,w,.53,.16)
    part(wood,oakTone,0,.676,.045,w,.063,.266)
    part(metal,iron,0,3.245,0,w,.076,.15)
    part(metal,iron,0,2.806,.016,w,.036,.094)
    part(metal,iron,0,.728,.016,w,.044,.099)
    part(glass,0xe8f4ff,0,1.98,0,w,2.54,.018)
    for(let k=0;k<=n;k++)part(metal,iron,w*(k/n-.5),1.98,.018,.057,2.54,.112)
    for(let k=0;k<5;k++)part(wood,oakTone,0,3.21-k*.053,.139,w,.019,.069)
    for(const s of [-1,1])part(matte,cream,s*(w*.5-.08),1.99,.02,.16,2.62,.237)
  }
  for(const s of [-1,1]){
    windows(6.08*s,-4,8,-s*PI/2,5)
    windows(4.09*s,-8.08,3.82,0,3)
    box(matte,cream,6.08*s,1.9,4,.16,3.8,8)
    box(wood,walnut,s*5.96,.078,0,.08,.156,16)
    box(wood,walnut,s*3.82,.078,-7.97,4.36,.156,.08)
  }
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
  box(matte,0xfbf8f1,0,3.877,0,12.2,.15,16.2)
  for(let i=-9;i<=9;i++)box(matte,0xc9c5b9,i*.6,3.793,0,.012,.016,16)
  for(let i=-6;i<=6;i++)box(matte,0xc9c5b9,0,3.793,i*1.2,12,.016,.012)
  for(const s of [-1,1]){
    for(let k=0;k<8;k++)box(wood,oakTone,s*(1.19+k*.087),3.737,0,.052,.123,16)
    for(let i=-3;i<=3;i++)for(const x of [2.7,5.1]){
      const z=i*2.4+.6
      box(metal,0xbab7ae,s*x,3.771,z,.579,.039,1.159)
      box(bulbs,cream,s*x,3.748,z,.527,.014,1.103)
    }
    box(bulbs,cream,s*5.94,3.641,0,.075,.05,16)
  }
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
  const doors:T.Group[]=[]
  const frame=new T.MeshStandardMaterial({color:iron,metalness:.21,roughness:.4})
  const rail=new T.MeshStandardMaterial({color:brass,metalness:.3,roughness:.48})
  for(const s of [-1,1]){
    box(matte,cream,s*4.1,1.9,8.08,3.8,3.8,.16)
    box(metal,iron,s*2.2,1.37,7.965,.086,2.74,.147)
    box(glass,cream,s*1.658,1.34,7.996,1.036,2.68,.028)
    box(metal,brass,s*1.658,1.16,7.965,1.036,.085,.018)
    box(metal,iron,s*1.119,1.34,7.991,.048,2.68,.068)
    const door=new T.Group()
    doors.push(door);room.add(door)
    function panel(m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number){
      const o=new T.Mesh(boxGeo,m);o.position.set(x,y,z);o.scale.set(w,h,d);door.add(o)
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
  // Lockers opposite the terminals.
  box(wood,walnut,-3.77,.624,7.754,2.693,1.248,.492)
  block(-3.77,7.754,2.693,.492,1.248)
  for(let i=0;i<6;i++)for(let j=0;j<3;j++){
    const x=-4.89+i*.447,y=.26+j*.38
    box(wood,oakTone,x,y,7.497,.433,.369,.025)
    box(metal,iron,x-.146,y+.062,7.473,.058,.074,.028)
    box(metal,brass,x-.146,y+.062,7.455,.028,.034,.012)
  }
  const scanner=new T.Mesh(boxGeo,new T.MeshBasicMaterial({color:0x4ef7bf}))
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
  const trees=new T.TextureLoader().load(textureURL('forest'))
  trees.colorSpace=T.SRGBColorSpace;textures.add(trees)
  const exterior=new T.MeshBasicMaterial({map:trees,alphaTest:.36,side:T.DoubleSide})
  const crowns=[new T.PlaneGeometry(),new T.PlaneGeometry()]
  crowns.forEach((g,i)=>{
    const u=g.getAttribute('uv')
    for(let j=0;j<u.count;j++)u.setX(j,(i+u.getX(j))*.5)
  })
  box(matte,0x73905a,0,-1.27,0,86,.16,86)
  for(let k=0;k<4;k++){
    const a=k*PI/2,s=sin(a),q=cos(a)
    const outside=(m:T.Material,c:number,u:number,y:number,v:number,w:number,h:number,d:number)=>
      box(m,c,u*q+v*s,y,v*q-u*s,w,h,d,a)
    outside(matte,0xd8d4c6,0,-1.16,10,25,.079,3.4)
    outside(matte,0xb1674d,0,4.43,25,35,11.4,2)
    for(let i=0;i<3;i++){
      outside(matte,cream,0,-.71+i*3.5,23.91,35,.213,.357)
      for(let j=-5;j<=5;j++){
        outside(matte,0xe5d9c4,j*3,1.056+i*3.5,23.91,2.36,2.28,.201)
        for(const f of [-1,1])outside(matte,0x536e77,j*3+f*.536,1.056+i*3.5,23.762,.985,2.012,.112)
      }
    }
    outside(matte,cream,0,10.149,25,35.9,.279,2.64)
    for(let row=0;row<2;row++)for(let j=-5;j<=5;j++){
      const h=6.2+r()*4.1,v=12.8+row*4.17+r()*2.4,u=j*3.72+r()*2.85
      stamp(crowns[(j+7+row)%2],exterior,row?0xa9c59d:0xfff8d7,
        u*q+v*s,h*.464-1.18,v*q-u*s,h*(.93+r()*.35),h,1,a+.35*r()-.175)
    }
  }

  const floor=new T.Mesh(new T.PlaneGeometry(12,16),new T.MeshStandardMaterial({
    map:canvas(1152,1536,floorPaint),roughness:.65
  }))
  floor.rotation.x=-PI/2;floor.name='阅读室地面及光影';room.add(floor)
  const ordered=new T.BufferGeometry()
  ordered.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  ordered.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  ordered.setIndex(idx);ordered.computeVertexNormals()
  const printing=new T.Mesh(ordered,new T.MeshBasicMaterial({map:atlas}))
  printing.name='书脊、分类索引和馆内标识';room.add(printing)
  for(const {g,m,matrices,colors} of batches.values()){
    const mesh=new T.InstancedMesh(g,m,matrices.length)
    matrices.forEach((tx,i)=>{mesh.setMatrixAt(i,tx);mesh.setColorAt(i,colors[i])})
    mesh.name=m===wood?'橡木饰面':m===exterior?'窗外行道树':m===bulbs?'照明':'阅读室陈设'
    room.add(mesh)
  }
  batches.clear()
  function update(t:number,slide:number){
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
    geometry.forEach(g=>g.dispose())
    materials.forEach(m=>m.dispose())
    textures.forEach(t=>t.dispose())
    scene.remove(room);room.clear();textures.clear()
  }
  return {scene,obstacles,seats,shelves,update,dispose}
}
