import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {sites,type Layer,type Mode,type Site} from './data'
import type {Effects} from './materials'
import {buildings,buildingFeeds,extensions,buildingNetwork,blockLevel,type Cable} from './buildingPower'

// Evaluated after fog and output conversion, in the display colour space.
// Density, cable spill and building demand share one campus-aligned lookup.
export const analysisComposite=`
  if(layerID>.5){
    vec2 uvField=p.xz/512.+.5;
    vec4 field=texture2D(analysisField,clamp(uvField,.001,.999));
    field*=1.-smoothstep(244.,255.,max(abs(p.x),abs(p.z)));
    float zoomLight=1.;
    if(analysisFocus>=0.){
      vec4 place=region[int(analysisFocus+.5)];
      zoomLight=1.-smoothstep(.77,1.84,distance(p.xz,place.xy)/place.z);
    }
    float overhead=smoothstep(4.,44.,cameraPosition.y);
    float visibility=mix(.52,1.,overhead);
    float lum=dot(base,vec3(.25,.66,.09));
    float ground=1.-smoothstep(.28,3.,p.y);
    float roof=smoothstep(12.,20.,p.y);
    float flatSurface=.28+.72*max(ground,roof);
    if(surface==1.)flatSurface=0.;
    vec3 muted=mix(base,vec3(.19,.48,.71)*lum,.43);
    base=mix(base,muted*(.63+.14*hologram+.12*zoomLight),visibility);
    if(layerID<1.5){
      float v=field.r;
      float heatFocus=(analysisFocus<0.?1.:.46+.54*zoomLight);
      float phase=clockSec*.92+sin(p.x*.073+p.z*.11)*1.8;
      float h=clamp(v*(1.+.026*sin(phase)),0.,1.);
      vec3 heat=mix(vec3(.135,.279,1.),vec3(.0,.86,1.),smoothstep(.04,.21,h));
      heat=mix(heat,vec3(.04,1.,.57),smoothstep(.21,.37,h));
      heat=mix(heat,vec3(1.,.903,.142),smoothstep(.37,.54,h));
      heat=mix(heat,vec3(1.,.383,.079),smoothstep(.54,.70,h));
      heat=mix(heat,vec3(1.,.076,.297),smoothstep(.70,.86,h));
      float level=h*9.;
      float aa=max(.005,fwidth(level));
      float contour=1.-smoothstep(aa*.25,aa*1.52+.010,abs(fract(level+.5)-.5));
      contour*=1.-smoothstep(.21,.49,aa);
      float pulse=pow(max(0.,cos(v*18.+clockSec*1.34)),10.);
      float fill=smoothstep(.013,.152,v)*flatSurface*visibility*heatFocus;
      base=mix(base,heat*(.80+lum*.62),fill*(.51+.31*h));
      base+=heat*fill*(.14+.12*pulse)+mix(heat,vec3(1.),.53)*contour*.37*fill;
    }else{
      float power=field.b;
      vec3 loadTint=mix(vec3(.016,.73,1.),vec3(1.,.73,.11),smoothstep(.16,.65,power));
      loadTint=mix(loadTint,vec3(1.,.29,.046),smoothstep(.65,1.,power));
      float strength=visibility*(.49+.51*zoomLight);
      base+=loadTint*strength*smoothstep(.06,.76,power)*(.17+roof*.19);
      base+=mix(vec3(.0,.79,1.),vec3(1.,.52,.09),field.a)*field.g*ground*.48*strength;
    }
  }
`

type Place=Site['id']
type XY=[number,number]
type Edge=Cable
const index=(id:Place)=>sites.findIndex(site=>site.id===id)
const peak=(field:'people'|'energy')=>Math.max(...sites.map(s=>s[field]))
const powerMax=peak('energy'),peopleMax=peak('people')
const demand=(id:Place)=>sites[index(id)].energy
const trunk:Place[]=['admin','hall','lab','library','dorm','field']
const north:Place[]=['library','dorm','field']
const feeders:Edge[]=[
  {path:[[0,202],[0,181]],serves:sites.map(s=>s.id)},
  {path:[[0,181],[0,111]],serves:[...trunk,'courts']},
  {path:[[0,111],[0,37]],serves:['admin','lab',...north]},
  {path:[[0,111],[57,111]],serves:['hall']},
  {path:[[0,111],[-16,111],[-16,120],[-20,120]],serves:['courts']},
  {path:[[0,37],[57,37]],serves:['lab',...north]},
  {path:[[57,37],[57,-44]],serves:north},
  {path:[[57,-44],[13,-44]],serves:['library','field','dorm']},
  {path:[[13,-44],[-37,-44]],serves:['field','dorm']},
  {path:[[-37,-44],[-37,-110],[-52,-110]],serves:['field']},
  {path:[[57,-44],[57,-148]],serves:['dorm']},
  {path:[[0,181],[57,181],[57,167]],serves:['hall']},
  {path:[[0,181],[-34,181],[-34,167]],serves:['courts']},
  ...extensions,...buildingFeeds
]

