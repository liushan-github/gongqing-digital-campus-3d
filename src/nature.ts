import * as T from 'three'
import {loadGLB} from './walker'
import tree from '../model/environment/plane-tree-lod2.glb?url'
import {textureURL} from './resources'
import type {Effects} from './materials'

export function vegetation(){
  const loader=new T.TextureLoader()
  const pages=(['oak','willow','linden','poplar'] as const).map((file,i)=>{
    const t=loader.load(textureURL(file))
    t.colorSpace=T.SRGBColorSpace
    const [x,y,w,h]=[[312,252,595,547],[301,291,570,495],[356,189,493,716],[458,92,281,941]][i]
    t.repeat.set((w+6)/1200,(h+5)/1200)
    t.offset.set((x-3)/1200,(1200-y-h-1)/1200)
    return t
  })
  return {oak:pages[0],willow:pages[1],linden:pages[2],poplar:pages[3]}
}
export function skyDome(){
  const skyTex=new T.TextureLoader().load(textureURL('dusk'))
  skyTex.colorSpace=T.SRGBColorSpace
  const dome=new T.Mesh(new T.SphereGeometry(800,64,36),new T.MeshBasicMaterial({map:skyTex,fog:false,color:0xbcd6f8,side:T.BackSide}))
  dome.scale.x=-1;dome.rotation.y=.8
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
        const height=48+39*k+16*Math.sin(a*5+k)+10*Math.cos(a*13+k)+6*Math.cos(a*28)+2.3*Math.sin(a*72)
        v.setXYZ(j*(seg+1)+i,d*Math.cos(a),-4+Math.sin(Math.PI*j/5)*height,d*Math.sin(a))
      }
    }
    ring.computeVertexNormals()
    group.add(new T.Mesh(ring,fx.prepare(new T.MeshLambertMaterial({color:k?'#667678':'#354c48',side:T.DoubleSide}))))
  }
  return group
}
export async function avenue(renderer:T.WebGLRenderer,fx:Effects,trees:number[][]){
  const {scene}=await loadGLB(renderer,tree)
  scene.updateMatrixWorld(true)
  const bounds=new T.Box3().setFromObject(scene,true),height=bounds.max.y-bounds.min.y
  const group=new T.Group(),p=new T.Object3D()
  scene.traverse(o=>{
    if(!(o instanceof T.Mesh))return
    const src=o.material as T.MeshStandardMaterial
    const m=fx.prepare(new T.MeshLambertMaterial({map:src.map,side:src.side,alphaTest:src.alphaTest,color:src.alphaTest?0xbbd3ad:0xaa9f98}))
    const mesh=new T.InstancedMesh(o.geometry,m,trees.length)
    mesh.castShadow=true;mesh.receiveShadow=true
    trees.forEach(([x,z,h,angle],i)=>{
      p.position.set(x,-bounds.min.y*h/height,z);p.rotation.y=angle;p.scale.setScalar(h/height);p.updateMatrix()
      mesh.setMatrixAt(i,new T.Matrix4().multiplyMatrices(p.matrix,o.matrixWorld))
    })
    group.add(mesh)
    src.normalMap?.dispose();src.dispose()
  })
  return group
}
