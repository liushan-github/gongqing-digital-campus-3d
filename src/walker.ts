import * as T from 'three'
import {studentAnimation} from './studentAnimation'
export {speeds,actionSeconds,type StudentAction} from './studentAnimation'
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
  const motion=studentAnimation(skins[0],animations,scale)
  scene.scale.multiplyScalar(scale)
  scene.position.y-=bounds.min.y*scale
  body.add(scene)
  function dispose(){
    for(const skin of skins)skin.skeleton.dispose()
  }
  return {body,...motion,dispose,tris,bones}
}
