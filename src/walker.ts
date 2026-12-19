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
  // Index the original skinned sleeves and fingers once. The first-person
  // camera can then see the grip without drawing the inside of the head.
  const full=skins.map(s=>s.geometry)
  const hands:T.BufferGeometry[]=[]
  function handsOnly(enabled:boolean){
    for(const [i,skin] of skins.entries()){
      if(!enabled){skin.geometry=full[i];continue}
      if(!hands[i]){
        const source=full[i],index=source.index!
        const {skinIndex,skinWeight}=source.attributes
        const arm=skin.skeleton.bones.map(b=>/(Left|Right)(ForeArm|Hand)/.test(b.name))
        const keep=new Uint8Array(skinIndex.count)
        for(let j=0;j<keep.length;j++){
          let weight=0
          for(let a=0;a<4;a++)if(arm[skinIndex.getComponent(j,a)])weight+=skinWeight.getComponent(j,a)
          keep[j]=Number(weight>.32)
        }
        const indices:number[]=[]
        for(let j=0;j<index.count;j+=3){
          const a=index.getX(j),b=index.getX(j+1),c=index.getX(j+2)
          if(keep[a]&&keep[b]&&keep[c])indices.push(a,b,c)
        }
        const g=new T.BufferGeometry()
        for(const [key,value] of Object.entries(source.attributes))g.setAttribute(key,value)
        hands[i]=g.setIndex(indices)
      }
      skin.geometry=hands[i]
    }
  }
  function dispose(){
    handsOnly(false)
    hands.forEach(g=>g.dispose())
    for(const skin of skins)skin.skeleton.dispose()
  }
  return {body,...motion,handsOnly,dispose,tris,bones}
}
