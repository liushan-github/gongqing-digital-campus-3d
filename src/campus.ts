import {visiblePaving,type Pavement} from './groundLayers'
import {campusCollision} from './collision'
import * as T from 'three'
import {buildStreet} from './street'
import {buildGarden} from './garden'
import {type Effects} from './materials'
import {vegetation} from './nature'
import {distantCanopy,trimmedHedge} from './botany'
import {glow,paint,random,sportCourt,surfaceMaps,textMap} from './surfaces'
import {drawNationalFlag,field,hoistX,mast} from './nationalFlag'
import {sites,type Site} from './data'

type Solid={x:number,z:number,w:number,d:number,h:number,id?:string}
type Kind='box'|'cylinder'|'bush'|'panel'|'floor'|'lamp'
const PI=Math.PI
export function buildCampus(world:T.Scene,fx:Effects) {
  const r=random(1985)
  const boxGeo=new T.BoxGeometry()
  const plane=new T.PlaneGeometry()
  const geom={box:boxGeo,cylinder:new T.CylinderGeometry(.46,.50,1,8),bush:trimmedHedge(),panel:plane,floor:plane,lamp:plane}
  const solids:Solid[]=[], zones:Solid[]=[],batch=new Map<string,{geo:T.BufferGeometry,material:T.MeshLambertMaterial|T.MeshStandardMaterial,tx:T.Matrix4[],colors:T.Color[],cast:boolean}>()
  const temps=new T.Object3D()
  const avenueTrees:number[][]=[]
  const plants=vegetation(),surfaces=surfaceMaps()
  if(fx.u)fx.u.reflectedTrees.value=plants.oak
  const lamps:number[][]=[]
  const maps:Record<string,T.Texture>={
    road:surfaces.road.map,lawn:surfaces.lawn.map,paving:surfaces.paving.map,
    basket:sportCourt(false),pitch:sportCourt(true),...plants,glow:glow()
  }
  function add(kind:Kind,color:string,x:number,y:number,z:number,w:number,h:number,d:number,rot=0,map='',tilt=0){
    const key=kind+':'+map
    if(!batch.has(key)){
      const light=kind==='lamp',cut=map in plants||map.startsWith('sign')
      const ground=map==='lawn'||map==='road'||map==='paving'
      const mat=ground?fx.prepare(new T.MeshStandardMaterial({
        ...surfaces[map],normalScale:new T.Vector2().setScalar(map==='road'?1.1:map==='lawn'?.48:1.45),
        roughness:map==='road'?.92:.89,metalness:0
      }),0,map):fx.prepare(new T.MeshLambertMaterial({map:maps[map]??null,
        vertexColors:kind==='bush',side:kind==='panel'||kind==='bush'||light?T.DoubleSide:T.FrontSide,
        alphaTest:cut?.44:0,transparent:light,depthWrite:!light,blending:light?T.AdditiveBlending:T.NormalBlending,
        emissive:light?0xffb34b:map==='lampcore'?0xffdf9f:map.startsWith('sign')?0x351010:0x000000
      }),map==='water'?1:kind==='box'?2:light?4:map==='basket'||map==='pitch'?3:0,kind==='floor'&&!map?'marking':kind==='bush'?'hedge':cut&&!map.startsWith('sign')?'canopy':map)
      if(kind==='floor'&&!map){
        // White lines sit on top of asphalt. Use a constant depth offset,
        // avoiding slope bias that would pull paint through a kerb.
        mat.polygonOffset=true;mat.polygonOffsetUnits=-1
      }
      if(kind==='floor'&&map==='lawn'){
        mat.polygonOffset=true;mat.polygonOffsetUnits=2
      }
      if(map.startsWith('sign'))mat.alphaToCoverage=true
      const geo=map in plants?new T.PlaneGeometry(1,1,4,4):geom[kind]
      if(map in plants)distantCanopy(mat)
      batch.set(key,{geo,material:mat,tx:[],colors:[],cast:!light&&kind!=='floor'&&!map.startsWith('sign')})
    }
    const b=batch.get(key)!
    temps.position.set(x,y,z)
    temps.rotation.set(kind==='floor'?-PI/2:tilt,rot,0,'YXZ')
    temps.scale.set(w,h,d);temps.updateMatrix()
    b.tx.push(temps.matrix.clone());b.colors.push(new T.Color(color))
  }
  const box=(c:string,x:number,y:number,z:number,w:number,h:number,d:number,rot=0,map='')=>add('box',c,x,y,z,w,h,d,rot,map)
  const floors:(Solid&{map?:string})[]=[]
  const slabs:Pavement[]=[]
  const slab=(c:string,x:number,z:number,w:number,d:number,y=.02,map='',a=0)=>{
    if(a===0&&(map==='paving'||map==='road'))slabs.push({color:c,x,z,w,d,h:y,map})
    else add('floor',c,x,y,z,w,d,1,a,map)
    if(map&&w*d>=6)floors.push({x,z,w,d,h:y,map})
  }
  function terrain(x:number,z:number){
    const park=garden.ground(x,z)
    let h=park,map=park>-.10?'paving':'lawn'
    for(const slab of floors)if(slab.h>h&&contains(slab,x,z)){h=slab.h;map=slab.map??'road'}
    if(Math.abs(x+58)<2.47&&Math.abs(z-82)<55)map='shelter'
    const pier=deckHeight(x,z)
    return pier>h?{h:pier,map:x> -98&&x< -88&&z> -24&&z<12?'wood':'stone'}:{h,map}
  }
  const ground=(x:number,z:number)=>terrain(x,z).h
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
  // Editable signs sit above the parapet in world space.
  function lettering(name:string,w:number,h:number,x:number,y:number,z:number,color:string){
    const m=new T.MeshBasicMaterial({map:textMap(name,color),alphaTest:.34,alphaToCoverage:true,side:T.DoubleSide})
    m.fog=false
    const board=new T.Mesh(new T.PlaneGeometry(w,h),m)
    board.name=name;board.position.set(x,y,z);world.add(board)
    return board
  }
  function lamp(x:number,z:number,h=5){
    lamps.push([x,z,h]);solid(x,z,.22,.22,h)
    add('lamp','#ffb467',x,h,z,3.2,3.2,1,0,'glow')
    add('lamp','#ffb467',x,h,z,3.2,3.2,1,PI/2,'glow')
  }
  const greens=['#d4e1cb','#c0dfc7','#efffe2','#d5e3dd','#deedcd']
  const dorms=[[-6,-184],[-51,-229],[56,-210],[117,-194],[121,-116],[102,-72],[-198,-111],[-199,-157],[182,26],[183,110],[-130,-257]]
  function tree(x:number,z:number,size=7,far=false){
    if(Math.abs(x)===10.8){avenueTrees.push([x,z,size*1.49,r()*PI]);solids.push({x,z,w:.47,d:.47,h:4});return}
    const h=size*(.86+r()*.33),w=h*(.93+r()*.47),tint=greens[Math.floor(r()*greens.length)]
    const type=x===-54?'willow':r()<.18?'poplar':r()<.54?'linden':'oak'
    const a=r()*.7-.35
    if(!far){
      avenueTrees.push([x,z,h*1.30,a*8,type==='poplar'&&h<9?1:type==='oak'?0:2])
      solids.push({x,z,w:.38,d:.38,h:h*.48})
      return
    }
    // Consume all seeded samples before clearance checks so the positions of
    // the later courtyard trees remain identical. Allow for the rotating crown.
    const margin=w*.43
    if(dorms.some(([cx,cz])=>Math.abs(x-cx)<26+margin&&Math.abs(z-cz-2.5)<10+margin))return
    add('panel',tint,x,h*.49-.10,z,w,h,1,a,type==='oak'?'oak':'linden')
  }
  slab('#ffffff',0,0,2800,2800,-.10,'lawn')
  // Lake shore and promenade. Buildings, roads and water share one metre scale.
  const lake={x:-158,z:66,w:194,d:173,h:0}
  slab('#174f68',lake.x,lake.z,lake.w,lake.d,.015,'water')
  slab('#c8cac4',-58,65,4.8,181,.032,'paving')
  for(let z=-19;z<153;z+=2.8)post('#cbcabf',-60.8,.47,z,.95,.24)
  for(let i=0;i<2;i++)box('#84969b',-60.8,.45+i*.36,66,.072,.08,172)
  for(const [x,z,w,d] of [[0,126,16,184],[49,37,198,10],[57,13,9,396],[149,56,8,290],[31,111,53,6],[1,-44,315,9],[-37,-120,8,162],[55,-148,200,8],[32,181,273,8],[3,-70,8,47]]){
    slab('#dad8cc',x,z,w+3.4,d+3.4,w>d?.031:.028,'paving')
    slab('#ffffff',x,z,w,d,w>d?.053:.047,'road')
    if(w>d){for(let a=x-w/2+2;a<x+w/2-2;a+=5)if(Math.abs(a)>9&&Math.abs(a-57)>6&&Math.abs(a-149)>5)slab('#e8e0c9',a,z,2.5,.11,.061)}
    else if(x!==0){for(let a=z-d/2+2;a<z+d/2-2;a+=5)if(Math.abs(a-37)>6&&Math.abs(a-111)>4&&Math.abs(a+44)>6&&Math.abs(a+148)>5)slab('#e8e0c9',x,a,.11,2.5,.061)}
  }
  // The paint is a thin separate layer on the asphalt.
  for(const x of [-7.66,7.66])for(const [z,d] of [[75.2,57],[143,54]])slab('#d4d3c2',x,z,.105,d,.069)
  for(const x of [-6.5,-4.02,-1.37,1.37,4.02,6.5]){
    const axis=x<0?-1:1
    for(const dz of [0,85]){
      const z=(x<0?55:79)+dz
      slab('#d4d3c2',x,z,.15,2.74,.069)
      for(const s of [-1,1])slab('#d4d3c2',x+s*.21,z+axis*1.08,.146,1.08,.07,'',-s*axis*.42)
    }
  }
  for(const x of [-.14,.14])slab('#efc35a',x,128,.1,169,.071)
  for(let i=0;i<2;i++){
    const s=i*2-1
    for(const x of [2.75,5.32])for(let z=51;z<178;z+=5.2)slab('#f2f3f5',x*s,z,.12,2.5,.076)
    for(let z=49;z<176;z+=8){
      if(s===1&&z===113)continue
      tree(s*10.8,z,6.4+r()*2)
      if((z-49)%16===0)lamp(s*8.55,z+4,5.4)
    }
    for(let z=18;z<176;z+=15)if(z!==33&&z!==108&&z!==78&&z!==163)lamp(57+s*5.05,z)
    for(let x=10;x<53;x+=8){tree(s*x,27,6);lamp(s*x,31.5,3.4)}
  }
  for(const z of [31,45,174,191])for(let x=-7.65;x<8;x+=.88)slab('#ffffff',x,z,.46,3.3,.089)
  for(let i=0;i<31;i++)tree(-54,-16+i*5.56,8)
  for(let i=0;i<24;i++)tree(-66-i*7.7,-25,9)
  for(let i=0;i<22;i++)tree(-68-i*7.7,158,8)
  // Staggered windbreaks and wooded margins, avoiding all building pads.
  for(const side of [-1,1])for(let j=0;j<11;j++){
    tree(side*(15+3.25*j),3+r()*3.2,5+r()*3)
    tree(side*(14+3.40*j),21+r()*1.6,4.3+r()*2.8)
  }
  for(let i=0;i<24;i++){
    tree(-68-i*7.34,-31-r()*3,10+r()*5)
    tree(-68-i*7.4,165+r()*4,8+r()*6)
  }
  for(let i=0;i<19;i++)tree(-258-r()*6,-17+i*9,9+r()*6)
  for(let i=0;i<15;i++){
    for(const x of [-48,49])tree(x+r()*2,-52-i*6.3,6.4+r()*3.6)
    tree(63+i*5.8,-16-r()*2.5,6.4+r()*4.8)
    tree(65+i*5.6,51-r()*4,6.4+r()*3)
  }
  // Tree lines along the library approach, behind the teaching wings, and
  // between the residences. Keep the entrances and sight lines clear.
  for(const x of [-9,27])for(let i=0;i<6;i++){
    tree(x+1.5*r(),-84+i*6,5.5+r()*1.8)
    if(i%2===0)lamp(x+(x<0?6.9:-3),-87+i*6,4.3)
  }
  for(let i=0;i<20;i++){
    const z=-91+i*6.1
    if(Math.abs(z+44)>6&&z< -23)tree(-29.1+r()*1.2,z,7+r()*2)
    const x=-140+i*13.8
    if(Math.abs(x+37)>7&&Math.abs(x-57)>7&&Math.abs(x)>11){
      tree(x,-33.5+r()*4,9+r()*3)
      if(x> -49)tree(x,-137+r()*3,9+r()*5)
    }
  }
  for(let i=0;i<19;i++){
    const z=52+i*6
    tree(-13.6+r()*.87,z,5+r()*2)
    if(i%2)tree(-52.45+r()*.85,z,7+r()*3)
  }
  for(let i=0;i<4300;i++){
    const a=r()*PI*2,dist=204+r()*236
    const x=Math.sin(a)*dist,z=Math.cos(a)*dist
    if(x< -51&&x> -163&&z< -54&&z> -205)continue
    if(z>-30&&z<160&&x<0&&x>-271||z>150&&Math.abs(x)<37||z< -155&&z> -245&&x> -80&&x<150||x>148&&x<216&&z> -20&&z<130)continue
    tree(x,z,10+r()*13,true)
  }
  for(let i=0;i<84;i++){
    const a=i*2*PI/84
    tree(322*Math.sin(a),322*Math.cos(a),23+r()*14,true)
  }

  // Physical architecture is exported from Blender. These bounds are also
  // used by collision detection, picking and the ground occlusion atlas.
  solid(0,-9,101,18,20,'admin')
  solid(0,9.5,18,19,11.1,'admin')
  solid(101,120,77,18,20,'hall')
  solid(101,64,77,18,20,'hall')
  solid(105,6,78,18,21,'lab')
  solid(75,92,6.2,38,20,'hall')
  solid(14,-111,66,24,21,'library')
  solid(13,-97,18,5,22,'library')
  for(const [x,z] of dorms)solid(x,z,52,15,22,'dorm')
  const roof=lettering('南昌大学',17,4,0,28.25,.98,'#c32c1c')
  sign('第一教学楼',101,5.31,129.64,10.4,1.88,'#9b411c')
  sign('实验楼',105,5.38,15.62,7,1.94)
  ;['图','书','馆'].forEach((ch,i)=>sign(ch,-4.8,15.8-i*3.7,-98.07,12.4,2.95,'#3b3331'))
  for(const s of [-1,1]){
    solid(s*10.15,22.1,1.48,4.6,1.2)
    add('lamp','#ffc480',s*7.8,2.53,19.32,1.6,2.64,1,0,'glow')
    for(const dz of [14.4,16.6,18.3])add('lamp','#ffd79e',s*3.4,3.6,dz,1.4,1.4,1,0,'glow')
  }
  sign('行政大楼',0,9.1,19.15,7.4,1.72,'#201e1a')
  slab('#fefef9',0,25,25,14,.079,'paving')
  for(let j=0;j<3;j++){
    const x=4+j*3.7,z=2+j*1.85
    for(const s of [-1,1]){
      slab('#495562',s*x,25,.27,z*2,.094)
      slab('#495562',0,25+s*z,x*2,.22,.094)
    }
  }
  const sleeveY=mast.top-field.height/2
  post('#a4abae',mast.x,(mast.top-field.height)/2,mast.z,mast.top-field.height,.16)
  post('#ffffff',mast.x,sleeveY,mast.z,field.height,mast.sleeveRadius*2)
  const cloth=new T.PlaneGeometry(field.width,field.height,36,16)
  // One two-sided fabric surface. The reverse is naturally mirrored and
  // the printed stars follow the same vertices as the fabric in the wind.
  const print=paint(960,640,drawNationalFlag)
  print.name='五星红旗'
  const banner=new T.MeshStandardMaterial({map:print,roughness:.83,side:T.DoubleSide})
  // Keep the national colours in analytical and holographic views too.
  banner.onBeforeCompile=shader=>{
    shader.uniforms.clockSec=fx.u.clockSec
    shader.uniforms.wind=fx.u.wind
    shader.vertexShader='uniform float clockSec,wind;\n'+shader.vertexShader
      .replace('#include <beginnormal_vertex>',`
        #include <beginnormal_vertex>
        float run=uv.x*${field.width.toFixed(3)};
        float phase=3.55*run-clockSec*4.74-.68*position.y+sin(clockSec*1.65);
        float ripple=phase*1.78-.78*position.y+sin(clockSec*1.7);
        float amp=.082+.036*sin(1.38*clockSec)+.037*wind;
        float wave=sin(phase)+.235*sin(ripple);
        float flex=run*(.32+.68*uv.x);
        objectNormal=normalize(vec3(-amp*((.32+1.36*uv.x)*wave+flex*(3.55*cos(phase)+1.485*cos(ripple))),
           amp*flex*(.68*cos(phase)+.467*cos(ripple)),1.));
      `).replace('#include <begin_vertex>',`
        #include <begin_vertex>
        transformed.z+=amp*flex*wave;
        transformed.y+=.06*flex*cos(phase*.53)-.13*run*uv.x;
        transformed.x-=.023*flex*(1.+sin(phase));
      `)
  }
  banner.customProgramCacheKey=()=>'campus-ripstop'
  const flag=new T.Mesh(cloth,banner)
  flag.name=print.name
  flag.position.set(hoistX+field.width/2,sleeveY,mast.z)
  world.add(flag)
  for(const s of [-1,1])for(let i=0;i<8;i++)hedge(s*(16+i*4.5),12+Math.sin(i)*3,5,1.3,3)
  for(const [x,z,w,d] of [[-6,-164,12,26],[13,-70,18.6,53],[101,141,14,27],[101,82,15,16],[105,24,14,20],[31,-25,4,40],[-27,-31,4,27],[-37,-100,15,33],[39,-82,47,3],[87,46,76,2.6],[75,105,30,2.4],[-34,47.5,43,2.9],[-34,168,43,2.9]]){
    slab('#d6d0c5',x,z,w,d,.035,'paving')
  }
  for(let j=0;j<11;j++){
    const z=-174+j*12
    if(Math.abs(z+148)>6)for(const x of [-30,51,155.7])tree(x,z,8)
    if(Math.abs(64+j*7-105)>8)tree(64+j*7,27,6.3)
    if(j!==1)tree(67+j*7,95,7.3)
    if(Math.abs(66+j*7-101)>8)tree(66+j*7,148,7.7)
  }
  // Athletics and ball courts, line art in physical surface UVs.
  slab('#fff',-101,-130,96,144,.072,'pitch')
  zones.push({x:-101,z:-130,w:96,d:144,h:.1,id:'field'})
  solid(-155,-130,8,87,5,'field')
  for(const [x,z] of [[-152,-181],[-152,-79],[-51,-171],[-51,-89]])solid(x,z,1.1,1.1,22)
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
      solid(x,z,.23,.23,3.92)
    }
    if(i!==4)for(const j of [0,1,3,4])tree(-47+j*6.5,z+12,5.5)
    lamp(-15,z,6.4)
  }
  zones.push({x:-34,z:108,w:35,d:120,h:.14,id:'courts'})
  const garden=buildGarden(world,fx,tree,lamp,solid)
  for(let i=0;i<3;i++){
    const decor=new T.Mesh(new T.TorusGeometry(1.56+i*.22,.16,6,36),fx.prepare(new T.MeshLambertMaterial({color:i===1?'#e1a12f':'#c13318'})))
    decor.position.set(21+i*2.38,2.2,103);world.add(decor)
  }
  slab('#cfd2ce',0,207,74,38,.092,'paving')
  for(const s of [-1,1]){
    solid(s*17,211,12,3.5,4.5,'gate')
  }
  sign('立德善事思源奋进',0,1.82,208.87,8.5,1.28)
  solid(0,207,12,4,4,'gate')
  const street=buildStreet(world,fx,solid)
  const covers=[...street.floors,...floors.filter(t=>t.map==='pitch'||t.map==='basket')]
  for(const {color,x,z,w,d,h,map} of visiblePaving(slabs,covers))add('floor',color,x,h,z,w,d,1,0,map)
  floors.push(...street.floors)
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
  const {clear,cameraClear,deckHeight}=campusCollision(solids,[...targets,...garden.targets],avenueTrees,world.children)
  return {targets:[...targets,...street.targets,...garden.targets] as T.Mesh[],placeAt,clear,cameraClear,terrain,roof,avenueTrees,ground,lamps,solids,wall:surfaces.wall,brick:surfaces.brick}
}
