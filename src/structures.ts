import * as T from 'three'
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {facadeMaps} from './facades'
import type {Effects} from './materials'
import file from '../model/blender/campus.glb?url'
import sky from '../model/environment/evening-field.hdr?url'

type Cladding=ReturnType<typeof import('./surfaces').surfaceMaps>['wall']
export async function architecture(fx:Effects,wall:Cladding,brick:Cladding){
  const [{scene},environment]=await Promise.all([
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(file),new HDRLoader().loadAsync(sky)
  ])
  environment.mapping=T.EquirectangularReflectionMapping
  const maps:Record<string,T.Texture>=facadeMaps()
  for(const map of [...Object.values(maps),...Object.values(wall),...Object.values(brick)])map.flipY=false
  const targets:T.Mesh[]=[]
  scene.traverse(o=>{
    if(!(o instanceof T.Mesh))return
    const m=o.material as T.MeshStandardMaterial
    const key=m.name.split('_')[0]
    if(maps[key])m.map=maps[key]
    if(key==='stone'||key.startsWith('masonry')){
      const red=key.startsWith('masonryBrick')||m.name==='stone_ad6951'
      Object.assign(m,red?brick:wall)
      if(red)m.color.set(0xf6dfd1)
      m.normalScale.setScalar(red?.73:.48)
      m.roughness=.94
    }
    if(key.startsWith('glass')){
      m.metalness=.22;m.roughness=.19
      m.envMapIntensity=1.12
    }
    m.vertexColors=true
    if(!o.geometry.getAttribute('uv')&&m.map)throw Error('模型缺少 UV '+key)
    fx.prepare(m,5,m.name==='stone_ad6951'?'masonryBrick':key)
    o.castShadow=true;o.receiveShadow=true
    o.geometry.computeBoundingBox()
    targets.push(o)
  })
  return {scene,environment,targets}
}
