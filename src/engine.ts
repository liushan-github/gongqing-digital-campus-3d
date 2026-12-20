import {site as memorial,artCentre} from './memorialSite'
import {film} from './film'
import maleShadow from '../model/tripo/male/reflection.bin?url&inline'
import femaleShadow from '../model/tripo/female/reflection.bin?url&inline'
import {roomReflection} from './windowReflection'
import {studySpaces} from './indoors'
import type {Study,Room} from './lessons'
import {fractureMap} from './tracks'
import {footfalls,traction} from './footfalls'
import * as T from 'three'
import {illuminate,precipitation,type Climate} from './weather'
import {analytics} from './analytics'
import {createMeadow} from './vegetation'
import {sites,homeMarkers,type Site,type Layer,type Mode} from './data'
import {eye,aim,makeFX,survey} from './materials'
import {buildCampus} from './campus'
import {avenue,skyDome,horizon} from './nature'
import {glow} from './surfaces'
import {architecture} from './structures'
import {irradiance,reservoir,walkerShadow} from './lighting'
import {createPrecipitationState} from './precipitationState'
import {loadWalker,speeds,type Student,type StudentAction} from './walker'

export type View={places:import('./simulation').Sample['places'],context:string,study:Study,onNear:(zone:string)=>void,onInteract:(zone:string)=>void,onActor:()=>void,climate:Climate,student:Student,onShown:(id:Student)=>void,layer:Layer,active?:Site,focus:(site?:Site)=>void,mode:Mode,holo:boolean,paused:boolean,labels:boolean}
const {sin,cos,atan2,PI}=Math
const clamp=T.MathUtils.clamp
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const homeDelta=eye.clone().sub(aim)
const azimuth=atan2(homeDelta.x,homeDelta.z)
const elevation=Math.asin(homeDelta.y/homeDelta.length())
const heights:Record<string,number>={admin:21,hall:20,courts:.1,field:.1}
const anchors=sites.map(s=>new T.Vector3(s.id==='hall'?76:s.id==='admin'?25:s.x,heights[s.id]??s.alt,s.id==='hall'?108:s.z))
const entrances:Record<string,[number,number]>={
  admin:[1.7,42],hall:[99,151],lab:[104,37],field:[-101,-61],dorm:[-6,-155],
  library:[12,-69],gate:[0,220],courts:[-34,165]
}
export function createWorld(el:HTMLDivElement,state:()=>View,onFailure:()=>void){
  const canvasW=1920,canvasH=1080,world=new T.Scene(),camera=survey()
  const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
  renderer.setSize(canvasW,canvasH,false);renderer.setClearColor(0x112943)
  renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  const canvas=renderer.domElement
  canvas.tabIndex=0;canvas.setAttribute('aria-label','校园三维视图，拖动旋转，滚轮缩放，点击查看场所')
  el.append(canvas)
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.94
  world.fog=new T.FogExp2(0x637d98,.00198)
  const sun=new T.DirectionalLight(0xffdbac,2.22)
  sun.position.set(-247,156,96)
  sun.castShadow=true;sun.shadow.mapSize.set(4096,4096)
  Object.assign(sun.shadow.camera,{left:-252,right:252,bottom:-205,top:205,near:1,far:682})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.bias=-.000044;sun.shadow.normalBias=.022
  const skyLight=new T.HemisphereLight(0xbdd8ff,0xb6aea3,1.54)
  world.add(sun,skyLight)
  const shadow=new T.Mesh(new T.PlaneGeometry(1.8,1.1),new T.MeshBasicMaterial({color:0x010907,map:glow(),transparent:true,opacity:.88,depthWrite:false}))
  shadow.rotation.x=-PI/2;shadow.visible=false;world.add(shadow)
  // Keep separate near-field occlusion for the two shoes. The shared plane
  // follows the actor between scenes and its local +Y axis points to -Z.
  const footShade=[0,1].map(()=>{
    const ink=new T.MeshBasicMaterial({color:0x080908,map:shadow.material.map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetUnits:-1})
    const stamp=new T.Mesh(new T.PlaneGeometry(.335,.608),ink)
    shadow.add(stamp)
    return stamp
  })
  function groundContact(){
    if(!shadow.visible||!walker)return
    walker.body.updateMatrixWorld(true)
    const {left,right}=walker.soles()
    const angle=sitting>=0?walker.body.rotation.y:heading
    for(const [i,p] of [left,right].entries()){
      const stamp=footShade[i],rise=Math.max(0,p.y-player.y)
      const opacity=1-T.MathUtils.smoothstep(rise,.008,.182)
      stamp.visible=opacity>0
      if(!stamp.visible)continue
      // At toe-off the contact patch travels forwards and narrows.
      stamp.position.set(p.x-shadow.position.x,shadow.position.z-p.z,.0015)
      stamp.rotation.z=angle
      stamp.material.opacity=opacity*(room?.72:.59)
      stamp.scale.set(1+rise*2.8,.84+.16*opacity,1)
    }
  }
  const fill=new T.DirectionalLight(0xffead6,.95)
  fill.position.set(0,3,6)
  world.add(fill,fill.target)
  const fx=makeFX(),u=fx.u
  const fractures=fractureMap()
  u.iceMap.value=fractures
  const sky=skyDome(fx)
  world.add(sky)
  let loaded=false,closed=false,walker:Awaited<ReturnType<typeof loadWalker>>|undefined
  const campus=buildCampus(world,fx)
  const meadow=createMeadow(world,fx,campus)
  const dataLayers=analytics(world,fx)
  el.dataset.powerBlocks=String(dataLayers.buildingCount)
  el.dataset.powerBranches=String(dataLayers.branchCount)
  const contact=footfalls(world,fx,campus.terrain,el),slide=traction()
  const relight=illuminate(world,sun,skyLight,renderer,fx)
  const precipitationMode=precipitation(world,fx)
  const deposits=createPrecipitationState()
  const surfaceReadout=el.parentElement!.querySelector<HTMLElement>('.surface-state')!
  world.add(horizon(fx))
  u.lightAtlas.value=irradiance(campus)
  const water=reservoir(renderer,world,sky,fx)
  const actorShadow=walkerShadow(renderer,world,sun,fx)
  let lensMode='',focusDistance=4
  function focusPull(kind:string,metres:number,dt:number){
    if(kind!==lensMode||reduced)focusDistance=metres
    else focusDistance+=(metres-focusDistance)*(1-Math.exp(-dt*5.8))
    lensMode=kind
    return focusDistance
  }
  const optics=film(renderer,el),windows=roomReflection(renderer)
  // One live perspective for every camera. The poster is used only if WebGL fails.
  Promise.all([
    architecture(fx,campus.wall,campus.brick).then(({scene,environment,targets})=>{
      if(closed){release(scene);environment.dispose();return}
      world.environment=environment;world.environmentIntensity=.35
      world.add(scene);campus.targets.push(...targets)
      el.dataset.buildings='blender'
    }),
    avenue(renderer,fx,campus.avenueTrees).then(group=>{
      if(closed){release(group);return}
      world.add(group);el.dataset.trees='ready'
    })
  ]).then(()=>{
    if(closed)return
    water.invalidate();renderer.shadowMap.needsUpdate=true;loaded=true;dirty=true
    decode(state().student)
  }).catch(e=>{if(!closed){console.error('校园资源载入失败',e);onFailure()}})
  const pins=sites.map(s=>el.parentElement!.querySelector<HTMLButtonElement>('[data-place="'+s.id+'"]')!)
  const dot=el.parentElement!.querySelector<SVGGElement>('.map-person')!
  const bindings=new AbortController()
  const keys=new Set<string>(),motion=new T.Vector3(),player=new T.Vector3(-2.4,.09,95)
  let previousValues:View['places']|undefined
  let mode:Mode='orbit',prev:Site|undefined,prevLayer:Layer='overview'
  const lookDelta=new T.Vector2()
  // The rig follows ground elevation and user input, never the gait cycle.
  let boom=0,dollyAngle=0,eyeGround=NaN
  let facing=0,pitch=0,follow=4.6,heading=PI,portrait=false
  const at=aim.clone(),target=aim.clone(),goal=homeDelta.length()
  let yaw=azimuth,angle=yaw,tilt=elevation,elv=tilt,distance=goal,desired=goal
  let frame=0,last=0,dirty=true,idle=0,moving=false
  const pointer=new T.Vector2(),ray=new T.Raycaster()
  const drag=new Map<number,T.Vector2>()
  let moved=false,previousPinch=0,downButton=0
  // A decoded GLB stays off-scene until the draw that commits it. Only this
  // group may contain a student. Promise callbacks never change visibility.
  type Walker=Awaited<ReturnType<typeof loadWalker>>
  const socket=new T.Group(),visitors=new Map<Student,Walker>()
  const loading=new Set<Student>(),failed=new Set<Student>()
  world.add(socket)
  const interior=studySpaces(socket,shadow,world)
  let room:Room|null=null,sitting=-1,nearby=''
  const stood=new T.Vector3(),savedLook=new T.Vector2()
  function proximity(zone:string){
    if(zone!==nearby){nearby=zone;state().onNear(zone);el.dataset.nearby=zone}
  }
  let current:Student|undefined,published:Student|undefined
  let shadowOwner:Walker|undefined,lastCast=-1,previousCast=''
  function indoorSun(scene:T.Scene|null,clock:number){
    const caster=scene&&mode==='third'?walker:undefined
    if(caster!==shadowOwner){
      shadowOwner?.body.traverse(o=>{if(o instanceof T.SkinnedMesh)o.castShadow=false})
      caster?.body.traverse(o=>{if(o instanceof T.SkinnedMesh)o.castShadow=true})
      shadowOwner=caster
    }
    if(!scene){lastCast=-1;previousCast='';return}
    // Reuse the room's sun, so a person and a desk in the same shaft of
    // light occlude one another. A stationary reader only needs pose updates.
    const id=[room,mode,current,sitting,el.dataset.motion].join('/')
    if(id===previousCast&&!moving&&clock-lastCast<(id.endsWith('/clap')?.067:.18))return
    scene.traverse(o=>{if(o instanceof T.DirectionalLight&&o.castShadow)o.shadow.needsUpdate=true})
    renderer.shadowMap.needsUpdate=true
    previousCast=id;lastCast=clock
  }
  function decode(id:Student){
    if(closed||visitors.has(id)||loading.has(id)||failed.has(id))return
    loading.add(id)
    loadWalker(renderer,id,id==='male'?maleShadow:femaleShadow).then(w=>{
      if(closed){w.dispose();release(w.body);return}
      w.body.traverse(part=>part.layers.enable(6))
      if(id==='female')interior.teacher(w.body)
      visitors.set(id,w)
      dirty=true
    }).catch(e=>{
      if(!closed){failed.add(id);dirty=true;console.error('人物加载失败',e)}
    }).finally(()=>loading.delete(id))
  }
  let pendingAction:StudentAction|undefined
  function perform(id:StudentAction){
    if(sitting>=0||!['first','third'].includes(state().mode))return
    if(state().mode==='first'&&id!=='jump')return
    if(walker&&current===state().student)walker.action(id)
    else pendingAction=id
    dirty=true
  }
  function avatar(id:Student){
    decode(id)
    const next=visitors.get(id)
    if(next&&id!==current){
      const phase=walker?.phase()
      next.sync(phase)
      socket.clear().add(next.body)
      walker=next;current=id
    }
    if(pendingAction&&walker&&id===current){walker.action(pendingAction);pendingAction=undefined}
    socket.visible=mode==='third'&&!!walker
    if(next)decode(id==='male'?'female':'male')
  }
  function publishAvatar(s:View){
    if(mode!=='third'){el.dataset.walker='hidden';return}
    if(walker&&current){
      el.dataset.student=current
      el.dataset.tris=String(walker.tris);el.dataset.bones=String(walker.bones)
      if(published!==current){published=current;s.onShown(current)}
    }
    el.dataset.walker=failed.has(s.student)?'error':current===s.student?'ready':'loading'
  }
  function pulse(p:T.Vector3){
    fx.click(p);dirty=true
    el.dataset.wave=[p.x,p.y,p.z].map(n=>n.toFixed(2)).join(',')
    el.dataset.clicks=String(Number(el.dataset.clicks||0)+1)
  }
  function select(site?:Site){
    if(site)pulse(anchors[sites.indexOf(site)])
    state().focus(site)
  }
  function home(){
    if(state().layer==='overview'){
      target.copy(aim);desired=goal;yaw=azimuth;tilt=elevation
    }else{
      // Compose the entire network inside the page's central opening.
      target.set(6,0,28);desired=640;yaw=1.16;tilt=.91
    }
    angle=azimuth+Math.atan2(sin(angle-azimuth),cos(angle-azimuth))
    dirty=true
  }
  function reset(){
    boom=0;eyeGround=NaN
    state().focus(undefined);prev=undefined;home()
    slide.reset();contact.reset()
    if(sitting>=0)return
    if(room){player.set(0,0,room==='library'?5.53:6.4);heading=PI;facing=0;pitch=.023;portrait=false;return}
    player.set(-2.4,.09,95);heading=PI;pitch=.105;facing=.025;follow=4.6;portrait=false
    if(mode==='fly'){player.set(28,80,193);pitch=-.43;facing=-.13}
  }
  let destination=''
  function teleport(id:string){
    lookDelta.set(0,0);boom=0;eyeGround=NaN
    // A tour mode change can be waiting for the next animation frame.
    if(state().mode!==mode){destination=id;return}
    slide.reset();contact.reset()
    if(id==='ice'){
      if(mode==='fly'||u.ice.value<.90)return
      if(campus.terrain(player.x,player.z).map==='water')return shore()
      player.set(-112,.02,91);facing=.28;pitch=.13;heading=PI-facing;portrait=false
      return
    }
    if(id==='youth'){
      player.set(memorial.viewX,mode==='fly'?2.28:.12,memorial.viewZ)
      facing=memorial.heading;pitch=mode==='fly'?.018:mode==='third'?.018:.086
      heading=PI-facing;portrait=false;dirty=true
      return
    }
    if(id==='gallery'){
      shore();player.z=68.5;facing=Math.PI/2;heading=Math.PI/2
      return
    }
    const [x,z]=entrances[id]
    player.set(x,mode==='fly'?24:.12,z)
    heading=PI;pitch=mode==='fly'?-.55:({admin:.197,hall:.21,library:.208,dorm:.19,lab:.17}[id]??.044);facing=0;dirty=true;portrait=false
  }
  function shore(){
    boom=0;eyeGround=NaN
    player.set(-58,.04,66);heading=-PI/2;facing=-PI/2;pitch=.105;portrait=false
    slide.reset();contact.reset()
  }
  function zoom(scale:number){
    if(mode==='orbit')desired=clamp(desired/scale,44,state().layer==='overview'?504:820)
    else if(mode==='third')follow=clamp(follow/scale,2.2,10)
    dirty=true
  }
  function pan(x:number,y:number){
    const k=desired*.00065
    target.x=clamp(target.x-k*(cos(yaw)*x+sin(yaw)*y),-176,174)
    target.z=clamp(target.z-k*(-sin(yaw)*x+cos(yaw)*y),-192,195)
  }
  function start(e:PointerEvent){
    if(mode!=='orbit')canvas.focus({preventScroll:true})
    drag.set(e.pointerId,new T.Vector2(e.clientX,e.clientY))
    canvas.setPointerCapture(e.pointerId)
    downButton=e.button;moved=drag.size>1
    if(moved){const [a,b]=Array.from(drag.values());previousPinch=a.distanceTo(b)}
  }
  function move(e:PointerEvent){
    const a=drag.get(e.pointerId);if(!a)return
    const dx=e.clientX-a.x,dy=e.clientY-a.y
    if(!moved&&Math.abs(dx)+Math.abs(dy)<3)return
    a.set(e.clientX,e.clientY);moved=true;dirty=true
    if(drag.size>=2){
      const [one,two]=Array.from(drag.values()),d=one.distanceTo(two)
      if(d>5&&previousPinch>5)zoom(d/previousPinch)
      previousPinch=d;return
    }
    if(mode==='orbit'){
      if(downButton!==0||e.shiftKey)pan(dx,dy)
      else {yaw-=dx*.005;tilt=clamp(tilt+dy*.004,.14,1.46)}
    }else{
      lookDelta.x+=dx*.0046;lookDelta.y-=dy*.0038
    }
  }
  function end(e:PointerEvent){
    if(!drag.delete(e.pointerId)||moved||downButton!==0||e.type!=='pointerup')return
    const rect=canvas.getBoundingClientRect()
    pointer.set(2*(e.clientX-rect.left)/rect.width-1,1-2*(e.clientY-rect.top)/rect.height)
    ray.setFromCamera(pointer,camera)
    if(mode==='third'&&walker){
      // Keep the selection shape close to the silhouette so that a shelf
      // visible just over the shoulder still receives the click.
      const top=(current==='male'?1.78:1.66)-(sitting>=0?.4:0)+walker.lift()
      const head=player.clone(),neck=player.clone(),feet=player.clone()
      head.y+=top-.135;neck.y+=top-.39;feet.y+=sitting>=0?.52:.14+walker.lift()
      if(ray.ray.distanceSqToSegment(neck,head)<.16**2||ray.ray.distanceSqToSegment(feet,neck)<.236**2){
        state().onActor();return
      }
    }
    if((mode==='third'||mode==='first')&&sitting<0){
      const zone=interior.pick(ray.ray)
      if(zone){state().onInteract(zone);return}
      if(room)return
    }
    if(room||sitting>=0)return
    const hit=ray.intersectObjects(campus.targets,false)[0]
    if(hit){
      pulse(hit.point)
      state().focus(campus.placeAt(hit.point))
    }else state().focus(undefined)
  }
  function wheel(e:WheelEvent){e.preventDefault();zoom(Math.exp(-clamp(e.deltaY,-200,200)*.0018))}
  function key(e:KeyboardEvent){
    if(e.type==='keydown'&&(e.defaultPrevented||e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement))return
    if(mode!=='fly'&&e.code==='KeyE')return
    if(mode==='orbit'||e.altKey||e.ctrlKey||e.metaKey)return
    if(!/^(Key[WASDEQ]|Arrow(Up|Down|Left|Right)|Shift(Left|Right))$/.test(e.code))return
    e.preventDefault()
    if(e.type==='keydown')keys.add(e.code);else keys.delete(e.code)
    dirty=true
  }
  function blur(){keys.clear();drag.clear();lookDelta.set(0,0);boom=0;eyeGround=NaN;slide.reset();dirty=true}
  function walk(dt:number){
    const held=(...codes:string[])=>Number(codes.some(c=>keys.has(c)))
    const forward=held('KeyW','ArrowUp')-held('KeyS','ArrowDown'),right=held('KeyD')-held('KeyA')
    facing+=(held('ArrowRight')-held('ArrowLeft'))*dt*1.85
    const flying=mode==='fly',sprint=!!held('ShiftLeft','ShiftRight')
    const rise=flying?held('KeyE')-held('KeyQ'):0
    const speed=flying?(sprint?39:16):(sprint?speeds.run:speeds.walk)
    const frozen=!room&&u.ice.value>=.90
    if(!room&&!flying&&!frozen&&campus.terrain(player.x,player.z).map==='water')shore()
    if(portrait&&(forward||right)){portrait=false;facing=heading-PI;pitch=.105}
    motion.set(sin(facing)*forward+cos(facing)*right,rise,-cos(facing)*forward+sin(facing)*right).normalize().multiplyScalar(speed)
    const old=player.clone()
    const gripLoss=flying||room||state().paused?0:contact.iceAt(player.x,player.z)
    const {velocity,balance,lateral}=slide.advance(motion,gripLoss,dt,(walker?.lift()??0)>.001)
    const steps=Math.max(1,Math.ceil(velocity.length()*dt/.19))
    for(let i=0;i<steps;i++){
      const nextX=player.x+velocity.x*dt/steps,nextZ=player.z+velocity.z*dt/steps
      const check=(x:number,z:number)=>room?interior.clear(x,z):flying?Math.abs(x)<=217&&z>=-255&&z<=222&&campus.cameraClear(x,z,player.y):campus.clear(x,z,player.y,frozen)
      if(check(nextX,player.z))player.x=nextX
      else velocity.x=0
      if(check(player.x,nextZ))player.z=nextZ
      else velocity.z=0
      if(flying){
        const height=clamp(player.y+velocity.y*dt/steps,2,185)
        if(campus.cameraClear(player.x,player.z,height))player.y=height
      }
    }
    const ground=room?{h:0,map:room}:campus.terrain(player.x,player.z)
    const atEntrance=room==='library'&&player.z>=5.5&&Math.abs(player.x)<1.9
    const near=interior.near(player)
    proximity(flying?'':atEntrance&&state().study.book>=0?'seat0':near||(atEntrance?'shelf0':''))
    if(!flying)player.y=ground.h+.005
    el.dataset.surface=flying?'air':ground.map
    el.dataset.skate=String(frozen&&!flying)
    el.dataset.slip=balance.toFixed(3)
    el.dataset.speed=velocity.length().toFixed(3)
    moving=Math.hypot(old.x-player.x,old.z-player.z)>.0001
    if(moving){
      portrait=false
      const aimHeading=atan2(player.x-old.x,player.z-old.z)
      heading+=atan2(sin(aimHeading-heading),cos(aimHeading-heading))*(1-Math.exp(-dt*16))
    }
    if(!flying&&walker){
      const phase=walker.phase()
      walker.balance(moving?balance:0,lateral)
      const gait=walker.step(moving&&(forward!==0||right!==0),sprint,state().paused&&!moving&&!phase.action&&(phase.move??0)<.001?0:dt)
      el.dataset.motion=gait
      el.dataset.lift=walker.lift().toFixed(3)
      walker.body.position.copy(player)
      walker.body.rotation.y=heading
      // The boot compresses the loose top layer without moving the collision plane.
      if(!room)walker.body.position.y-=.018*u.snowCover.value*(1-T.MathUtils.smoothstep(walker.lift(),0,.065))
      if(!room)contact.step(walker,heading,velocity,moving,state().paused)
      shadow.position.set(player.x,player.y+.004,player.z)
    }
    if(mode!=='third')portrait=false
    el.dataset.portrait=String(portrait)
    const targetDir=new T.Vector3(sin(facing)*cos(pitch),sin(pitch),-cos(facing)*cos(pitch))
    camera.position.copy(player)
    if(!flying){
      // Ease kerbs and paving seams without moving the contact points. On a
      // teleport or a large level change the new floor is authoritative.
      if(!Number.isFinite(eyeGround)||reduced||Math.abs(eyeGround-player.y)>.28)eyeGround=player.y
      else eyeGround+=(player.y-eyeGround)*(1-Math.exp(-dt*12))
      camera.position.y=eyeGround+(mode==='third'?1.42:(state().student==='male'?1.64:1.54)+(walker?.lift()??0))
    }
    if(mode==='third'){
      const gesture=walker?.phase().action
      const close=portrait&&!gesture
      camera.fov=close?37:portrait?54:room?64:53
      if(portrait){
        camera.position.y=player.y+(close?(current==='male'?1.62:1.52):1.41)
        targetDir.set(sin(facing),-.045,-cos(facing))
      }
      const back=targetDir.clone().multiplyScalar(close?-1.18:portrait?-3.52:room?-2.26:-follow)
      back.y=portrait?.025:Math.max(-.92,back.y+1.15)
      const smooth=!reduced&&!portrait&&boom>0
      if(!smooth){
        dollyAngle=facing
      }else{
        // Bound yaw lag to 8 degrees so a sudden reversal remains controllable.
        const delta=facing-dollyAngle
        const lag=clamp(atan2(sin(delta),cos(delta))*Math.exp(-dt*5.7),-.14,.14)
        dollyAngle=facing-lag
        const arcX=back.x*cos(lag)+back.z*sin(lag)
        back.z=back.z*cos(lag)-back.x*sin(lag)
        back.x=arcX
      }
      // Probe a buffered line, including the near plane. Prefer the main
      // angle. In tight corners try either shoulder before clipping the model.
      const anchor=camera.position.clone(),candidate=new T.Vector3(),step=new T.Vector3()
      const n=Math.max(8,Math.ceil(back.length()/.14))
      let reach=0
      for(const a of [0,.62,-.62,1.26,-1.26,1.93,-1.93,Math.PI]){
        step.set(back.x*cos(a)+back.z*sin(a),back.y,back.z*cos(a)-back.x*sin(a)).divideScalar(n)
        candidate.copy(anchor)
        for(let i=1;i<=n;i++){
          candidate.add(step)
          if(!(room?interior.clear(candidate.x,candidate.z,candidate.y):campus.cameraClear(candidate.x,candidate.z,candidate.y)))break
          if(i>reach){camera.position.copy(candidate);reach=i}
        }
        // At the entrance the rear wall limits the boom to 1.4 m.
        // Stay on-axis there instead of snapping between shoulders.
        if(reach*step.length()>=(close?.89:room?1.04:1.62))break
      }
      const limit=camera.position.distanceTo(anchor)
      // Retract immediately on contact. The spring only lengthens inside a
      // collision-tested segment, never across a wall or the corner of a seat.
      boom=(reduced||portrait||!boom||limit<boom)?limit:boom+(limit-boom)*(1-Math.exp(-dt*9))
      if(limit>0)camera.position.lerp(anchor,1-boom/limit)
      el.dataset.followClearance=boom.toFixed(3)
      const y=close?(current==='male'?1.573:1.46):portrait?1.13:1.25
      const look=player.clone().add(new T.Vector3(0,y,0)).addScaledVector(targetDir,portrait?0:1.24)
      if(!portrait){
        // Smaller reframing on the inside of a bend. The same projected
        // actor coordinates are used for hit testing and the action menu.
        const lead=clamp(facing-dollyAngle,-.14,.14)*Math.min(1.82,boom*.53)
        const offset=room?0:Math.min(1.34,boom*.32)
        look.addScaledVector(new T.Vector3(cos(facing),0,sin(facing)),offset+lead)
        look.y+=eyeGround-player.y+.19*(walker?.lift()??0)
      }
      camera.lookAt(look)
    }else {camera.fov=flying?57:room?58:64;camera.lookAt(camera.position.clone().add(targetDir))}
    dot.style.transform='translate('+(270+player.x)+'px,'+(290+player.z)+'px) rotate('+facing+'rad)'
    el.dataset.player=player.toArray().map(n=>n.toFixed(3)).join(',')
  }
  let readingBefore=false
  function seated(dt:number,s:Study){
    const seat=interior.seat(sitting)!
    player.set(seat.x,seat.y,seat.z)
    moving=false;portrait=false
    el.dataset.portrait='false';el.dataset.speed='0';el.dataset.slip='0'
    if(walker){
      walker.body.position.copy(player);walker.body.rotation.y=seat.angle
      el.dataset.motion=walker.step(false,false,state().paused?0:dt)
      el.dataset.lift='0.000'
    }
    shadow.position.set(player.x,player.y+.005,player.z)
    const read=(room==='library'||s.outdoorReading)&&s.book>=0
    if(read!==readingBefore){pitch=read?-.66:-.06;facing=PI-seat.angle;readingBefore=read}
    if(mode==='first'){
      camera.fov=room==='hall'?47:read?55:62
      if(read&&walker){socket.visible=true;camera.near=.225}
      camera.position.copy(player).y+=current==='female'?1.18:1.26
      camera.lookAt(camera.position.clone().add(new T.Vector3(sin(facing),Math.tan(pitch),-cos(facing))))
    }else{
      const look=player.clone()
      if(room==='hall'){
        camera.fov=60
        camera.position.set(player.x+.52,1.76,player.z+Math.min(2.12,7.65-player.z))
        look.set(player.x*.33,1.13,-6.8)
      }else if(room==='library'){
        camera.fov=51
        camera.position.set(player.x+(player.x>0?-1:1),1.68,player.z+1.08)
        look.add(new T.Vector3(0,read?.94:1.12,-.34))
      }else{
        camera.fov=47
        const a=facing-(PI-seat.angle)
        const h=clamp(1.38-1.28*pitch,.92,2.46)
        const radius=2.93
        look.y+=.80
        // Begin beyond the occupied seat and its collision margin. Select a
        // clear neighbouring angle if a pillar blocks the preferred view.
        let reach=0
        camera.position.copy(look)
        for(const offset of [0,.55,-.55,1.16,-1.16,Math.PI]){
          const dx=sin(seat.angle)*radius*cos(.85+a+offset),dz=radius*sin(.85+a+offset)
          for(let j=13;j<=28;j++){
            const k=j/28,x=player.x+dx*k,z=player.z+dz*k,y=look.y+(h-look.y)*k
            if(!campus.cameraClear(x,z,y))break
            if(j>reach){camera.position.set(x,y,z);reach=j}
          }
          if(reach>=21)break
        }
        if(!reach)camera.position.set(player.x,2.24,player.z+.52)
        el.dataset.followClearance=camera.position.distanceTo(look).toFixed(3)
      }
      camera.lookAt(look)
    }
    el.dataset.player=player.toArray().map(n=>n.toFixed(3)).join(',')
  }
  const point=new T.Vector3()
  function positionInteraction(s:View){
    if(mode!=='third'&&mode!=='first')return
    if(!room&&u.ice.value>=.9){
      const ice=el.parentElement!.querySelector<HTMLElement>('.ice-tour')
      const onLake=el.dataset.surface==='water'
      const bank=Math.abs(player.x+61)<6&&player.z>-18&&player.z<150
      if(ice){
        if(onLake)point.copy(player).add(new T.Vector3(0,.63,0))
        else point.set(-61.5,.17,player.z)
        point.project(camera)
        const attached=(onLake||bank)&&point.z>0&&point.z<1&&Math.abs(point.x)<1&&Math.abs(point.y)<1
        ice.dataset.attached=String(attached)
        ice.setAttribute('aria-label',onLake?'返回岸边':'冰面滑行')
        ice.style.left=attached?clamp((1+point.x)*960+(onLake?154:0),300,1800)+'px':''
        ice.style.top=attached?clamp((1-point.y)*540-30,204,987)+'px':''
      }
    }
    const target=el.parentElement!.querySelector<HTMLElement>('[data-anchor]')
    if(!target)return
    const zone=s.context
    let x=960,y=870,visible=false
    if(zone==='stand'){
      if(mode==='third'){
        point.copy(player);point.y+=1.07;point.project(camera)
        // A book is held toward the desk, so keep the controls on the
        // outer shoulder and away from the printed page.
        const side=room==='library'?Math.sign(player.x):point.x>.1?-1:1
        x=(1+point.x)*960+side*(room==='library'?224:208);y=(1-point.y)*540-54
      }else{x=readingBefore?484:1110;y=895}
      visible=true
    }else if(zone&&interior.anchor(zone,point)){
      point.project(camera)
      x=(1+point.x)*960;y=(1-point.y)*540-13
      visible=Math.abs(point.x)<1.02&&point.z<1&&point.z>0&&point.y<.8&&point.y> -1.18
    }
    target.style.visibility=visible?'visible':'hidden'
    if(visible){
      if(x<310&&y>685&&!room)x=314
      target.style.left=Math.round(clamp(x,96,1800))+'px'
      target.style.top=Math.round(clamp(y,190,994))+'px'
    }
  }
  function positionLabels(s:View){
    const rects:number[][]=[]
    const order=sites.map((_,i)=>i).sort((a,b)=>Number(s.active===sites[b])-Number(s.active===sites[a]))
    for(const i of order){
      const site=sites[i],pin=pins[i]
      if(!pin)continue
      const defaultMark=homeMarkers[site.id]
      const primary=s.layer==='overview'&&mode==='orbit'&&!s.active
      if(!s.labels||primary&&!defaultMark&&u.home.value>.5||mode!=='orbit'&&site!==s.active){pin.style.visibility='hidden';continue}
      point.copy(s.layer==='overview'&&defaultMark?anchors[i]:point.set(site.x,site.alt,site.z)).project(camera)
      const x=960*(1+point.x),y=540*(1-point.y)
      const w=pin.offsetWidth,h=pin.offsetHeight,l=Math.round(x-w/2),t=Math.round(y-h-7)
      const hidden=point.z< -1||point.z>1||l<438||l+w>1482||t<(s.layer!=='overview'&&!s.active?268:210)||y>(s.active?784:910)
        ||(l+w>1410&&y>695)||rects.some(([a,b,c,d])=>l+w+6>a&&l-6<c&&y>b&&t<d)
      pin.style.visibility=hidden?'hidden':'visible'
      if(!hidden){rects.push([l,t,l+w,y]);pin.style.transform='translate3d('+l+'px,'+t+'px,0)'}
    }
  }
  const {signal}=bindings
  canvas.addEventListener('pointerdown',start,{signal});canvas.addEventListener('pointermove',move,{signal})
  for(const type of ['pointerup','pointercancel','lostpointercapture'] as const)canvas.addEventListener(type,end,{signal})
  canvas.addEventListener('wheel',wheel,{passive:false,signal})
  canvas.addEventListener('contextmenu',e=>e.preventDefault(),{signal})
  window.addEventListener('keydown',key,{signal});window.addEventListener('keyup',key,{signal});window.addEventListener('blur',blur,{signal})
  function lost(e:Event){e.preventDefault();cancelAnimationFrame(frame);onFailure()}
  canvas.addEventListener('webglcontextlost',lost,{signal})
  let lightingKey='',lastKey='',elapsed=0,frameCount=0
  // Scale only the moving WebGL view. UI and stationary views stay native.
  let renderScale=1,frameMean=.022,stillTime=0,travelTime=0
  function budget(dt:number){
    // Keep the drawing buffer fixed while rotating. Reallocating it in the
    // middle of a drag caused a conspicuous edge/texture jump.
    if(drag.size&&mode!=='orbit')return
    const travelling=mode!=='orbit'&&moving
    stillTime=travelling?0:stillTime+dt
    travelTime=travelling?travelTime+dt:0
    if(travelling&&dt<.13)frameMean+=.075*(dt-frameMean)
    let scale=renderScale
    if(mode==='orbit'||stillTime>1.15)scale=1
    else if(travelTime>.65&&frameMean>.034)scale=Math.min(scale,.85)
    if(travelTime>1.9&&frameMean>.049)scale=.75
    if(renderScale!==scale){
      renderScale=scale
      renderer.setSize(canvasW*scale,canvasH*scale,false)
    }
    el.dataset.resolution=String(renderScale)
  }
  function animate(t:number){
    frame=requestAnimationFrame(animate)
    if(document.hidden||t-last<15||!loaded||el.dataset.cover)return
    const wallTime=last?Math.min(.35,(t-last)/1000):0
    const dt=Math.min(.1,wallTime);last=t
    const s=state()
    if(s.mode!==mode){
      const previous=mode;mode=s.mode;blur();prev=undefined
      if(portrait){facing=heading-PI;pitch=.105;portrait=false}
      if(mode==='orbit'){home();proximity('')}
      if(mode!=='third'){socket.visible=false;failed.clear()}
      if(previous==='orbit'||mode==='fly'||previous==='fly')reset()
      if(mode!=='orbit'){canvas.focus({preventScroll:true});camera.clearViewOffset();camera.aspect=16/9;camera.fov=mode==='fly'?57:64}
    }
    const visit=s.study
    camera.near=.14
    if(interior.change(visit.room)){
      windows.clear()
      const previous=room
      room=visit.room;blur();contact.reset();sitting=-1;portrait=false
      if(room)reset()
      else if(previous&&mode!=='orbit'){
        teleport(previous)
        // Step out onto the forecourt, within reach of the same door.
        if(previous==='hall')player.set(101,.12,134.8)
        else player.set(13,.12,-88.7)
        pitch=.075
      }
      lightingKey='';renderer.shadowMap.needsUpdate=true
      canvas.focus({preventScroll:true})
    }
    if(sitting!==visit.seat){
      blur();contact.reset();portrait=false
      if(visit.seat<0){
        player.copy(stood);facing=savedLook.x;pitch=savedLook.y;heading=PI-facing
      }else{
        if(sitting<0){stood.copy(player);savedLook.set(facing,pitch)}
        const seat=interior.seat(visit.seat)!
        facing=room==='hall'?Math.atan2(-seat.x,seat.z+7.7):PI-seat.angle
        readingBefore=false
        pitch=room==='hall'?.07:room==='library'&&visit.book>=0?-.66:-.06
        proximity('')
      }
      sitting=visit.seat
    }
    el.dataset.room=room??'outside';el.dataset.seated=String(sitting)
    if(destination){const arrival=destination;destination='';if(mode!=='orbit')teleport(arrival)}
    if(mode==='third'||mode==='first'){
      avatar(s.student)
      walker?.handsOnly(mode==='first'&&sitting>=0&&visit.book>=0&&(room==='library'||visit.outdoorReading))
      walker?.seat(sitting<0?null:visit.clap?'clap':(room==='library'||visit.outdoorReading)&&visit.book>=0?'read':room?'lesson':'rest',!room&&sitting>=0&&sitting<12?-.032:0)
    }
    else pendingAction=undefined
    shadow.visible=mode==='third'&&!!walker
    const layerChange=s.layer!==prevLayer
    if(layerChange||previousValues!==s.places){
      previousValues=s.places
      fx.setLayer(s.layer,s.places)
    }
    if(layerChange){
      prevLayer=s.layer
      if(mode==='orbit'&&!s.active)home()
      dirty=true
    }
    if(prev!==s.active){
      prev=s.active;dirty=true
      if(prev){
        if(u.age.value>.28)pulse(new T.Vector3(prev.x,prev.alt,prev.z))
        if(mode==='orbit'){
          target.set(prev.x,prev.alt*.36,prev.z)
          desired=Math.max(91,prev.radius*2.99);tilt=prev.alt>3?.39:.73
          if(s.layer==='energy'&&prev.alt>3){
            desired=Math.max(desired,({hall:158,lab:155,dorm:117,admin:194,library:139,gate:100} as Record<string,number>)[prev.id]??0)
            tilt=.32
          }
          yaw=azimuth
        }
      }else if(mode==='orbit')home()
    }
    const {minutes,weather}=s.climate
    const climate=deposits.advance(s.paused?0:wallTime,s.climate)
    u.wetness.value=climate.wetness;u.puddles.value=climate.puddles
    u.snowCover.value=climate.snowCover;u.ice.value=climate.ice
    const keyStr=[s.layer,s.active?.id,s.paused,s.holo,s.labels,mode,minutes,weather].join('.')
    const k=reduced?1:1-Math.exp(-dt*7)
    const stable=Math.abs(angle-yaw)+Math.abs(tilt-elv)+Math.abs(desired-distance)+target.distanceTo(at)<.002
    const still=stable&&mode==='orbit'&&Math.abs(u.hologram.value-Number(s.holo))<.001
    if(still&&keyStr===lastKey&&!dirty&&u.age.value>=1.65&&(s.paused||(weather==='clear'&&s.layer==='overview'&&!s.holo&&u.home.value===1&&elapsed<.027))&&idle++>2){elapsed+=dt;return}
    elapsed=0;dirty=false;lastKey=keyStr
    if(!still)idle=0
    if(!s.paused)u.clockSec.value+=dt
    if(s.paused&&u.age.value<1.65)u.age.value=1.66
    u.hologram.value+=(Number(s.holo)-u.hologram.value)*k
    if(Math.abs(u.hologram.value-Number(s.holo))<.001)u.hologram.value=Number(s.holo)
    if(mode==='orbit'){
      at.lerp(target,stable?1:k)
      angle+=(yaw-angle)*(stable?1:k);elv+=(tilt-elv)*(stable?1:k);distance+=(desired-distance)*(stable?1:k)
      camera.position.set(sin(angle)*cos(elv),sin(elv),cos(angle)*cos(elv)).multiplyScalar(distance).add(at)
      camera.lookAt(at)
      camera.fov=32.44
      camera.setViewOffset(1296,864,-312,-177,1920,1080)
      const offset=camera.position.distanceTo(eye)/70+at.distanceTo(aim)/60
      u.home.value=1-T.MathUtils.smoothstep(offset,.001,.65)
    }else{
      const step=reduced?1:1-Math.exp(-dt*23)
      facing+=lookDelta.x*step
      pitch=clamp(pitch+lookDelta.y*step,-1.17,1.17)
      lookDelta.multiplyScalar(1-step)
      if(sitting>=0)seated(dt,visit)
      else walk(dt)
      u.home.value=0
    }
    budget(wallTime)
    optics.trackPan(mode!=='orbit'&&drag.size>0,t)
    // The previous 14 cm orbit near plane quantised two adjacent paving
    // levels to the same depth hundreds of metres away. Stay below the eye
    // clearance above the tallest structure, also during low-altitude pans.
    const clearance=camera.position.y-33
    if(room){
      camera.far=180
      camera.near=mode==='first'&&socket.visible?.225:.11
    }else{
      camera.far=1450
      if(mode==='orbit'||mode==='fly')camera.near=clamp(clearance*.72,.17,mode==='orbit'?32:14)
      else if(!socket.visible||mode==='third')camera.near=portrait?.115:.21
    }
    el.dataset.nearClip=camera.near.toFixed(3)
    camera.updateProjectionMatrix();camera.updateMatrixWorld()
    positionInteraction(s)
    groundContact()
    // Concentrate shadow texels around the walking path at eye level.
    if(!room){
    indoorSun(null,u.clockSec.value)
    interior.update(u.clockSec.value,visit,player)
    const near=mode==='first'||mode==='third'
    const cx=near?Math.round(player.x/25)*25:0,cz=near?Math.round(player.z/25)*25:0
    const nextLight=[minutes,weather,s.holo,s.layer,near,cx,cz].join('.')
    relight(s.climate,camera.position.y)
    // Advance once for both the reflected view and the main pass.
    const flag=campus.updateFlag()
    el.dataset.flagWind=flag.wind.toFixed(3)
    el.dataset.flagPhase=flag.phase.toFixed(3)
    el.dataset.flagTip=flag.tip.toFixed(3)
    if(lightingKey!==nextLight){
      const span=near?68:269
      sun.shadow.camera.left=sun.shadow.camera.bottom=-span
      sun.shadow.camera.right=sun.shadow.camera.top=span
      sun.shadow.camera.updateProjectionMatrix()
      // Align the light's projection in *light space*. Crossing a 25 m
      // lighting cell must not move every shadow edge by a fractional texel.
      const unit=2*span/sun.shadow.mapSize.x
      const normal=u.sunDir.value
      const right=new T.Vector3(normal.z,0,-normal.x).normalize()
      const up=new T.Vector3().crossVectors(normal,right)
      const centre=sun.target.position.set(cx,0,cz)
      for(const axis of [right,up]){
        const d=centre.dot(axis)
        centre.addScaledVector(axis,Math.round(d/unit)*unit-d)
      }
      sun.target.updateMatrixWorld()
      renderer.shadowMap.needsUpdate=true
      water.invalidate()
      lightingKey=nextLight
    }
    if(s.layer!=='overview'&&mode==='orbit'){
      const density=world.fog as T.FogExp2
      density.density*=Math.min(1,255/camera.position.y)
    }
    contact.update(s.paused?0:dt)
    u.rain.value=Number(weather==='rain')
    u.flakes.value=Number(weather==='snow')
    for(const key of ['wetness','ice','puddles','snowCover','temperature'] as const)el.dataset[key]=climate[key].toFixed(3)
    const flags=[climate.temperature.toFixed(0)+'°C']
    if(climate.snowCover>.015)flags.push((climate.temperature>0?'融雪':'积雪')+' '+Math.round(climate.snowCover*100)+'%')
    if(climate.ice>.01)flags.push((climate.temperature>0?'消融':'结冰')+' '+Math.round(climate.ice*100)+'%')
    if(climate.puddles>.01)flags.push('积水 '+Math.round(climate.puddles*100)+'%')
    else if(climate.wetness>.03)flags.push('地面湿润')
    const info=flags.join('  ·  ')
    if(surfaceReadout.textContent!==info)surfaceReadout.textContent=info
    sun.position.add(sun.target.position)
    meadow(camera)
    precipitationMode(weather)
    dataLayers.update(s.layer,s.active,mode)
    world.background=s.holo?new T.Color('#04172b'):null
    sky.visible=!s.holo;sky.position.copy(camera.position)
    // Keep the number of scene lights fixed. A visibility toggle here would
    // recompile every lit material on the first switch to a walking camera.
    fill.intensity=mode!=='third'?0:portrait?.52+.5*u.daylight.value:.14+.18*(1.-u.daylight.value)
    if(mode==='third'){
      fill.position.copy(camera.position).add(new T.Vector3(1.15,.68,0))
      fill.target.position.copy(player).y+=1.45
    }
    shadow.material.opacity=.27+.56*u.daylight.value*(1.-u.clouds.value*.7)
    positionLabels(s)
    // The layered avatar depth pass must never consume the sun update.
    const refreshSun=renderer.shadowMap.needsUpdate
    renderer.shadowMap.needsUpdate=false
    const projection=mode==='third'?walker:undefined
    projection?.project(true)
    try{
      actorShadow.update(shadow.visible,player,!moving&&el.dataset.motion==='idle'&&current===published)
      // A mirror render must not consume a pending full-resolution sun pass.
      water.refresh(camera)
    }finally{
      projection?.project(false)
      renderer.shadowMap.needsUpdate=refreshSun
    }
    el.dataset.projectionTris=String(projection?.projectionTris??0)
    // Ease focus between the foreground waterline, a car-length subject
    // distance and the distant avenue. The camera itself stays on the rig.
    const bank=player.x< -54&&player.x> -69&&player.z> -21&&player.z<153
    const reading=readingBefore&&sitting>=0
    const artDistance=Math.hypot(artCentre[0]-camera.position.x,artCentre[1]-camera.position.z)
    const art=artDistance<16&&((artCentre[0]-camera.position.x)*sin(facing)-(artCentre[1]-camera.position.z)*cos(facing))>artDistance*.78
    const metres=mode==='third'?Math.max(.55,Math.hypot(camera.position.x-player.x,camera.position.z-player.z)):
      mode==='orbit'?distance:reading?.52:art?Math.max(1,artDistance):bank&&pitch<-.12?3.35:pitch<-.09?5.5:15
    const iris=mode==='third'?(portrait?7.8:4.5):mode==='first'?(reading?2.75:bank?5.1:3.7):mode==='fly'?2.2:0
    optics.render(world,camera,focusPull(mode,metres,dt),iris,
        !s.holo&&u.hologram.value<.002&&s.layer==='overview')
    }else{
      el.dataset.skate='false'
      renderer.toneMappingExposure=1
      shadow.material.opacity=.52
      const roomScene=interior.update(u.clockSec.value,visit,player)!
      indoorSun(roomScene,u.clockSec.value)
      windows.update(roomScene,camera,room==='library',u.clockSec.value)
      const reading=sitting>=0&&readingBefore
      const subject=mode==='third'?Math.max(.52,Math.hypot(camera.position.x-player.x,camera.position.z-player.z)):reading?.52:room==='library'?(pitch<-.23?1.6:2.65):6
      const focus=room==='hall'&&sitting>=0?8:subject
      optics.render(roomScene,camera,focusPull(room+mode,focus,dt),reading?2.75:5.1)
    }
    if(mode==='third'&&walker){
      point.copy(player);point.y+=sitting>=0?.97:1.04+walker.lift();point.project(camera)
      el.parentElement!.style.setProperty('--actor-x',Math.round((1+point.x)*960)+'px')
      el.parentElement!.style.setProperty('--actor-y',Math.round((1-point.y)*540)+'px')
    }
    publishAvatar(s)
    if(u.age.value<1.65)u.age.value+=dt
    el.dataset.ready='true';el.dataset.mode=mode;el.dataset.camera=camera.position.toArray().map(v=>v.toFixed(3)).join(',')
    el.dataset.holo=u.hologram.value.toFixed(2);el.dataset.layer=s.layer
    el.dataset.weather=weather
    el.dataset.minutes=String(minutes)
    el.dataset.metrics=[++frameCount,renderer.info.render.calls,renderer.info.render.triangles].join(',')
    el.dataset.age=u.age.value.toFixed(3)
    el.dataset.settled=String(still)
  }
  frame=requestAnimationFrame(animate)
  function release(o:T.Object3D){
    o.traverse(m=>{if(m instanceof T.Mesh){
      m.geometry.dispose();if(m instanceof T.InstancedMesh)m.dispose()
      for(const mat of [m.material].flat()){
        for(const tex of Object.values(mat))if(tex instanceof T.Texture)tex.dispose()
        mat.dispose()
      }
    }})
  }
  return {zoom,reset,select,teleport,perform,retry(id:Student){failed.delete(id);decode(id)},portrait(){
      if(mode!=='third'||sitting>=0)return
      slide.reset()
      boom=0;lookDelta.set(0,0);portrait=!portrait;facing=portrait?heading:heading-PI;pitch=portrait?0:.105;dirty=true
    },turn(){yaw+=PI/6;dirty=true},stop(){blur()},
    press(key:string,held:boolean){if(held)keys.add(key);else keys.delete(key);dirty=true},
    destroy(){
      closed=true;cancelAnimationFrame(frame);bindings.abort()
      interior.dispose()
      socket.clear()
      for(const v of visitors.values()){v.dispose();release(v.body)}
      visitors.clear()
      contact.dispose();fractures.dispose();dataLayers.dispose();release(world);water.dispose();windows.dispose();optics.dispose();actorShadow.dispose();u.lightAtlas.value?.dispose();world.environment?.dispose();sun.shadow.dispose();renderer.dispose();canvas.remove()
    }}
}

