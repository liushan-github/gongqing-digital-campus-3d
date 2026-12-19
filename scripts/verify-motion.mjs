import {readFileSync} from 'node:fs'
import ts from 'typescript'
import assert from 'node:assert/strict'
import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js'

// Read the shipped binary without drawing. Drop texture references in memory
// so Three can decode all joint and animation data in a Node environment.
const source=readFileSync(new URL('../src/studentAnimation.ts',import.meta.url),'utf8')
const {outputText}=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}})
const code=outputText.replace(/(['"])three\1/g,JSON.stringify(import.meta.resolve('three')))
const {studentAnimation,actionSeconds}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'))
const actors=[]
for(const role of ['male','female']){
  const bytes=readFileSync(new URL('../model/tripo/'+role+'/student.glb',import.meta.url))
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
  const bounds=new T.Box3().setFromObject(scene,true),restHeight=bounds.max.y-bounds.min.y
  const k=(role==='male'?1.78:1.66)/restHeight
  const pos=mesh.geometry.attributes.position
  const shoes=[]
  for(let i=0;i<pos.count;i+=16)if(pos.getY(i)<.096)shoes.push(i)


  const actor=studentAnimation(mesh,animations,k)
  actors.push(actor)
  scene.scale.multiplyScalar(k)
  scene.position.y-=bounds.min.y*k
  const get=name=>scene.getObjectByName('mixamorig'+name).getWorldPosition(new T.Vector3())
  const v=new T.Vector3()
  assert.ok(shoes.length>100)
  for(const name of ['idle','walk','run','jump','wave','stretch']){
    const run=name==='run',moving=run||name==='walk'
    const duration=actionSeconds[name]||1.55
    actor.sync()
    if(actionSeconds[name])assert.ok(actor.action(name))
    else for(let i=0;i<48;i++)actor.step(moving,run,1/60)
    let prev=null,peak=0,low=Infinity,high=-Infinity,highestL=-Infinity,highestR=-Infinity
    let crouch=Infinity,land=Infinity,stance=0
    for(let i=0;i<=Math.ceil(duration*60);i++){
      const motion=actor.step(moving,run,1/60)
      if(i===0)assert.equal(motion,name)
      scene.updateMatrixWorld(true)
      const hips=get('Hips'),head=get('Head'),left=get('LeftHand'),right=get('RightHand')
      if(i===0)stance=hips.y
      if(i<13)crouch=Math.min(crouch,hips.y)
      if(i>=50)land=Math.min(land,hips.y)
      assert.ok(Math.abs(head.z-hips.z)<.19)
      assert.ok(right.distanceTo(head)>.21&&left.distanceTo(head)>.21)
      highestL=Math.max(highestL,left.y-head.y)
      highestR=Math.max(highestR,right.y-head.y)
      if(prev){
        assert.ok(hips.distanceTo(prev.hips)<(name==='jump'?.055:.032))
        assert.ok(right.distanceTo(prev.right)<.14&&left.distanceTo(prev.left)<.14)
      }
      prev={hips,left,right}
      const lift=actor.lift()
      peak=Math.max(peak,lift)
      let sole=Infinity
      for(const i of shoes){
        mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld)
        sole=Math.min(sole,v.y-lift)
      }
      low=Math.min(low,sole)
      high=Math.max(high,sole)
    }
    assert.ok(low>-.008&&low<.009&&high<(run?.115:.014),role+' '+name+' sole height '+low+'..'+high)
    if(name==='jump'){
      assert.ok(crouch<stance-.12&&land<stance-.09)
      assert.ok(peak>.40&&peak<.43)
    }else assert.equal(peak,0)
    if(name==='wave')assert.ok(highestR>.01&&highestL<0)
    if(name==='stretch')assert.ok(Math.min(highestL,highestR)>.15)
    if(actionSeconds[name])assert.equal(actor.step(false,false,0),'idle')
    console.log(role,name,'sole minus lift (m)',low.toFixed(4),high.toFixed(4),'max lift (m)',peak.toFixed(4))
  }
}
// Swap rigs during the flight, including the interrupted gesture's fade.
for(const [a,b] of [actors,[...actors].reverse()]){
  a.sync()
  a.action('wave')
  for(let i=0;i<45;i++)a.step(true,true,1/60)
  assert.ok(a.action('jump'))
  for(let i=0;i<18;i++)a.step(true,true,1/60)
  assert.ok(!a.action('jump')&&!a.action('stretch'))
  b.sync(a.phase())
  assert.deepEqual(b.phase(),a.phase())
  assert.ok(b.lift()>0)
  for(let i=0;i<55;i++){
    assert.equal(a.step(true,true,1/60),b.step(true,true,1/60))
    assert.equal(a.lift(),b.lift())
  }
  assert.equal(b.step(true,true,0),'run')
  assert.equal(b.lift(),0)
}
console.log('Passed both mid-air role switches')
