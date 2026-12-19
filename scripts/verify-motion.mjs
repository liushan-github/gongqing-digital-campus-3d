import {readFileSync} from 'node:fs'
import ts from 'typescript'
import assert from 'node:assert/strict'
import * as T from 'three'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js'

// Read the shipped binary without drawing. Drop texture references in memory
// so Three can decode all joint and animation data in a Node environment.
const source=readFileSync(new URL('../src/studentAnimation.ts',import.meta.url),'utf8')
const {outputText}=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}})
const code=outputText.replace(/(['"])three\1/g,JSON.stringify(import.meta.resolve('three')))
const {studentAnimation,actionSeconds,teach}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'))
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
  for(const name of ['idle','walk','run','jump','wave']){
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
      const contacts=actor.soles()
      let sole=Infinity,soleL=Infinity,soleR=Infinity
      for(const i of shoes){
        mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld)
        sole=Math.min(sole,v.y-lift)
        if(pos.getX(i)>0)soleL=Math.min(soleL,v.y)
        else soleR=Math.min(soleR,v.y)
      }
      assert.ok(Math.abs(contacts.left.y-soleL)<.008&&Math.abs(contacts.right.y-soleR)<.008,
        role+' '+name+' contacts must follow the skinned tread')
      low=Math.min(low,sole)
      high=Math.max(high,sole)
    }
    assert.ok(low>-.008&&low<.009&&high<(run?.115:.014),role+' '+name+' sole height '+low+'..'+high)
    if(name==='jump'){
      assert.ok(crouch<stance-.12&&land<stance-.09)
      assert.ok(peak>.40&&peak<.43)
    }else assert.equal(peak,0)
    if(name==='wave')assert.ok(highestR>.01&&highestL<0)

    if(actionSeconds[name])assert.equal(actor.step(false,false,0),'idle')
    console.log(role,name,'sole minus lift (m)',low.toFixed(4),high.toFixed(4),'max lift (m)',peak.toFixed(4))
  }

  // Check the shipped skin against the 46 cm seat and 74.5 cm desk. The
  // tilted book is tested in its own frame so thumbs and fingers can wrap
  // around the page edges without entering its volume.
  const hands=[],lower=[]
  const skin=mesh.geometry.getAttribute('skinIndex')
  for(let i=0;i<pos.count;i++){
    const name=mesh.skeleton.bones[skin.getX(i)].name
    if(/Hand|ForeArm/.test(name))hands.push(i)
    if(/Hips|UpLeg|Leg/.test(name))lower.push(i)
  }
  const vertex=i=>mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld)
  const cell=(x,z)=>Math.round(x*100)*1000+Math.round(z*100)
  const c=Math.cos(.62),s=Math.sin(.62)
  for(const [kind,offset] of [['lesson',0],['read',0],['rest',0],['rest',-.032],['clap',0]]){
    actor.sync()
    actor.seat(kind,offset)
    assert.ok(!actor.action('jump')&&!actor.action('wave'))
    let smallest=Infinity,largest=0
    for(const dt of [0,.21,.32,1,120]){
      actor.balance(1,1)
      assert.equal(actor.step(true,true,dt),kind)
      assert.equal(actor.phase().seat,kind)
      assert.equal(actor.lift(),0)
      scene.updateMatrixWorld(true)
      const soles=actor.soles()
      assert.ok(Math.abs(soles.left.y-offset)<.003&&Math.abs(soles.right.y-offset)<.003)
      for(const side of ['Left','Right']){
        const knee=get(side+'Leg')
        const angle=get(side+'UpLeg').sub(knee).angleTo(get(side+'Foot').sub(knee))*180/Math.PI
        assert.ok(angle>89&&angle<(offset?104:97),role+' knee angle '+angle)
      }
      const spread=get('LeftHand').distanceTo(get('RightHand'))
      smallest=Math.min(smallest,spread)
      largest=Math.max(largest,spread)
      if(dt!==0&&dt!==120)continue
      const lap=new Map()
      let cushion=Infinity
      for(const i of lower){
        const {x,y,z}=vertex(i)
        if(Math.abs(z)<(offset?.256:.22)&&y>.28)cushion=Math.min(cushion,y)
        if(kind==='rest'&&y<.74&&z>.15)lap.set(cell(x,z),Math.max(lap.get(cell(x,z))??0,y))
      }
      assert.ok(Math.abs(cushion-.46)<.003,role+' cushion surface '+cushion)
      const grip=[Infinity,Infinity],contact=[Infinity,Infinity]
      let desk=Infinity,kneeGap=Infinity
      for(const i of hands){
        const {x,y,z}=vertex(i),side=pos.getX(i)>0?0:1
        if(z>.245&&y>.67)desk=Math.min(desk,y-.745)
        if(kind==='read'){
          const pageY=c*(y-.925)-s*(z-.419),pageZ=s*(y-.925)+c*(z-.419)
          grip[side]=Math.min(grip[side],Math.max(Math.abs(x)-.177,Math.abs(pageY)-.011,Math.abs(pageZ)-.123))
        }
        if(kind==='rest'&&z>.19&&Math.abs(x)<.22&&lap.has(cell(x,z))){
          kneeGap=Math.min(kneeGap,y-lap.get(cell(x,z)))
        }
        if(kind==='clap'&&z>.24&&y>.83)contact[side]=Math.min(contact[side],side===0?x:-x)
      }
      if(kind==='lesson')assert.ok(Math.abs(desk)<.004)
      if(kind==='read')assert.ok(grip.every(d=>Math.abs(d)<.002)&&desk>0)
      if(kind==='rest')assert.ok(Math.abs(kneeGap)<.004,role+' gap to knee '+kneeGap)
      if(kind==='clap'&&dt===0)assert.ok(contact.every(d=>Math.abs(d)<.003)&&desk>0)
    }
    if(kind==='clap')assert.ok(largest-smallest>.19)
    actor.seat(null)
    assert.equal(actor.step(false,false,0),'idle')
  }
  console.log(role,'passed seated posture, contact, holding, applause and standing up')

  // Contact events are edge-triggered per shoe, even during a skid.
  const body=new T.Group()
  body.add(scene)
  if(role==='male'){
    actor.sync()
    body.updateMatrixWorld(true)
    const teacher=clone(body)
    teacher.position.set(-3.31,0,-6.64)
    const teacherMesh=teacher.getObjectByProperty('isSkinnedMesh',true)
    const before=get('LeftHand')
    const relative=name=>teacher.getObjectByName('mixamorig'+name).getWorldPosition(new T.Vector3()).sub(teacher.position)
    let last=null,back=0,raise=0
    for(let frame=0;frame<420;frame++){
      teach(teacher,frame/30)
      teacher.updateMatrixWorld(true)
      const left=relative('LeftHand'),right=relative('RightHand')
      if(last)assert.ok(last.distanceTo(left)<.06)
      // The lectern's top rear edge is 38.9 cm in front of the teacher.
      if(frame%3===0)for(let j=0;j<hands.length;j+=16){
        teacherMesh.getVertexPosition(hands[j],v).applyMatrix4(teacherMesh.matrixWorld).sub(teacher.position)
        assert.ok(v.z<.389||v.y>.988,'hand crossed the lectern')
      }
      back=Math.min(back,left.z)
      raise=Math.max(raise,right.y)
      last=left
    }
    assert.ok(back<-.4&&raise>1.18)
    assert.ok(before.distanceTo(get('LeftHand'))<1e-6)
    console.log('Passed the independent instructor gesture cycle')
  }
  for(const run of [false,true]){
    for(const direction of [-1,1]){
      actor.sync()
      body.position.set(0,0,0)
      body.rotation.y=0
      body.updateMatrixWorld(true)
      const rest=get('Hips').y
      const ready={left:false,right:false},steps={left:0,right:0}
      actor.balance(1,direction)
      for(let i=0;i<150;i++){
        actor.step(true,run,1/60)
        body.updateMatrixWorld(true)
        if(i<30)continue
        const soles=actor.soles()
        for(const side of ['left','right']){
          const y=soles[side].y
          if(y>.025)ready[side]=true
          if(y<=.012&&ready[side]){
            steps[side]++
            ready[side]=false
          }
        }
        assert.ok(get('Hips').y<rest-.06)
        assert.ok(direction*get('Head').x<-.06)
        assert.ok(get('LeftHand').x-get('RightHand').x>.9)
      }
      for(const count of Object.values(steps))assert.ok(count>=1&&count<=4)
      const local=actor.soles()
      body.position.set(84.17,.36,-113.27)
      body.rotation.y=direction*1.92
      body.updateMatrixWorld(true)
      const world=actor.soles()
      for(const side of ['left','right']){
        assert.ok(world[side].distanceTo(local[side].applyMatrix4(body.matrixWorld))<.0001)
      }
      actor.balance(0,0)
      for(let i=0;i<42;i++)actor.step(false,false,1/60)
      body.updateMatrixWorld(true)
      assert.ok(Math.abs(get('Hips').y-body.position.y-rest)<.007)
      const parked=actor.soles()
      assert.ok(Math.abs(parked.left.y-body.position.y)<.005&&Math.abs(parked.right.y-body.position.y)<.005)
    }
  }
  console.log(role,'passed walking and running skids, release and world-space contacts')
}
// Swap rigs during the flight, including the interrupted gesture's fade.
for(const [a,b] of [actors,[...actors].reverse()]){
  a.sync()
  for(const kind of ['lesson','read','rest','clap']){
    a.seat(kind)
    a.step(false,false,2.1)
    b.sync(a.phase())
    assert.deepEqual(a.phase(),b.phase())
    assert.equal(b.step(false,false,.2),kind)
  }
  a.sync()
  a.balance(.86,-.8)
  a.action('wave')
  for(let i=0;i<45;i++)a.step(true,true,1/60)
  assert.ok(a.action('jump'))
  for(let i=0;i<18;i++)a.step(true,true,1/60)
  assert.ok(!a.action('jump')&&!a.action('wave'))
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
