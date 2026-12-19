import {skyFragment,skyPaint} from './weather'
import * as T from 'three'
import {loadGLB} from './walker'
import maple from '../model/environment/sugar-maple-lod2.glb?url'
import ginkgo from '../model/environment/ginkgo-tree-lod2.glb?url'
import tree from '../model/environment/plane-tree-lod2.glb?url'
import {textureURL} from './resources'
import type {Effects} from './materials'
import {plantMotion} from './botany'

export function vegetation(){
  const loader=new T.TextureLoader()
  const foliage=loader.load(textureURL('forest'))
  foliage.colorSpace=T.SRGBColorSpace
  const maple=foliage.clone()
  foliage.repeat.x=maple.repeat.x=.5;maple.offset.x=.5
  return {oak:foliage,linden:maple}
}
export function skyDome(fx:Effects){
  const skyTex=new T.TextureLoader().load(textureURL('dusk'))
  skyTex.colorSpace=T.SRGBColorSpace
  const dome=new T.Mesh(new T.SphereGeometry(1180,80,48),new T.MeshBasicMaterial({map:skyTex,fog:false,color:0xd6e4ff,side:T.BackSide}))
  dome.scale.x=-1;dome.rotation.y=.8;dome.material.toneMapped=false
  // Only sample sky above the photographed horizon. Sky below the skyline
  // fades into aerial haze as the pilot climbs.
  dome.material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,fx.u)
    shader.vertexShader='varying vec3 worldRay;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n worldRay=mat3(modelMatrix)*position;')
    shader.fragmentShader=skyFragment+shader.fragmentShader.replace('#include <map_fragment>',skyPaint)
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
  group.name='行道树和庭院树'
  for(const [index,path] of [tree,ginkgo,maple].entries()){
    const points=trees.filter(a=>(a[4]||0)===index)
    if(points.length)group.add(await species(renderer,fx,path,points,index))
  }
  return group
}

async function species(renderer:T.WebGLRenderer,fx:Effects,path:string,trees:number[][],index:number){
  const {scene}=await loadGLB(renderer,path)
  scene.updateMatrixWorld(true)
  const bounds=new T.Box3().setFromObject(scene,true),height=bounds.max.y-bounds.min.y
  const group=new T.Group(),p=new T.Object3D(),tx=new T.Matrix4(),tone=new T.Color()
  const anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),4)
  // Use a single transform per tree, including its bark and leaf submeshes.
  const instances=trees.map(([x,z,h,angle])=>{
    const seed=Math.sin(x*8.81+z*19.56+angle*3.11)
    const crown=Math.cos(3.71*angle+z*.79)
    const warmth=Math.sin(x*.35+z*.31)*.61+seed*.39
    const scale=h/height
    p.position.set(x,-.10-bounds.min.y*scale,z)
    p.rotation.y=angle
    p.scale.set((1.047+.107*crown)*scale,scale,(1.08+.13*seed)*scale)
    p.updateMatrix()
    return {matrix:p.matrix.clone(),seed,warmth}
  })
  scene.traverse(o=>{
    if(!(o instanceof T.Mesh))return
    const src=o.material as T.MeshStandardMaterial
    if(/autumn|grate/.test(o.name+' '+o.parent?.name)){
      src.dispose()
      return
    }
    const leaf=src.alphaTest>0
    for(const map of [src.map,src.normalMap])if(map)map.anisotropy=anisotropy
    const options={
      map:src.map,normalMap:src.normalMap,side:src.side,
      vertexColors:!!o.geometry.getAttribute('color'),
      normalScale:src.normalScale.clone().multiplyScalar(leaf ? .64 : index===0 ? 1.78 : .81)
    }
    const mat=leaf
      ?fx.prepare(new T.MeshLambertMaterial({...options,alphaTest:.30,alphaToCoverage:true}),0,'foliage')
      :fx.prepare(new T.MeshStandardMaterial({...options,roughness:.92,metalness:0,envMapIntensity:.44}))
    plantMotion(mat,fx,leaf?'leaf':'bark')
    const mesh=new T.InstancedMesh(o.geometry,mat,instances.length)
    mesh.name=['悬铃木','银杏','糖枫'][index]+' / '+o.name
    mesh.castShadow=true;mesh.receiveShadow=true
    instances.forEach(({matrix,seed,warmth},i)=>{
      // Cool, olive and warm crowns share a texture, retaining its local veins
      // and the original occlusion channel instead of using flat tinting.
      if(!leaf){
        const value=(index===0 ? .44 : .89)+.086*seed
        tone.setRGB(value*.99,value*.96,value*.93)
      }else if(index===1){
        tone.setRGB(.64+warmth*.26,.86+.12*seed,.99-.14*warmth)
      }else{
        tone.setRGB(1.04+warmth*.35,1.15+.16*seed,1.49-.40*warmth)
      }
      mesh.setColorAt(i,tone)
      mesh.setMatrixAt(i,tx.multiplyMatrices(matrix,o.matrixWorld))
    })
    group.add(mesh)
    src.dispose()
  })
  return group
}
