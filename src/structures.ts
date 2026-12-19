import * as T from 'three'
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {facadeMaps} from './facades'
import type {Effects} from './materials'
import file from '../model/blender/campus.glb?url'
import sky from '../model/environment/evening-field.hdr?url'

export async function architecture(fx:Effects,wall:T.Texture){
  const [{scene},environment]=await Promise.all([
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(file),new HDRLoader().loadAsync(sky)
  ])
  environment.mapping=T.EquirectangularReflectionMapping
  const maps:Record<string,T.Texture>={...facadeMaps(),stone:wall}
  for(const map of Object.values(maps))map.flipY=false
  const targets:T.Mesh[]=[]
  scene.traverse(o=>{
    if(!(o instanceof T.Mesh))return
    const m=o.material as T.MeshStandardMaterial
    const key=m.name.split('_')[0]
    if(maps[key])m.map=maps[key]
    if(key.startsWith('glass')){
      m.metalness=.22;m.roughness=.19
      m.envMapIntensity=1.12
    }
    m.vertexColors=true
    if(!o.geometry.getAttribute('uv')&&m.map)throw Error('模型缺少 UV '+key)
    fx.prepare(m,5,key)
    o.castShadow=true;o.receiveShadow=true
    o.geometry.computeBoundingBox()
    targets.push(o)
  })
  return {scene,environment,targets}
}