// Elliptical kernels describe entrances, footprints and adjacent circulation.
// Secondary lobes are inferred from the paths, not additional person counts.
type Kernel=[Place,number,number,number,number,number]
const kernels:Kernel[]=[
  ['courts',-34,118,17,36,1],['courts',-31,67,16,19,.84],['courts',-23,153,14,16,.77],
  ['hall',99,118,38,21,1],['hall',89,73,31,21,.89],['hall',66,101,19,29,.72],
  ['hall',48,111,20,10,.65],['hall',57,144,13,22,.43],['hall',12,111,19,9,.45],
  ['field',-105,-124,41,50,1],['field',-83,-82,28,20,.73],
  ['admin',0,-3,42,17,.96],['admin',-3,28,24,17,1],['admin',0,57,11,22,.87],
  ['gate',0,204,25,14,1],['gate',0,171,16,29,.91],['gate',-4,131,11,27,.84],
  ['library',15,-106,29,22,1],['library',11,-69,15,24,.76],
  ['lab',103,4,33,19,1],['lab',76,33,24,15,.82],['lab',43,37,22,10,.58],
  ['dorm',-6,-184,30,23,1],['dorm',-19,-165,22,15,.71]
]
const size=512, step=512/size
function fieldTexture(){
  const bytes=new Uint8Array(size*size*4)
  const sum=new Float32Array(size*size)
  function area(x:number,z:number,sx:number,sz:number,visit:(i:number,u:number,v:number)=>void){
    const left=Math.max(0,Math.floor((x-sx+256)/step)),right=Math.min(size,(x+sx+256)/step)
    const low=Math.max(0,Math.floor((z-sz+256)/step)),high=Math.min(size,(z+sz+256)/step)
    for(let y=low;y<high;y++)for(let col=left;col<right;col++){
      visit(y*size+col,(col+.5)*step-256-x,(y+.5)*step-256-z)
    }
  }
  for(const [id,x,z,rx,rz,weight] of kernels){
    const value=(sites[index(id)].people/peopleMax)**.42 * weight
    area(x,z,rx*3,rz*3,(i,u,v)=>{
      const a=u/rx+.108*Math.sin(v*.14+x),b=v/rz+.103*Math.sin(u*.126+z)
      const density=value*Math.exp(-.65*(a*a+b*b))
      sum[i]+=density*density
    })
  }
  const footprints=buildings.map(b=>({x:b.x,z:b.z,w:b.w,d:b.d,level:blockLevel(b)}))
  for(const site of sites){
    if(site.id==='field'||site.id==='courts')footprints.push({x:site.x,z:site.z,
      w:site.radius,d:site.radius,level:Math.sqrt(site.energy/powerMax)})
  }
  for(const {x,z,w,d,level} of footprints){
    area(x,z,w/2+30,d/2+30,(i,u,v)=>{
      const dist=Math.hypot(Math.max(0,Math.abs(u)-w/2),Math.max(0,Math.abs(v)-d/2))
      bytes[4*i+2]=Math.max(bytes[4*i+2],Math.round(255*level*Math.exp(-dist*dist/133)))
    })
  }
  for(let i=0;i<sum.length;i++){
    const x=(i%size)*step,z=Math.floor(i/size)*step
    const noise=.50+.22*Math.cos(x*.14+Math.sin(z*.24))+.21*Math.sin(z*.18+x*.078)
    bytes[4*i]=Math.min(255,Math.round(250*Math.sqrt(sum[i])*(.91+.16*noise)))
  }
  for(const {path,serves,level:rating} of feeders){
    const level=rating??Math.sqrt(Math.max(...serves.map(demand))/powerMax)
    for(let i=1;i<path.length;i++){
      const [x,z]=path[i-1],[xx,zz]=path[i],w=Math.abs(xx-x)*.5,h=Math.abs(zz-z)*.5
      area((x+xx)*.5,(z+zz)*.5,w+9,h+9,(n,u,v)=>{
        const d=Math.hypot(Math.max(0,Math.abs(u)-w),Math.max(0,Math.abs(v)-h))
        const spill=Math.round(255*Math.exp(-d*d/11))
        if(spill>bytes[4*n+1]){bytes[4*n+1]=spill;bytes[4*n+3]=Math.round(255*level)}
      })
    }
  }
  const map=new T.DataTexture(bytes,size,size)
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter
  map.generateMipmaps=true;map.needsUpdate=true
  return map
}

