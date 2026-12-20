import * as T from 'three'
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {facadeMaps} from './facades'
import {shoreline} from './shoreline'
import type {Effects} from './materials'
import file from '../model/blender/campus.glb?url'
import sky from '../model/environment/evening-field.hdr?url'

type Cladding=ReturnType<typeof import('./surfaces').surfaceMaps>['wall']
// One stable random number per connected pane. The exported quads may
// arrive in any index order after Meshopt. A strip must never change from
// one triangle to the next or follow the camera as it moves.
function paneStyles(g:T.BufferGeometry,door:boolean){
  const n=g.getAttribute('position').count
  const parents=Int32Array.from({length:n},(_,i)=>i)
  const root=(a:number):number=>{
    while(parents[a]!==a){parents[a]=parents[parents[a]];a=parents[a]}
    return a
  }
  const idx=g.getIndex()
  for(let i=0;i<(idx?.count??n);i+=3){
    const a=root(idx?.getX(i)??i)
    parents[root(idx?.getX(i+1)??i+1)]=a
    parents[root(idx?.getX(i+2)??i+2)]=a
  }
  const value=new Float32Array(n)
  for(let i=0;i<n;i++){
    const seed=Math.sin((root(i)+17)*73.231)*23891.17
    value[i]=door?-1:seed-Math.floor(seed)
  }
  g.setAttribute('paneStyle',new T.BufferAttribute(value,1))
}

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
      paneStyles(o.geometry,key==='glassDoor')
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
  shoreline(scene,fx)
  return {scene,environment,targets}
}
