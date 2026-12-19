import {skyFragment,skyPaint} from './weather'
import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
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
// Split the longest span in half. Clusters stay compact along roads and
// around the lake. Three independently culls them for eye, sun and reflection.
function clusters(trees:number[][]):number[][][]{
  const x=trees.map(t=>t[0]),z=trees.map(t=>t[1])
  const dx=Math.max(...x)-Math.min(...x),dz=Math.max(...z)-Math.min(...z)
  if(Math.max(dx,dz)<=158||trees.length<4)return [trees]
  const axis=dx>dz?0:1
  const row=axis===0?x:z
  const mid=(Math.max(...row)+Math.min(...row))*.5
  return [...clusters(trees.filter(t=>t[axis]<mid)),...clusters(trees.filter(t=>t[axis]>=mid))]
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
  const batches=clusters(trees).map(rows=>rows.map(([x,z,h,angle])=>{
    const seed=Math.sin(x*8.81+z*19.56+angle*3.11)
    const crown=Math.cos(3.71*angle+z*.79)
    const warmth=Math.sin(x*.35+z*.31)*.61+seed*.39
    const scale=h/height
    // The scan includes 20 cm of below-ground trunk. Sink the root ring
    // through the lawn and keep its flared base visible at pavement level.
    p.position.set(x,-.10,z)
    p.rotation.y=angle
    p.scale.set((1.047+.107*crown)*scale,scale,(1.08+.13*seed)*scale)
    p.updateMatrix()
    return {matrix:p.matrix.clone(),seed,warmth}
  }))
  const bark:T.BufferGeometry[]=[]
  let wood:T.MeshStandardMaterial|undefined
  scene.traverse(o=>{
    if(!(o instanceof T.Mesh))return
    const src=o.material as T.MeshStandardMaterial
    if(/autumn|grate/.test(o.name+' '+o.parent?.name)){
      src.dispose()
      return
    }
    if(src.alphaTest>0){plant(o.geometry,src,o.matrixWorld,true);return}
    // Both woody parts share UVs and bark material. Decode the quantised
    // positions before baking node transforms, preserving colours and wind.
    const geometry=o.geometry as T.BufferGeometry
    const attr=geometry.getAttribute('position')
    const xyz=new T.Float32BufferAttribute(new Float32Array(attr.count*3),3)
    for(let i=0;i<attr.count;i++)xyz.setXYZ(i,attr.getX(i),attr.getY(i),attr.getZ(i))
    geometry.setAttribute('position',xyz)
    bark.push(geometry.applyMatrix4(o.matrixWorld))
    wood=src
  })
  if(wood)plant(mergeGeometries(bark),wood,new T.Matrix4(),false)
  return group

  function plant(geometry:T.BufferGeometry,src:T.MeshStandardMaterial,node:T.Matrix4,leaf:boolean){
    for(const map of [src.map,src.normalMap])if(map)map.anisotropy=anisotropy
    const options={
      map:src.map,normalMap:src.normalMap,side:src.side,
      vertexColors:!!geometry.getAttribute('color'),
      normalScale:src.normalScale.clone().multiplyScalar(leaf ? .72 : index===0 ? 1.52 : .9)
    }
    const mat=leaf
      ?fx.prepare(new T.MeshLambertMaterial({...options,alphaTest:.30,alphaToCoverage:true}),0,'foliage')
      :fx.prepare(new T.MeshStandardMaterial({...options,roughness:.92,metalness:0,envMapIntensity:.44}))
    plantMotion(mat,fx,leaf?'leaf':'bark')
    batches.forEach((instances,cell)=>{
      const mesh=new T.InstancedMesh(geometry,mat,instances.length)
      mesh.name=['悬铃木','银杏','糖枫'][index]+' / '+(leaf?'树冠':'树干')+' / '+cell
      mesh.castShadow=true;mesh.receiveShadow=true
      instances.forEach(({matrix,seed,warmth},i)=>{
        if(!leaf){
          const value=(index===0 ? .44 : .89)+.086*seed
          tone.setRGB(value*.99,value*.96,value*.93)
        }else if(index===1){
          tone.setRGB(.64+warmth*.26,.86+.12*seed,.99-.14*warmth)
        }else{
          tone.setRGB(1.04+warmth*.35,1.15+.16*seed,1.49-.40*warmth)
        }
        mesh.setColorAt(i,tone)
        mesh.setMatrixAt(i,tx.multiplyMatrices(matrix,node))
      })
      mesh.computeBoundingSphere()
      mesh.boundingSphere!.radius+=.3 // wind at the crown
      group.add(mesh)
    })
    src.dispose()
  }
}
