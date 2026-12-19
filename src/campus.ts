import * as T from 'three'
import {type Effects,unproject} from './materials'
import {vegetation} from './nature'
import {glow,random,sportCourt,surface,textMap,windows} from './surfaces'
import {sites,type Site} from './data'

type Solid={x:number,z:number,w:number,d:number,h:number,id?:string}
type Kind='box'|'cylinder'|'bush'|'panel'|'floor'|'lamp'
const PI=Math.PI
export function buildCampus(world:T.Scene,fx:Effects) {
  const r=random(1985)
  const boxGeo=new T.BoxGeometry()
  const plane=new T.PlaneGeometry()
  const geom={box:boxGeo,cylinder:new T.CylinderGeometry(.46,.50,1,8),bush:new T.IcosahedronGeometry(.5,1),panel:plane,floor:plane,lamp:plane}
  const solids:Solid[]=[], zones:Solid[]=[],batch=new Map<string,{geo:T.BufferGeometry,material:T.MeshLambertMaterial,tx:T.Matrix4[],colors:T.Color[],cast:boolean}>()
  const temps=new T.Object3D()
  const avenueTrees:number[][]=[]
  const plants=vegetation()
  const maps:Record<string,T.Texture>={
    road:surface('road',12),lawn:surface('lawn',80),paving:surface('paving',5),
    hall:windows(35,false),wing:windows(75,false),brick:windows(26,true),
    basket:sportCourt(false),pitch:sportCourt(true),...plants,glow:glow()
  }
  function add(kind:Kind,color:string,x:number,y:number,z:number,w:number,h:number,d:number,rot=0,map='',tilt=0){
    const key=kind+':'+map
    if(!batch.has(key)){
      const light=kind==='lamp',cut=map in plants||map.startsWith('sign')
      const mat=fx.prepare(new T.MeshLambertMaterial({map:maps[map]??null,
        side:kind==='panel'||light?T.DoubleSide:T.FrontSide,
        alphaTest:cut?.44:0,transparent:light,depthWrite:!light,blending:light?T.AdditiveBlending:T.NormalBlending,
        emissive:light?0xffb34b:map==='lampcore'?0xffdf9f:map.startsWith('sign')?0x351010:0x000000
      }),map==='water'?1:kind==='box'?2:light?4:map==='basket'||map==='pitch'?3:0)
      batch.set(key,{geo:geom[kind],material:mat,tx:[],colors:[],cast:!light&&kind!=='floor'&&!map.startsWith('sign')})
    }
    const b=batch.get(key)!
    temps.position.set(x,y,z)
    temps.rotation.set(kind==='floor'?-PI/2:tilt,rot,0,'YXZ')
    temps.scale.set(w,h,d);temps.updateMatrix()
    b.tx.push(temps.matrix.clone());b.colors.push(new T.Color(color))
  }
  const box=(c:string,x:number,y:number,z:number,w:number,h:number,d:number,rot=0,map='')=>add('box',c,x,y,z,w,h,d,rot,map)
  const floors:Solid[]=[]
  const slab=(c:string,x:number,z:number,w:number,d:number,y=.02,map='',a=0)=>{
    add('floor',c,x,y,z,w,d,1,a,map)
    if(map!=='water'&&w*d>=6)floors.push({x,z,w,d,h:y})
  }
  const ground=(x:number,z:number)=>floors.reduce((y,s)=>contains(s,x,z)?Math.max(y,s.h):y,-.10)
  const post=(c:string,x:number,y:number,z:number,h:number,d:number)=>add('cylinder',c,x,y,z,d,h,d)
  const hedge=(x:number,z:number,w:number,h:number,d:number,c='#376137')=>add('bush',c,x,h*.44,z,w,h,d,r()*.27)
  const solid=(x:number,z:number,w:number,d:number,h:number,id?:string)=>{
    const ob={x,z,w,d,h,id}
    solids.push(ob);if(id)zones.push(ob)
  }
  function sign(name:string,x:number,y:number,z:number,w:number,h:number,color?:string){
    const id='sign'+name
    maps[id]??=textMap(name,color)
    add('panel','#ffffff',x,y,z,w,h,1,0,id)
  }
  // Editable signs are independent of the photographic material.
  function lettering(name:string,w:number,h:number,x:number,y:number,z:number,color:string){
    const m=new T.MeshBasicMaterial({map:textMap(name,color),alphaTest:.34,side:T.DoubleSide})
    m.fog=false
    const board=new T.Mesh(new T.PlaneGeometry(w,h),m)
    board.name=name;board.position.set(x,y,z);world.add(board)
    return board
  }
  function lamp(x:number,z:number,h=5){
    post('#36505b',x,h/2,z,h,.14);post('#526573',x,.43,z,.86,.34)
    box('#ebd2a2',x,h,z,.44,.26,.44,0,'lampcore')
    box('#343e43',x,h+.2,z,.62,.15,.62)
    add('lamp','#ffa633',x,h,z,3.1,3.1,1,0,'glow')
    add('lamp','#ffac44',x,.16,z,h*1.9,h*1.9,1,0,'glow',-PI/2)
  }
  const greens=['#d4e1cb','#c0dfc7','#efffe2','#d5e3dd','#deedcd']
  function tree(x:number,z:number,size=7,far=false){
    if(Math.abs(x)===10.8){avenueTrees.push([x,z,size*1.49,r()*PI]);solids.push({x,z,w:.47,d:.47,h:4});return}
    const h=size*(.86+r()*.33),w=h*(.57+r()*.28),tint=greens[Math.floor(r()*greens.length)]
    const type=x===-54?'willow':r()<.18?'poplar':r()<.54?'linden':'oak'
    const a=r()*.7-.35
    if(!far&&type!=='willow'&&(type==='oak'||type==='poplar'||(x>=10&&x<=63))){
      avenueTrees.push([x,z,h*1.19,a*6])
      solids.push({x,z,w:.38,d:.38,h:h*.48})
      return
    }
    const trunk=type==='oak'||type==='willow'
    if(trunk)post('#5e4a36',x,h*.15-.08,z,h*.32,h*.041)
    for(let i=0;i<2;i++)
      add('panel',tint,x,h*(trunk?.6:.5)-.10,z,type==='poplar'?w*.61:w*1.32,h*(trunk?.8:1),1,PI*i/2+a,type)
    if(!far)solids.push({x,z,w:.36,d:.36,h:h*.5})
  }
  slab('#d6ddc6',0,0,1550,1550,-.10,'lawn')
  // Lake shore and promenade. Buildings, roads and water share one metre scale.
  const lake={x:-158,z:66,w:194,d:173,h:0}
  slab('#174f68',lake.x,lake.z,lake.w,lake.d,.015,'water')
  slab('#c8cac4',-58,65,4.8,181,.032,'paving')
  for(let z=-19;z<153;z+=2.8)post('#cbcabf',-60.8,.47,z,.95,.24)
  for(let i=0;i<2;i++)box('#84969b',-60.8,.45+i*.36,66,.072,.08,172)
  for(const [x,z,w,d] of [[0,126,16,184],[49,37,198,10],[57,13,9,396],[131,56,8,290],[31,111,53,6],[1,-44,315,9],[-37,-120,8,162],[0,-148,310,8],[32,181,273,8],[3,-80,8,70]]){
    slab('#dad8cc',x,z,w+3.4,d+3.4,.028,'paving')
    slab('#ffffff',x,z,w,d,.047,'road')
    if(w>d){for(let a=x-w/2+2;a<x+w/2-2;a+=5)slab('#e8e0c9',a,z,2.5,.11,.061)}
    else if(x!==0){for(let a=z-d/2+2;a<z+d/2-2;a+=5)slab('#e8e0c9',x,a,.11,2.5,.061)}
  }
  for(const x of [-.14,.14])slab('#efc35a',x,128,.1,169,.071)
  for(let i=0;i<2;i++){
    const s=i*2-1
    for(const x of [2.75,5.32])for(let z=51;z<178;z+=5.2)slab('#f2f3f5',x*s,z,.12,2.5,.076)
    for(let z=49;z<180;z+=8){
      tree(s*10.8,z,6.4+r()*2)
      if((z-49)%16===0)lamp(s*8.55,z+4,5.4)
    }
    for(let z=18;z<176;z+=15)lamp(57+s*5.05,z)
    for(let x=10;x<53;x+=8){tree(s*x,27,6);lamp(s*x,31.5,3.4)}
  }
  for(const z of [31,45,174,191])for(let x=-7.65;x<8;x+=.88)slab('#ffffff',x,z,.46,3.3,.089)
  for(let i=0;i<31;i++)tree(-54,-16+i*5.56,8)
  for(let i=0;i<24;i++)tree(-66-i*7.7,-25,9)
  for(let i=0;i<22;i++)tree(-68-i*7.7,158,8)
  for(let i=0;i<980;i++){
    const a=r()*PI*2,dist=206+r()*209
    const x=Math.sin(a)*dist,z=Math.cos(a)*dist
    if(z>-30&&z<160&&x<0&&x>-271||z>150&&Math.abs(x)<37)continue
    tree(x,z,8+r()*9,true)
  }
  for(let i=0;i<84;i++){
    const a=i*2*PI/84
    tree(322*Math.sin(a),322*Math.cos(a),23+r()*14,true)
  }

  function block(x:number,z:number,w:number,d:number,h:number,id:string,style='wing'){
    const tone=style==='brick'?'#9c5749':style==='gold'?'#cebd94':'#e0dfd9'
    solid(x,z,w,d,h,id)
    box(tone,x,h*.5,z,w,h,d)
    for(const s of [-1,1]){
      add('panel',style==='gold'?'#ead5b3':'#fff',x,h*.5,z+s*(d*.5+.035),w-.8,h-.45,1,s===1?0:PI,style==='gold'?'hall':style)
      for(const a of [-1,1])box(tone,x+a*(w/2-1),h*.5,z+s*(d/2+.10),1.52,h,.53)
      for(let k=-1;k<=1;k+=2)box('#7198a2',x+s*(w/2+.01),h*.53,z+k*d*.29,.12,h*.77,d*.19)
      for(let k=0;k<5;k++)box(tone,x+s*(w/2+.11),h*(k+.05)/5,z,.23,.46,d)
    }
    for(let i=0;i<=10;i++)box(tone,x-w*.5+i*w/10,h*.5,z+d*.5+.21,.36,h,.48)
    box('#56626a',x,h+.07,z,w,.17,d)
    for(const s of [-1,1]){
      box(tone,x,h+.44,z+s*d*.5,w,.89,.28)
      box(tone,x+s*w*.5,h+.44,z,.28,.89,d)
      box('#bdc2c0',x+w*.34*s,h+1.2,z-1,4.8,2.4,4)
      box('#72818c',x+w*.34*s,h+2.45,z-1,5,.24,4.3)
    }
    for(let i=-2;i<=2;i++){
      box('#b7bfbd',x+i*2.3,h+.64,z-3,1.73,1.15,1.6)
      post('#374250',x+i*2.3,h+1.29,z-3,.11,1.22)
    }
    if(id!=='admin'){
      box('#253e50',x,1.82,z+d/2+.12,7,3.69,.7)
      box(tone,x,3.79,z+d/2+1.66,10,.43,4.25)
      for(const s of [-1,1])box(tone,x+4.3*s,1.77,z+d/2+3,.36,3.54,.36)
    }
  }
  block(0,-9,101,18,20,'admin','hall')
  for(let i=-12;i<=12;i++){
    box('#e7e7dd',i*4,21.43,.06,.42,3.12,.58)
  }
  box('#f5f5f0',0,23,.06,96,.48,.6)
  for(const s of [-1,1])box('#f2f1e9',s*8.1,13.35,-3.3,1.24,26.7,7.5)
  box('#e4e5dc',0,26.53,-3,17,.6,7.8)
  for(let i=-2;i<=2;i++)post('#474f54',4*i,28,.8,3.6,.10)
  const roof=lettering('南昌大学',17,4,-1.72,26.4,-6.9,'#ee5c4b')
  roof.position.copy(unproject(1006,370,28.65))
  box('#dadad4',0,7.4,10,18,7.1,18)
  box('#252f3d',0,2,7,12,4,13)
  for(const s of [-1,1]){
    box('#bcaaa0',s*7.8,2,17.68,2,4,2.65)
    box('#bca991',s*5.7,2,17.67,.62,4,2.65)
    for(let i=0;i<4;i++)box('#dae1e5',s*9.1,6.2+i*.6,9,.22,.07,15)
  }
  solid(0,9.5,18,19,11.1,'admin')
  for(let j=0;j<14;j++)box('#4b5a60',-7.2+j*1.1,6.07,19.03,.92,2.12,.08)
  box('#705040',0,4.2,19.1,12,.74,.1)
  for(let j=0;j<8;j++)box('#f5c58c',j-3.5,1.9,13.56,.87,3.8,.12)
  for(const s of [-1,1])for(const z of [14.4,16.6,18.3]){
    box('#fdf0c7',s*3.4,3.94,z,.83,.16,.33,0,'lampcore')
    add('lamp','#ffd79e',s*3.4,3.7,z,1.4,1.4,1,0,'glow')
  }
  box('#4e4842',0,2.8,13.67,9.5,.08,.21)
  for(const x of [-2.6,-.16,.16,2.6])box('#775c35',x,1.4,13.8,.04,.75,.09)
  sign('行政大楼',0,9.1,19.15,7.4,1.72,'#201e1a')
  slab('#fefef9',0,25,25,14,.079,'paving')
  for(let j=0;j<3;j++){
    const x=4+j*3.7,z=2+j*1.85
    for(const s of [-1,1]){
      slab('#495562',s*x,25,.27,z*2,.094)
      slab('#495562',0,25+s*z,x*2,.22,.094)
    }
  }
  post('#a4abae',-7.6,6.5,29,13,.16)
  const cloth=new T.PlaneGeometry(3,1.95,22,6)
  const coords=cloth.attributes.position
  for(let i=0;i<coords.count;i++){
    const x=coords.getX(i)+1.5
    coords.setZ(i,Math.sin(x*3.1+coords.getY(i)*.32)*x*.12)
    coords.setY(i,coords.getY(i)-x*.17)
  }
  cloth.computeVertexNormals()
  const flag=new T.Mesh(cloth,fx.prepare(new T.MeshLambertMaterial({color:'#cf3226',side:T.DoubleSide})))
  flag.position.set(-6.1,12,29)
  world.add(flag)
  for(const s of [-1,1])for(let i=0;i<8;i++)hedge(s*(16+i*4.5),12+Math.sin(i)*3,5,1.3,3)
  // Three parallel classroom wings and connecting open corridors.
  block(101,120,77,18,20,'hall')
  block(101,64,77,18,20,'hall','hall')
  block(105,6,78,18,21,'lab','gold')
  for(let j=0;j<5;j++){
    box('#e3e5e0',75,j*4+.21,92,6.2,.44,39)
    for(const x of [72,78])box('#f2f0ea',x,j*4+.83,92,.22,1.09,39)
  }
  for(let z=73;z<112;z+=6)for(const x of [72,78])box('#dfdbcf',x,10,z,.35,20,.35)
  box('#777e7e',75,20,92,6.32,.39,39)
  solid(75,92,6.2,38,20,'hall')
  sign('第一教学楼',101,5.31,129.54,10.4,1.88,'#9b411c')
  sign('实验楼',105,5.38,15.55,7,1.94)
  block(14,-111,66,24,21,'library','gold')
  box('#33637a',13,11,-98,18,22,4)
  for(let i=-4;i<=4;i++)box('#ded3ba',13+i*2,11,-95.93,.17,22,.34)
  for(let i=0;i<6;i++)box('#c5d1cb',13,i*4,-95.82,18,.24,.45)
  for(let i=-2;i<=2;i++)box('#e3c99e',13+i*4.5,23.9,-102,.38,6,14)
  box('#ccb788',13,26.78,-95,19,.38,.4)
  sign('图书馆',13,8.1,-95,8.6,2)
  solid(13,-97,18,5,22,'library')
  for(const [x,z] of [[-51,-184],[-51,-229],[27,-190],[117,-194],[121,-116],[102,-72],[-198,-111],[-199,-157],[182,26],[183,110],[-130,-257]]){
    block(x,z,52,15,22,'dorm','brick')
    for(let i=-3;i<=3;i++)for(let j=1;j<=4;j++)
      box('#dbb89b',x+i*6.8,4.3*j,z+8,5.4,.61,1.85)
  }
  for(let j=0;j<11;j++){
    for(const x of [-30,51,150])tree(x,-174+j*12,8)
    tree(64+j*7,32,6.3);tree(67+j*7,95,7.3)
    tree(66+j*7,148,7.7)
  }
  // Athletics and ball courts, line art in physical surface UVs.
  slab('#fff',-101,-130,96,144,.072,'pitch')
  zones.push({x:-101,z:-130,w:96,d:144,h:.1,id:'field'})
  for(let i=0;i<9;i++)box(i%2?'#d8dad9':'#98b6bf',-152-i*.81,.28+i*.47,-130,.85,.55,87)
  solid(-155,-130,8,87,5,'field')
  for(let k=0;k<8;k++)post('#7898a8',-158,4.5,-168+k*11,9,.28)
  box('#c5d1d8',-154,9,-130,12,.43,87)
  for(const z of [-176,-84]){
    for(const s of [-1,1])post('#eee',-101+s*3.5,1.26,z,2.52,.14)
    box('#eee',-101,2.5,z,7.2,.14,.14)
  }
  for(let i=0;i<5;i++){
    const z=60+i*24
    slab('#ffffff',-34,z,34,21,.086,'basket')
    for(const s of [-1,1]){
      const x=-34+s*15.3
      post('#305777',x,1.92,z,3.84,.16)
      box('#e7eeea',x-s*.39,3.5,z,.12,1.1,1.75)
      box('#dd5a35',x-s*.78,3.05,z,.65,.078,.57)
    }
    if(i!==4)for(let j=0;j<5;j++)tree(-47+j*6.5,z+12,5.5)
    lamp(-15,z,6.4)
  }
  zones.push({x:-34,z:108,w:35,d:120,h:.14,id:'courts'})
  for(let i=0;i<64;i++){
    const z=48+i*.89
    const gx=30+Math.sin(i*.16)*5
    slab('#bbb5a8',gx,z,3.1,1.2,.058,'paving')
    for(const sign of [-1,1]){
      const x=gx+sign*(2.35+r()*.48)
      hedge(x,z,1.7,.62+r()*.36,1.7,sign===1?'#405528':'#5c6837')
      for(let j=0;j<3;j++){
        const y=.64+r()*.23
        add('bush',j===2?'#c27657':'#8e4640',x+r()-.5,y,z+r()-.5,.44,.32,.56,r()*3)
      }
    }
    if(i%11===0){tree(17+r()*4,z,4.2);tree(43+r()*5,z,5.4);lamp(50,z,3)}
    if(i%2===0)hedge(37+Math.sin(i*.19)*6,z+70,3,1.4,3,'#49662e')
  }
  for(let i=0;i<3;i++){
    const decor=new T.Mesh(new T.TorusGeometry(1.56+i*.22,.16,6,36),fx.prepare(new T.MeshLambertMaterial({color:i===1?'#e1a12f':'#c13318'})))
    decor.position.set(21+i*2.38,2.2,103);world.add(decor)
  }
  slab('#cfd2ce',0,207,74,38,.092,'paving')
  for(const s of [-1,1]){
    box('#bcb8aa',s*17,2.25,211,12,4.5,3.5)
    solid(s*17,211,12,3.5,4.5,'gate')
  }
  add('bush','#bbb5a9',0,1.65,207,12,4,4)
  sign('立德善事思源奋进',0,1.82,208.87,8,.95)
  solid(0,207,12,4,4,'gate')
  for(let i=0;i<14;i++){
    const x=i<7?19+i*4:70+(i-7)*5,z=i<7?115:155
    const paint=['#bfcccf','#364962','#c6bdab','#823b31','#68767a','#dededb'][i%6]
    box(paint,x,.65,z,1.93,.71,4.48)
    box('#26394b',x,1.19,z-.17,1.72,.53,2.56)
    box(paint,x,1.49,z-.17,1.73,.1,2.58)
    for(const side of [-1,1]){
      box(paint,x+side*.866,1.19,z-.12,.064,.56,.096)
      box(paint,x+side*1.01,1.04,z+.78,.18,.12,.18)
      box('#e2e3db',x+side*.66,.79,z+2.25,.5,.16,.04)
      box('#b93632',x+side*.63,.79,z-2.25,.55,.15,.04)
      for(const d of [-1,1]){
        add('cylinder','#171b20',x+side*.927,.385,z+d*1.42,.66,.225,.66,PI/2,'',PI/2)
        add('cylinder','#adb0b0',x+side*1.045,.385,z+d*1.42,.38,.017,.38,PI/2,'',PI/2)
        box(paint,x+side*.867,1.2,z-.17+d*1.24,.074,.51,.094)
      }
    }
    for(const d of [-1,1]){
      box('#242b34',x,.59,z+d*2.248,1.12,.26,.042)
      box('#31537a',x,.59,z+d*2.28,.46,.15,.02)
    }
    solid(x,z,2,4.5,1.61)
  }
  const targets:T.InstancedMesh[]=[]
  for(const [key,b] of batch){
    const mesh=new T.InstancedMesh(b.geo,b.material,b.tx.length)
    b.tx.forEach((matrix,i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,b.colors[i])})
    mesh.name=key;mesh.receiveShadow=true;mesh.castShadow=b.cast
    world.add(mesh)
    if(!key.includes('lamp:')&&!Object.keys(plants).some(k=>key.endsWith(':'+k)))targets.push(mesh)
  }
  function contains(ob:Solid,x:number,z:number,margin=0){
    return Math.abs(ob.x-x)<ob.w*.5+margin&&Math.abs(ob.z-z)<ob.d*.5+margin
  }
  function placeAt(p:T.Vector3):Site|undefined{
    const ob=zones.find(s=>contains(s,p.x,p.z,1.3))
    return sites.find(s=>s.id===ob?.id)
  }
  function clear(x:number,z:number,y=0){
    if(Math.abs(x)>217||z< -255||z>222)return false
    if(y<1&&contains(lake,x,z,.85))return false
    return !solids.some(b=>b.h+.3>y&&contains(b,x,z,.5))
  }
  return {targets,placeAt,clear,roof,avenueTrees,ground}
}
