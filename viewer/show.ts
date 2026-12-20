import * as T from 'three'
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js'
import {loadWalker,actionSeconds} from '../src/walker'
import {glow} from '../src/surfaces'

const $=(sel:string)=>document.querySelector<HTMLElement>(sel)!
async function start(){
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'})
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=.93
  document.body.append(renderer.domElement)
  renderer.setPixelRatio(Math.min(2,devicePixelRatio))
  const world=new T.Scene(),camera=new T.PerspectiveCamera(26,innerWidth/innerHeight,.02,100)
  const controls=new OrbitControls(camera,renderer.domElement)
  controls.minDistance=.33;controls.maxDistance=12;controls.maxPolarAngle=1.83;controls.enableDamping=true
  world.add(new T.HemisphereLight(0xe7efff,0xd9c6b2,1.18))
  for(const [x,y,z,power,color] of [[-3.4,3,5,2.08,0xfff1e2],[4,1.4,3,.86,0xdbeaff],[1.1,2.4,-4,2.28,0xd6f0ff]]){
    const light=new T.DirectionalLight(color,power);light.position.set(x,y,z);world.add(light)
  }
  const actors=[await loadWalker(renderer,'male'),await loadWalker(renderer,'female')]
  const shadows=actors.map(a=>{
    const m=new T.Mesh(new T.PlaneGeometry(1.5,.9),new T.MeshBasicMaterial({map:glow(),color:0x05121a,transparent:true,opacity:.98,depthWrite:false}))
    m.rotation.x=-Math.PI/2
    world.add(a.body,m)
    return m
  })
  let role=0,motion=0,paused=false,close=false,back=false,wire=false
  const gestures=['jump','wave'] as const
  const pressed=(b:HTMLElement,on:boolean)=>b.setAttribute('aria-pressed',String(on))
  function layout(){
    let total=0
    actors.forEach(({body,tris},i)=>{
      const visible=role===0||role===i+1
      body.visible=visible;shadows[i].visible=visible&&!close
      body.position.x=shadows[i].position.x=role?0:(i-.5)*(close?.73:.97)
      body.rotation.y=(back?Math.PI:0)+(role?0:(i?-.15:.15))
      if(visible)total+=tris
    })
    $('#spec').textContent=total.toLocaleString('en-US')+' 三角面　·　4K 底色、法线与粗糙度贴图'
    const w=innerWidth,h=innerHeight
    renderer.setSize(w,h)
    camera.aspect=w/h;camera.updateProjectionMatrix()
    const y=close?(role===1?1.54:1.44):motion>=3?1.09:.87
    const span=close?(role?.57:.83):motion>=3?2.67:2.15
    const height=Math.max(span*(w<=870?1.37:1),(role?.79:close?1.4:2)/camera.aspect)
    controls.target.set(0,y,0)
    camera.position.set(0,y+(close?.03:.17),height/2/Math.tan(13*Math.PI/180))
    controls.update()
    pressed($('#view button'),close);pressed($('#view button:nth-child(2)'),back)
  }
  function bind(id:string,apply:(i:number,b:HTMLElement)=>void){
    const buttons=Array.from(document.querySelectorAll<HTMLElement>('#'+id+' button'))
    buttons.forEach((b,i)=>b.onclick=()=>{
      if(id!=='view'&&b.id!=='pause')buttons.forEach((e,j)=>{if(e.id!=='pause')pressed(e,i===j)})
      apply(i,b)
    })
  }
  bind('role',i=>{role=i;layout()})
  bind('motion',(i,b)=>{
    if(b.id==='pause')paused=!paused
    else {
      motion=i;paused=false
      for(const actor of actors)actor.sync()
      if(i>=3){
        close=false
        for(const actor of actors)actor.action(gestures[i-3])
      }
      layout()
    }
    $('#pause').textContent=paused?'继续':'暂停';pressed($('#pause'),paused)
  })
  bind('view',(i,b)=>{
    if(i===0)close=!close
    if(i===1)back=!back
    if(i===2||i===3){
      wire=i===2&&!wire
      actors.forEach(a=>a.body.traverse(o=>{if(o instanceof T.Mesh)for(const m of [o.material].flat())m.wireframe=wire}))
      pressed($('#view button:nth-child(3)'),wire)
      if(i===2)return
    }
    if(i===3){close=false;back=false}
    layout()
  })
  layout();window.addEventListener('resize',layout)
  $('#status').hidden=true;document.body.dataset.ready='true'
  let last=0
  renderer.setAnimationLoop(t=>{
    const dt=Math.min((t-last)/1000,.08);last=t
    for(const [i,a] of actors.entries()){
      const g=gestures[motion-3]
      if(g&&actionSeconds[g]&&!a.phase().action)a.action(g)
      a.step(motion===1||motion===2,motion===2,paused?0:dt)
      shadows[i].material.opacity=.95-.89*a.lift()
    }
    controls.update();renderer.render(world,camera)
    document.body.dataset.state=[role,motion,paused,close,back,wire].join()
  })
}
start().catch(e=>{$('#status').innerText='模型载入失败，请确认浏览器已开启 WebGL 2';console.error(e)})

