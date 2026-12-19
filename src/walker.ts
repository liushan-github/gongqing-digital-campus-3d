import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import {KTX2Loader} from 'three/examples/jsm/loaders/KTX2Loader.js'
import wasm from 'three/examples/jsm/libs/basis/basis_transcoder.wasm?url'
import js from 'three/examples/jsm/libs/basis/basis_transcoder.js?raw'
import male from '../model/tripo/male/student.glb?url'
import female from '../model/tripo/female/student.glb?url'
export async function loadGLB(renderer:T.WebGLRenderer,url:string){
  // The embedded GLBs contain ordinary textures except for the three tree species.
  if(url===male||url===female)return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url)
  const manager=new T.LoadingManager()
  const wrapper=URL.createObjectURL(new Blob([js],{type:'text/javascript'}))
  manager.setURLModifier(u=>u.endsWith('basis_transcoder.js')?wrapper:u.endsWith('basis_transcoder.wasm')?wasm:u)
  const codec=new KTX2Loader(manager).setWorkerLimit(1).detectSupport(renderer)
  try{
    return await new GLTFLoader(manager).setKTX2Loader(codec).setMeshoptDecoder(MeshoptDecoder).loadAsync(url)
  }finally{codec.dispose();URL.revokeObjectURL(wrapper)}
}
export type Student='male'|'female'
export const speeds={walk:1.55,run:4.65}
export async function loadWalker(renderer:T.WebGLRenderer,student:Student){
  const {scene,animations}=await loadGLB(renderer,student==='male'?male:female)
  const body=new T.Group(),height=student==='male'?1.78:1.66
  const skins:T.SkinnedMesh[]=[]
  let tris=0,bones=0
  scene.traverse(child=>{
    if(child instanceof T.SkinnedMesh){
      skins.push(child)
      bones+=child.skeleton.bones.length
      tris+=(child.geometry.index?.count||child.geometry.attributes.position.count)/3
      child.frustumCulled=false
      for(const mat of [child.material].flat()){
        if(mat.map)mat.map.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),8)
      }
    }
  })
  scene.updateMatrixWorld(true)
  if(!skins.length)throw Error('人物缺少蒙皮')
  const bounds=new T.Box3().setFromObject(scene,true)
  const scale=height/(bounds.max.y-bounds.min.y)
  scene.scale.multiplyScalar(scale)
  scene.position.y-=bounds.min.y*scale
  body.add(scene)
  const mixer=new T.AnimationMixer(scene)
  const hips=scene.getObjectByName('mixamorigHips')
  if(!hips)throw Error('缺少髋关节')
  const rate=new Map<T.AnimationAction,number>()
  const actionFor=(name:string)=>{
    const clip=animations.find(c=>c.name.toLowerCase().includes(name))
    if(!clip)throw Error('人物缺少动作 '+name)
    const action=mixer.clipAction(clip)
    // The camera and collisions follow the player's world position. Keep local
    // sway and lift, and remove only the displacement across a gait cycle.
    if(name==='walk'||name==='run'){
      const track=clip.tracks.find(t=>t.name===hips.name+'.position')
      if(!track)throw Error('缺少位移轨道 '+name)
      const {values:v,times}=track
      const x=v[0],z=v[2],dx=v[v.length-3]-x,dz=v[v.length-1]-z
      for(let i=0;i<times.length;i++){
        const u=times[i]/clip.duration
        v[3*i]+=hips.position.x-x-u*dx
        v[3*i+2]+=hips.position.z-z-u*dz
      }
      rate.set(action,speeds[name]*clip.duration/(Math.hypot(dx,dz)*scale))
    }
    return action
  }
  const clips={idle:actionFor('idle'),walk:actionFor('walk'),run:actionFor('run')}
  let current=clips.idle.play()
  function step(moving:boolean,sprint:boolean,dt:number){
    const motion=moving?(sprint?'run':'walk'):'idle'
    const action=clips[motion]
    if(action!==current){
      const phase=current.time/current.getClip().duration
      current.fadeOut(.18)
      action.reset()
      if(current!==clips.idle&&action!==clips.idle)action.time=phase*action.getClip().duration
      current=action.fadeIn(.18).play()
    }
    current.timeScale=rate.get(current)??1
    mixer.update(dt)
    return motion
  }
  const phase=()=>({name:current.getClip().name as keyof typeof clips,position:current.time/current.getClip().duration})
  function sync(previous?:ReturnType<typeof phase>){
    mixer.stopAllAction()
    current=clips[previous?.name??'idle'].reset().setEffectiveWeight(1).play()
    current.time=current.getClip().duration*(previous?.position??0)
    mixer.update(0)
  }
  function dispose(){
    mixer.stopAllAction();mixer.uncacheRoot(scene)
    for(const skin of skins)skin.skeleton.dispose()
  }
  return {body,step,sync,phase,dispose,tris,bones}
}