// Rounded junctions retain the actual straight road alignments.
function conduit({path,rise,height=.92}:Edge){
  const points=path.map(([x,z])=>new T.Vector3(x,height,z))
  if(rise)points.push(points[points.length-1].clone().setY(rise))
  const curve=new T.CurvePath<T.Vector3>()
  let from=points[0]
  for(let i=1;i<points.length-1;i++){
    const a=points[i-1],corner=points[i],c=points[i+1]
    const radius=Math.min(3,corner.distanceTo(a)*.32,corner.distanceTo(c)*.32)
    const p=corner.clone().lerp(a,radius/corner.distanceTo(a))
    const q=corner.clone().lerp(c,radius/corner.distanceTo(c))
    curve.add(new T.LineCurve3(from,p))
    curve.add(new T.QuadraticBezierCurve3(p,corner,q))
    from=q
  }
  const end=points[points.length-1]
  curve.add(new T.LineCurve3(from,end))
  return {curve,end}
}

const channels=`
  uniform float clockSec,hologram,analysisFocus;
  varying float emphasis,loadLevel;
  float focusWeight(float connections){
    if(analysisFocus<0.)return 1.;
    return mix(.23,1.19,mod(floor(connections/exp2(analysisFocus)),2.));
  }
  vec3 cableTint(float n){
    vec3 col=mix(vec3(.09,.89,1.),vec3(1.,.83,.23),smoothstep(.20,.68,n));
    return mix(col,vec3(1.,.36,.064),smoothstep(.68,1.,n));
  }
`
const flowVertex=channels+`
  attribute vec4 channel;
  uniform float halo;
  varying float along,facing,opacity,localPipe;
  void main(){
    localPipe=1.-step(.32,channel.w);
    along=channel.x;
    loadLevel=channel.y;
    emphasis=focusWeight(channel.z);
    vec3 direction=normalize(cameraPosition-position);
    facing=abs(dot(direction,normal));
    float altitude=smoothstep(4.,31.,cameraPosition.y);
    float viewDist=distance(cameraPosition,position);
    float visibility=mix(1.,clamp(viewDist/218.,.82,1.92),localPipe);
    float radius=(1.+halo*mix(2.85,2.25,localPipe))*mix(.28,1.,altitude)
      *mix(.85,1.12,emphasis)*visibility;
    vec3 p=position+normal*channel.w*(radius-1.);
    opacity=mix(.54,1.,altitude)*smoothstep(.8,6.,distance(position,cameraPosition));
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }
`
const flowFragment=channels+`
  uniform float halo;
  varying float along,facing,opacity,localPipe;
  void main(){
    float phase=fract((clockSec*(9.+loadLevel*15.)-along)/mix(29.,18.,localPipe));
    float tail=exp(-phase*6.)*smoothstep(0.,.025,phase);
    float pulse=pow(max(0.,cos(phase*6.28318)),36.);
    float stripe=pow(max(0.,cos(along*2.08-clockSec*1.43)),32.);
    vec3 tint=cableTint(loadLevel);
    tint=mix(tint,vec3(1.,.97,.65),localPipe*.13*step(1.1,emphasis));
    float wall=1.-pow(facing,.41);
    vec3 core=tint*(.71+.24*facing+.14*stripe)+vec3(.06,.09,.15)*wall;
    core+=vec3(.42,.43,.34)*pow(facing,12.);
    core=mix(core,vec3(1.,1.,.88),clamp(tail*1.14+pulse,0.,1.));
    float alpha=opacity*emphasis*mix(1.,.78+.22*step(1.1,emphasis),localPipe);
    if(halo>.5){
      core=tint*(.59+.73*tail+.8*pulse);
      alpha*=pow(facing,3.)*(.51-.14*hologram);
    }
    gl_FragColor=vec4(core,clamp(alpha,0.,1.));
  }
`

