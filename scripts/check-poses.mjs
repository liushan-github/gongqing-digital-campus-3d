import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js'

// Read the shipped binary without drawing. Drop texture references in memory
// so Three can decode all joint and animation data in a Node environment.
const poses={}
for(const role of ['male','female']){
  const bytes=readFileSync('model/tripo/'+role+'/student.glb')
  const len=bytes.readUInt32LE(12), data=JSON.parse(bytes.subarray(20,20+len))
  const blob=bytes.slice(28+len)
  for(const primitive of data.meshes.flatMap(m=>m.primitives))delete primitive.material
  delete data.materials;delete data.textures;delete data.images
  data.extensionsRequired=data.extensionsRequired.filter(x=>x!=='EXT_texture_webp')
  data.buffers[0].uri='data:application/octet-stream;base64,'+blob.toString('base64')
  globalThis.ProgressEvent??=class ProgressEvent{}
  const {scene,animations}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(JSON.stringify(data),'')
  let mesh
  scene.traverse(o=>{if(o.isSkinnedMesh)mesh=o})
  scene.updateMatrixWorld(true)
  const restHeight=new T.Box3().setFromObject(scene,true).getSize(new T.Vector3()).y
  const k=(role==='male'?1.78:1.66)/restHeight
  const pos=mesh.geometry.attributes.position
  const shoes=[]
  for(let i=0;i<pos.count;i+=4)if(pos.getY(i)<.096)shoes.push(i)
  const mixer=new T.AnimationMixer(scene)
  assert.equal(mesh.skeleton.bones.length,66)
  assert.deepEqual(animations.map(a=>a.name).sort(),['idle','run','walk'])
  const helper=mesh.skeleton.bones.findIndex(b=>b.name==='neutral_bone')
  const idx=mesh.geometry.attributes.skinIndex.array,wt=mesh.geometry.attributes.skinWeight.array
  assert.equal(wt.some((v,i)=>v>0&&idx[i]===helper),false)
  assert.ok(shoes.length>=250)
  const result=poses[role]={sha256:createHash('sha256').update(bytes).digest('hex'),bones:mesh.skeleton.bones.length,triangles:mesh.geometry.index.count/3,shoes:shoes.length,restHeight,clips:{}}
  for(const clip of animations){
    mixer.stopAllAction()
    const action=mixer.clipAction(clip).reset().play()
    const v=new T.Vector3(), floors=[], reach=[]
    for(let p=0;p<36;p++){
      action.time=p*clip.duration/36
      mixer.update(0);scene.updateMatrixWorld(true)
      let min=Infinity
      for(const i of shoes){mesh.getVertexPosition(i,v);v.applyMatrix4(mesh.matrixWorld);min=Math.min(min,v.y)}
      floors.push(min*k)
      reach.push(mesh.skeleton.bones.find(x=>x.name.endsWith('LeftFoot')).getWorldPosition(v).z*k)
    }
    assert.ok(floors.every(Number.isFinite)&&Math.max(...reach)>Math.min(...reach))
    result.clips[clip.name]={duration:clip.duration,ankleRange:Math.max(...reach)-Math.min(...reach),soleHeightsM:floors.map(n=>+n.toFixed(4))}
    const lo=Math.min(...floors),hi=Math.max(...floors)
    assert.ok(lo>-.012&&lo<.01&&hi<(clip.name==='run'?.12:.015),'Unexpected sole height')
    console.log(role,clip.name,shoes.length,'sampled vertices, range in m',lo.toFixed(4),hi.toFixed(4))
  }
}
writeFileSync('qa/poses.json',JSON.stringify(poses,null,2)+'\n')
