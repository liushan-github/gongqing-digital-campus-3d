import * as T from 'three'
import {sites,homeMarkers,type Site,type Layer,type Mode} from './data'
import {eye,aim,makeFX,survey,unproject} from './materials'
import {buildCampus} from './campus'
import {avenue,skyDome,horizon} from './nature'
import {glow} from './surfaces'
import {loadWalker,speeds,type Student} from './walker'

export type View={student:Student,layer:Layer,active?:Site,focus:(site?:Site)=>void,mode:Mode,holo:boolean,paused:boolean,labels:boolean}
const {sin,cos,atan2,PI}=Math
const clamp=T.MathUtils.clamp
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const homeDelta=eye.clone().sub(aim)
const azimuth=atan2(homeDelta.x,homeDelta.z)
const elevation=Math.asin(homeDelta.y/homeDelta.length())
const heights:Record<string,number>={admin:21,hall:20,courts:.1,field:.1}
const anchors=sites.map(s=>homeMarkers[s.id]?unproject(...homeMarkers[s.id],heights[s.id]):new T.Vector3(s.x,s.alt,s.z))
const entrances:Record<string,[number,number]>={
  admin:[0,35],hall:[99,148],lab:[104,32],field:[-101,-61],dorm:[-51,-152],
  library:[13,-77],gate:[0,220],courts:[-34,165]
}
export function createWorld(el:HTMLDivElement,state:()=>View,url:string,onFailure:()=>void){
  const canvasW=1920,canvasH=1080,world=new T.Scene(),camera=survey()
  const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
  renderer.setSize(canvasW,canvasH,false);renderer.setClearColor(0x112943)
  renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  const canvas=renderer.domElement
  canvas.tabIndex=0;canvas.setAttribute('aria-label','校园三维视图，拖动旋转，滚轮缩放，点击查看场所')
  el.append(canvas)
  world.fog=new T.FogExp2(0x7693ae,.00255)
  const sun=new T.DirectionalLight(0xffe1bc,1.7)
  sun.position.set(-115,156,115)
  sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
  Object.assign(sun.shadow.camera,{left:-215,right:215,bottom:-240,top:240,near:1,far:610})
  sun.shadow.bias=-.00024;sun.shadow.normalBias=.115
  world.add(sun,new T.HemisphereLight(0xe0edff,0x9197a4,1.74))
  const shadow=new T.Mesh(new T.PlaneGeometry(1.8,1.1),new T.MeshBasicMaterial({color:0x010907,map:glow(),transparent:true,opacity:.88,depthWrite:false}))
  shadow.rotation.x=-PI/2;shadow.visible=false;world.add(shadow)
  const fill=new T.DirectionalLight(0xffead6,1.45)
  fill.position.set(0,3,6)
  world.add(fill,fill.target)
  const sky=skyDome()
  world.add(sky)
  let loaded=false,closed=false,walker:Awaited<ReturnType<typeof loadWalker>>|undefined
  const img=new T.TextureLoader().load(url,()=>{loaded=true},undefined,onFailure)
  const fx=makeFX(img),u=fx.u,campus=buildCampus(world,fx)
  world.add(horizon(fx))
  img.minFilter=T.LinearFilter
  avenue(renderer,fx,campus.avenueTrees).then(group=>{
    if(closed){release(group);return}
    world.add(group);renderer.shadowMap.needsUpdate=true;el.dataset.trees='ready';dirty=true
  }).catch(e=>{el.dataset.trees='failed';console.error(e)})
  const pins=sites.map(s=>el.parentElement!.querySelector<HTMLButtonElement>('[data-place="'+s.id+'"]')!)
  const dot=el.parentElement!.querySelector<HTMLElement>('.map-person')!
  const bindings=new AbortController()
  const keys=new Set<string>(),motion=new T.Vector3(),player=new T.Vector3(-2.4,.09,95)
  let mode:Mode='orbit',prev:Site|undefined,prevLayer:Layer='overview'
  let facing=0,pitch=0,follow=4.6,heading=PI,portrait=false
  const at=aim.clone(),target=aim.clone(),goal=homeDelta.length()
  let yaw=azimuth,angle=yaw,tilt=elevation,elv=tilt,distance=goal,desired=goal
  let frame=0,last=0,dirty=true,idle=0,moving=false
  const pointer=new T.Vector2(),ray=new T.Raycaster()
  const drag=new Map<number,T.Vector2>()
  let moved=false,previousPinch=0,downButton=0
  const visitors=new Map<Student,ReturnType<typeof loadWalker>>()
  let requested:Student|undefined
  function avatar(student:Student){
    if(requested===student)return
    requested=student
    el.dataset.walker='loading'
    if(!visitors.has(student)){
      visitors.set(student,loadWalker(renderer,student).then(w=>{
        if(closed){w.dispose();release(w.body)}
        else {w.body.visible=false;world.add(w.body)}
        return w
      }))
    }
    visitors.get(student)!.then(w=>{
      if(closed||requested!==student)return
      if(walker)walker.body.visible=false
      walker=w;el.dataset.student=student;el.dataset.walker='ready';dirty=true
      el.dataset.tris=String(w.tris);el.dataset.bones=String(w.bones)
    }).catch(e=>{
      visitors.delete(student)
      if(requested!==student||closed)return
      console.error('人物加载失败',e);el.dataset.walker='error'
    })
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
    target.copy(aim);desired=goal;yaw=azimuth;tilt=elevation
    angle=azimuth+Math.atan2(sin(angle-azimuth),cos(angle-azimuth))
    dirty=true
  }
  function reset(){
    state().focus(undefined);prev=undefined;home()
    player.set(-2.4,.09,95);heading=PI;pitch=.105;facing=.025;follow=4.6;portrait=false
    if(mode==='fly'){player.set(28,80,193);pitch=-.43;facing=-.13}
  }
  function teleport(id:string){
    const [x,z]=entrances[id]
    player.set(x,mode==='fly'?24:.12,z)
    heading=PI;pitch=mode==='fly'?-.55:0;facing=0;dirty=true;portrait=false
  }
  function zoom(scale:number){
    if(mode==='orbit')desired=clamp(desired/scale,44,504)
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
      facing+=dx*.0046;pitch=clamp(pitch-dy*.0038,-1.17,1.17)
    }
  }
  function end(e:PointerEvent){
    if(!drag.delete(e.pointerId)||moved||downButton!==0||e.type!=='pointerup')return
    const rect=canvas.getBoundingClientRect()
    pointer.set(2*(e.clientX-rect.left)/rect.width-1,1-2*(e.clientY-rect.top)/rect.height)
    ray.setFromCamera(pointer,camera)
    const hit=ray.intersectObjects(campus.targets,false)[0]
    if(hit){
      pulse(hit.point)
      state().focus(campus.placeAt(hit.point))
    }else state().focus(undefined)
  }
  function wheel(e:WheelEvent){e.preventDefault();zoom(Math.exp(-clamp(e.deltaY,-200,200)*.0018))}
  function key(e:KeyboardEvent){
    if(mode==='orbit'||e.altKey||e.ctrlKey||e.metaKey)return
    if(!/^(Key[WASDEQ]|Arrow(Up|Down|Left|Right)|Shift(Left|Right))$/.test(e.code))return
    e.preventDefault()
    if(e.type==='keydown')keys.add(e.code);else keys.delete(e.code)
    dirty=true
  }
  function blur(){keys.clear();drag.clear();dirty=true}
  function walk(dt:number){
    const held=(...codes:string[])=>Number(codes.some(c=>keys.has(c)))
    const forward=held('KeyW','ArrowUp')-held('KeyS','ArrowDown'),right=held('KeyD')-held('KeyA')
    facing+=(held('ArrowRight')-held('ArrowLeft'))*dt*1.85
    const flying=mode==='fly',sprint=!!held('ShiftLeft','ShiftRight')
    const rise=flying?held('KeyE')-held('KeyQ'):0
    const dist=dt*(flying?(sprint?39:16):(sprint?speeds.run:speeds.walk))
    motion.set(sin(facing)*forward+cos(facing)*right,rise,-cos(facing)*forward+sin(facing)*right).normalize().multiplyScalar(dist)
    const old=player.clone()
    const steps=Math.max(1,Math.ceil(dist/.28))
    for(let i=0;i<steps;i++){
      const nextX=player.x+motion.x/steps,nextZ=player.z+motion.z/steps
      if(campus.clear(nextX,player.z,player.y))player.x=nextX
      if(campus.clear(player.x,nextZ,player.y))player.z=nextZ
      if(flying){
        const height=clamp(player.y+motion.y/steps,2,185)
        if(campus.clear(player.x,player.z,height))player.y=height
      }
    }
    if(!flying)player.y=campus.ground(player.x,player.z)+.005
    moving=Math.hypot(old.x-player.x,old.z-player.z)>.0001
    if(moving){portrait=false;heading=atan2(motion.x,motion.z)}
    if(mode!=='third')portrait=false
    el.dataset.portrait=String(portrait)
    const targetDir=new T.Vector3(sin(facing)*cos(pitch),sin(pitch),-cos(facing)*cos(pitch))
    camera.position.copy(player)
    if(!flying)camera.position.y+=mode==='third'?1.42:(state().student==='male'?1.64:1.54)
    if(mode==='third'){
      if(portrait){
        camera.position.y=player.y+(state().student==='male'?1.53:1.42)
        targetDir.set(sin(facing),-.045,-cos(facing))
      }
      const back=targetDir.clone().multiplyScalar(portrait?-1.32:-follow)
      back.y=portrait?.025:Math.max(-.92,back.y+1.15)
      for(let i=1;i<=20;i++){
        const next=camera.position.clone().addScaledVector(back,1/20)
        if(!campus.clear(next.x,next.z,next.y))break
        camera.position.copy(next)
      }
      camera.lookAt(player.clone().add(new T.Vector3(0,portrait?(state().student==='male'?1.38:1.27):1.31,0)).addScaledVector(targetDir,portrait?0:1.24))
      if(walker){
        shadow.position.set(player.x,player.y+.004,player.z)
        walker.body.position.copy(player);walker.body.rotation.y=heading
        el.dataset.motion=walker.step(moving,sprint,state().paused&&!moving?0:dt)
      }
    }else camera.lookAt(camera.position.clone().add(targetDir))
    dot.style.transform='translate('+Math.round(82+player.x*.32)+'px,'+Math.round(85+player.z*.32)+'px) rotate('+facing+'rad)'
    el.dataset.player=player.toArray().map(n=>n.toFixed(3)).join(',')
  }
  const point=new T.Vector3()
  function positionLabels(s:View){
    const rects:number[][]=[]
    const order=sites.map((_,i)=>i).sort((a,b)=>Number(s.active===sites[b])-Number(s.active===sites[a]))
    for(const i of order){
      const site=sites[i],pin=pins[i]
      if(!pin)continue
      const defaultMark=homeMarkers[site.id]
      const primary=s.layer==='overview'&&mode==='orbit'&&!s.active
      if(!s.labels||primary&&!defaultMark&&u.blendRef.value>.5||mode!=='orbit'&&site!==s.active){pin.style.visibility='hidden';continue}
      point.copy(s.layer==='overview'&&defaultMark?anchors[i]:point.set(site.x,site.alt,site.z)).project(camera)
      const x=960*(1+point.x),y=540*(1-point.y)
      const w=pin.offsetWidth,h=pin.offsetHeight,l=Math.round(x-w/2),t=Math.round(y-h-26)
      const hidden=point.z< -1||point.z>1||l<438||l+w>1482||t<210||y>(s.active?790:940)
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
  let lastKey='',elapsed=0,frameCount=0
  function animate(t:number){
    frame=requestAnimationFrame(animate)
    if(document.hidden||t-last<15||!loaded)return
    const dt=Math.min(.1,(t-last)/1000);last=t
    const s=state()
    if(s.mode!==mode){
      const previous=mode;mode=s.mode;blur();prev=undefined
      if(mode==='orbit')home()
      if(mode!=='third')requested=undefined
      if(previous==='orbit'||mode==='fly'||previous==='fly')reset()
      if(mode!=='orbit'){camera.clearViewOffset();camera.aspect=16/9;camera.fov=mode==='fly'?57:64}
    }
    if(mode==='third')avatar(s.student)
    if(walker)walker.body.visible=mode==='third'
    shadow.visible=mode==='third'&&!!walker
    const layerChange=s.layer!==prevLayer
    if(layerChange){prevLayer=s.layer;fx.setLayer(s.layer);dirty=true}
    if(prev!==s.active){
      prev=s.active;dirty=true
      if(prev){
        if(u.age.value>.28)pulse(new T.Vector3(prev.x,prev.alt,prev.z))
        if(mode==='orbit'){
          target.set(prev.x,prev.alt*.36,prev.z)
          desired=Math.max(91,prev.radius*2.99);tilt=prev.alt>3?.39:.73
          yaw=azimuth
        }
      }else if(mode==='orbit')home()
    }
    const keyStr=[s.layer,s.active?.id,s.paused,s.holo,s.labels,mode].join('.')
    const k=reduced?1:1-Math.exp(-dt*7)
    const stable=Math.abs(angle-yaw)+Math.abs(tilt-elv)+Math.abs(desired-distance)+target.distanceTo(at)<.002
    const still=stable&&mode==='orbit'&&Math.abs(u.hologram.value-Number(s.holo))<.001
    if(still&&keyStr===lastKey&&!dirty&&u.age.value>=1.65&&(s.paused||(!s.holo&&u.blendRef.value===1&&elapsed<.048))&&idle++>2){elapsed+=dt;return}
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
      u.blendRef.value=1-T.MathUtils.smoothstep(offset,.001,.65)
    }else{walk(dt);u.blendRef.value=0}
    camera.updateProjectionMatrix();camera.updateMatrixWorld()
    world.background=s.holo?new T.Color('#04172b'):null
    sky.visible=!s.holo;sky.position.copy(camera.position)
    fill.visible=portrait&&mode==='third'
    if(fill.visible){
      fill.position.copy(camera.position).add(new T.Vector3(1.15,.68,0))
      fill.target.position.copy(player).y+=1.45
    }
    positionLabels(s)
    renderer.render(world,camera)
    if(u.age.value<1.65)u.age.value+=dt
    el.dataset.ready='true';el.dataset.mode=mode;el.dataset.camera=camera.position.toArray().map(v=>v.toFixed(3)).join(',')
    el.dataset.holo=u.hologram.value.toFixed(2);el.dataset.layer=s.layer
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
  return {zoom,reset,select,teleport,portrait(){
      if(mode!=='third')return
      portrait=!portrait;facing=portrait?heading:heading-PI;pitch=portrait?0:.105;dirty=true
    },turn(){yaw+=PI/6;dirty=true},stop(){blur()},
    press(key:string,held:boolean){if(held)keys.add(key);else keys.delete(key);dirty=true},
    destroy(){
      closed=true;cancelAnimationFrame(frame);bindings.abort()
      for(const w of visitors.values())w.then(v=>{if(v.body.parent)v.dispose()}).catch(()=>{})
      release(world);img.dispose();sun.shadow.dispose();renderer.dispose();canvas.remove()
    }}
}