type Junction={point:T.Vector3,level:number,mask:number,scale:number}
function gridGeometry(){
  const segments:T.BufferGeometry[]=[],nodes:Junction[]=[]
  const {cables,buildingCount,branchCount}=buildingNetwork()
  for(const edge of [...feeders,...cables]){
    const {serves}=edge
    const mask=serves.reduce((m,id)=>m|(1<<index(id)),0)
    const level=edge.level??Math.sqrt(Math.max(...serves.map(demand))/powerMax)
    const radius=edge.kind==='floor'?.104+.063*level:edge.kind==='roof'?.16:edge.kind==='riser'?.19+.108*level:
      .30+.27*level+(serves.length>1?.14:0)
    const {curve,end}=conduit(edge)
    const length=curve.getLength()
    const straight=edge.path.length+(edge.rise?1:0)===2
    const tube=new T.TubeGeometry(curve,straight?2:Math.ceil(length/(edge.kind?1.46:.98)),radius,edge.kind?7:10,false)
    const uv=tube.getAttribute('uv')
    const values=new Float32Array(uv.count*4)
    for(let i=0;i<uv.count;i++)values.set([uv.getX(i)*length+(edge.offset??0),level,mask,radius],i*4)
    tube.setAttribute('channel',new T.BufferAttribute(values,4))
    segments.push(tube)
    // Floor tees are compact markers. Large pulse rings belong to trunk nodes.
    const [x,z]=edge.path[0]
    if(edge.kind==='roof')continue
    const start=new T.Vector3(x,edge.height??.92,z)
    for(const point of edge.kind==='floor'?[start]:[start,end]){
      const old=nodes.find(n=>n.point.distanceToSquared(point)<.01)
      if(old){old.mask|=mask;old.level=Math.max(old.level,level)}
      else nodes.push({point,level,mask,scale:edge.kind==='floor'?.27:edge.kind==='riser'?.57:1})
    }
  }
  const tubes=mergeGeometries(segments)
  for(const g of segments)g.dispose()
  const marker=new T.InstancedBufferGeometry()
  const quad=new T.PlaneGeometry(2,2)
  marker.setAttribute('position',quad.getAttribute('position'))
  marker.setIndex(quad.index)
  marker.instanceCount=nodes.length
  marker.setAttribute('centerNode',new T.InstancedBufferAttribute(new Float32Array(
    nodes.flatMap(n=>n.point.toArray())),3))
  marker.setAttribute('signalData',new T.InstancedBufferAttribute(new Float32Array(
    nodes.flatMap(n=>[n.level,n.mask,n.scale])),3))
  quad.dispose()
  return {tubes,marker,buildingCount,branchCount}
}

const flaresVertex=channels+`
  attribute vec3 centerNode;
  attribute vec3 signalData;
  varying vec2 localPoint;
  varying float opacity;
  void main(){
    loadLevel=signalData.x;
    emphasis=focusWeight(signalData.y);
    localPoint=position.xy;
    vec4 view=viewMatrix*vec4(centerNode,1.);
    float size=clamp(-view.z*.017,1.1,8.)*(.8+loadLevel*.47);
    view.xy+=position.xy*size*signalData.z;
    opacity=smoothstep(1.,15.,-view.z);
    gl_Position=projectionMatrix*view;
  }
`
const flaresFragment=channels+`
  varying vec2 localPoint;
  varying float opacity;
  void main(){
    float r=length(localPoint);
    float phase=fract(clockSec*.61+loadLevel*.83);
    float ring=1.-smoothstep(.012,.066,abs(r-.36));
    float wave=(1.-smoothstep(.0,.053,abs(r-.37-.60*phase)))*(1.-phase);
    vec3 tint=cableTint(loadLevel);
    vec3 light=tint*(.27*exp(-3.*r*r)+ring*.86+wave*.79);
    light+=vec3(1.,.97,.83)*(1.-smoothstep(.08,.25,r));
    gl_FragColor=vec4(light,opacity*emphasis*(1.-smoothstep(.81,1.,r)));
  }
`

