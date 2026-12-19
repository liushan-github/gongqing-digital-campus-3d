import * as T from 'three'
import {loadGLB} from './walker'
import maple from '../model/environment/sugar-maple-lod2.glb?url'
import ginkgo from '../model/environment/ginkgo-tree-lod2.glb?url'
import tree from '../model/environment/plane-tree-lod2.glb?url'
import {textureURL} from './resources'
import type {Effects} from './materials'

export function vegetation(){
  const loader=new T.TextureLoader()
  const foliage=loader.load(textureURL('forest'))
  foliage.colorSpace=T.SRGBColorSpace
  const maple=foliage.clone()
  foliage.repeat.x=maple.repeat.x=.5;maple.offset.x=.5
  return {oak:foliage,linden:maple}
}
export function skyDome(){
  const skyTex=new T.TextureLoader().load(textureURL('dusk'))
  skyTex.colorSpace=T.SRGBColorSpace
  const dome=new T.Mesh(new T.SphereGeometry(1180,80,48),new T.MeshBasicMaterial({map:skyTex,fog:false,color:0xd6e4ff,side:T.BackSide}))
  dome.scale.x=-1;dome.rotation.y=.8;dome.material.toneMapped=false
  // Only sample sky above the photographed horizon. Sky below the skyline
  // fades into aerial haze as the pilot climbs.
  dome.material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      vec2 coord=vec2(vMapUv.x,.537+max(0.,vMapUv.y-.5)*.89);
      vec3 clouds=texture2D(map,coord).rgb;
      diffuseColor.rgb*=mix(vec3(.47,.55,.65),clouds,smoothstep(.45,.54,vMapUv.y));
    `)
  }
  return dome
}
// Close the far edge of the site without pinning the hills to the camera.
export function horizon(fx:Effects){
  const group=new T.Group()
  for(let k=0;k<2;k++){
    const seg=256
    const ring=new T.PlaneGeometry(1,1,seg,5)
    const v=ring.attributes.position
    for(let j=0;j<=5;j++){
      for(let i=0;i<=seg;i++){
        const a=i*Math.PI*2/seg
        const d=455+118*k+26*Math.cos(a*9)+j*26
        const height=21+20*k+9*Math.sin(a*5+k)+6*Math.cos(a*13+k)+3*Math.cos(a*28)+1.8*Math.sin(a*72)
        v.setXYZ(j*(seg+1)+i,d*Math.cos(a),-4+Math.sin(Math.PI*j/5)*height,d*Math.sin(a))
      }
    }
    ring.computeVertexNormals()
    group.add(new T.Mesh(ring,fx.prepare(new T.MeshLambertMaterial({color:k?'#667678':'#354c48',side:T.DoubleSide}))))
  }
  return group
}
export async function avenue(renderer:T.WebGLRenderer,fx:Effects,trees:number[][]){
  const group=new T.Group()
  for(const [index,path] of [tree,ginkgo,maple].entries()){
    group.add(await species(renderer,fx,path,trees.filter(a=>(a[4]||0)===index)))
  }
  return group
}
async function species(renderer:T.WebGLRenderer,fx:Effects,path:string,trees:number[][]){
  const {scene}=await loadGLB(renderer,path)
  scene.updateMatrixWorld(true)
  const bounds=new T.Box3().setFromObject(scene,true),height=bounds.max.y-bounds.min.y
  const group=new T.Group(),p=new T.Object3D()
  scene.traverse(o=>{
    if(!(o instanceof T.Mesh)||/autumn|grate/.test(o.name+' '+o.parent?.name))return
    const src=o.material as T.MeshStandardMaterial
    const m=fx.prepare(new T.MeshLambertMaterial({map:src.map,side:src.side,alphaTest:src.alphaTest,color:src.alphaTest?0xfaf6de:0xb1a393}),0,src.alphaTest?'foliage':'')
    const mesh=new T.InstancedMesh(o.geometry,m,trees.length)
    mesh.castShadow=true;mesh.receiveShadow=true
    trees.forEach(([x,z,h,angle],i)=>{
      const tone=.85+.15*Math.sin(angle*12+z)
      mesh.setColorAt(i,new T.Color(.82+tone*.27,tone,.64+tone*.25))
      p.position.set(x,-.06-bounds.min.y*h/height,z);p.rotation.y=angle;p.scale.set(1.08*h/height,h/height,1.08*h/height);p.updateMatrix()
      mesh.setMatrixAt(i,new T.Matrix4().multiplyMatrices(p.matrix,o.matrixWorld))
    })
    group.add(mesh)
    src.normalMap?.dispose();src.dispose()
  })
  return group
}