// Particle paths follow entrances and lanes. They encode relative activity only.
function footpaths(){
  const routes:[Place,XY,XY,number][]=[
    ['hall',[0,111],[57,111],5],['hall',[57,141],[101,141],7],
    ['hall',[57,37],[57,141],6],['hall',[101,141],[101,130],6],
    ['admin',[0,26],[0,112],10],['admin',[-42,37],[57,37],7],
    ['gate',[0,112],[0,201],10],['courts',[-16,59],[-16,161],3],
    ['courts',[-50,47],[-11,47],3],['field',[-142,-80],[-142,-166],3],
    ['field',[-61,-80],[-61,-166],3],['lab',[57,37],[105,37],6],
    ['lab',[105,37],[105,16],6],['library',[13,-93],[13,-44],9],
    ['library',[-37,-44],[57,-44],6],['dorm',[-6,-174],[-6,-148],6],
    ['dorm',[-37,-148],[57,-148],5]
  ]
  const start:number[]=[],end:number[]=[],args:number[]=[]
  let seed=17482
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  for(const [id,a,b,width] of routes){
    const length=Math.hypot(a[0]-b[0],a[1]-b[1])
    const value=Math.sqrt(sites[index(id)].people/peopleMax)
    const count=Math.ceil(length*(.36+1.09*value))
    for(let i=0;i<count;i++){
      const [from,to]=i%2?[a,b]:[b,a]
      const x=(from[1]-to[1])/length*width*.45*random()
      const z=(to[0]-from[0])/length*width*.45*random()
      const y=.54+random()*.76
      start.push(from[0]+x,y,from[1]+z)
      end.push(to[0]+x,y,to[1]+z)
      args.push(random(),(1.7+random()*2.2)/length,value,1<<index(id))
    }
  }
  const geom=new T.BufferGeometry()
  geom.setAttribute('position',new T.Float32BufferAttribute(start,3))
  geom.setAttribute('destination',new T.Float32BufferAttribute(end,3))
  geom.setAttribute('route',new T.Float32BufferAttribute(args,4))
  return geom
}
const trafficVertex=channels+`
  attribute vec3 destination;
  attribute vec4 route;
  void main(){
    float f=fract(route.x+clockSec*route.y);
    vec3 p=mix(position,destination,f);
    vec4 view=viewMatrix*vec4(p,1.);
    loadLevel=route.z;
    emphasis=focusWeight(route.w)*smoothstep(.0,.073,min(f,1.-f))*smoothstep(2.,12.,-view.z);
    gl_PointSize=clamp(1580./max(-view.z,1.),3.8,11.)*(.78+.34*route.z);
    gl_Position=projectionMatrix*view;
  }
`
const trafficFragment=channels+`
  void main(){
    float r=length(gl_PointCoord-.5)*2.;
    vec3 spark=mix(vec3(.17,.96,1.),vec3(1.,.82,.24),loadLevel);
    float alpha=(.51*exp(-4.*r*r)+.62*(1.-smoothstep(.10,.42,r)))*emphasis;
    gl_FragColor=vec4(mix(spark,vec3(1.),.53),alpha);
  }
`

export function analytics(scene:T.Scene,fx:Effects){
  const {clockSec,hologram,analysisField,analysisFocus}=fx.u
  const texture=fieldTexture()
  analysisField.value=texture
  const {tubes,marker,buildingCount,branchCount}=gridGeometry()
  function shader(vertexShader:string,fragmentShader:string,additive:boolean,halo=0){
    return new T.ShaderMaterial({
      uniforms:{clockSec,hologram,analysisFocus,halo:{value:halo}},
      vertexShader,fragmentShader,depthWrite:false,transparent:true,toneMapped:false,
      blending:additive?T.AdditiveBlending:T.NormalBlending
    })
  }
  const energy=new T.Group()
  const halo=new T.Mesh(tubes,shader(flowVertex,flowFragment,true,1))
  const cables=new T.Mesh(tubes,shader(flowVertex,flowFragment,false))
  const nodes=new T.Mesh(marker,shader(flaresVertex,flaresFragment,true))
  const traffic=new T.Points(footpaths(),shader(trafficVertex,trafficFragment,true))
  energy.name='Campus power distribution'
  traffic.name='Campus foot traffic'
  halo.renderOrder=4;cables.renderOrder=5;nodes.renderOrder=6
  traffic.renderOrder=4
  nodes.frustumCulled=traffic.frustumCulled=false
  energy.add(halo,cables,nodes)
  energy.visible=traffic.visible=false
  scene.add(energy,traffic)
  function update(layer:Layer,active:Site|undefined,mode:Mode){
    analysisFocus.value=active?index(active.id):-1
    energy.visible=layer==='energy'
    traffic.visible=layer==='people'&&mode!=='first'
  }
  function dispose(){
    scene.remove(energy,traffic)
    if(analysisField.value===texture)analysisField.value=null
    texture.dispose();tubes.dispose();marker.dispose();traffic.geometry.dispose()
    for(const item of [halo,cables,nodes,traffic])item.material.dispose()
  }
  return {update,dispose,buildingCount,branchCount}
}
