// Exercise the production geometry and collision code in memory. Texture
// uploads, DOM painting and rendering are the only parts omitted in Node.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import ts from 'typescript'
import * as T from 'three'
import * as buffers from 'three/addons/utils/BufferGeometryUtils.js'
import {NodeIO} from '@gltf-transform/core'
import {ALL_EXTENSIONS} from '@gltf-transform/extensions'
import {MeshoptDecoder} from 'meshoptimizer'

const modules=new Map([['three',T],['three/addons/utils/BufferGeometryUtils.js',buffers],
  ['./resources',{}],['./nature',{vegetation:()=>({oak:null,linden:null})}]])
const source=name=>readFileSync(new URL('../src/'+name+'.ts',import.meta.url),'utf8')
function load(name){
  if(modules.has(name))return modules.get(name)
  const {outputText}=ts.transpileModule(source(name),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}})
  const exports={}
  new Function('require','exports',outputText)(load,exports)
  modules.set(name,exports)
  return exports
}
const tex=()=>new T.Texture()
Object.assign(load('./surfaces'),{paint:tex,surface:tex,glow:tex,textMap:tex,sportCourt:tex,
  surfaceMaps:()=>({road:{map:tex()},lawn:{map:tex()},paving:{map:tex()}})})
const world=new T.Scene()
const campus=load('./campus').buildCampus(world,{prepare:m=>m})
const {clear,cameraClear,ground}=campus
const errors=[]
function check(ok,...details){if(!ok)errors.push(details.join(' '))}
for(const s of campus.solids)check(!clear(s.x,s.z), 'inside',JSON.stringify(s))
const starts=[[-2.4,95],[15.54,100.6],[1.7,42],[99,151],[104,37],[-101,-61],[-6,-155],[12,-69],[0,220],[-34,165],[0,222],[-58,66],[-93,7]]
for(const [x,z] of starts){
  check(clear(x,z),'start',x,z)
  check(cameraClear(x,z,ground(x,z)+1.45),'view',x,z)
}
for(const [x,z] of [[-7.6,29],[-60.8,66],[-60.8,-19],[-101,-176],[-101,-84],[4.96,-95.5],[24.89,-97.3],[95.84,131.58],[-94.422,-8],[-93,10.91],[-56.52,68.5],[16,12]]){
  check(!clear(x,z,0,true),'missed solid',x,z)
}
for(const [x,z,y] of [[0,1,28],[-34+14.91,60,3.5],[-101,-84,2.5],[-93,7,4.45],[75,97,10],[99,132,4],[13,-93,4],[-155,-139,10],[10.8,49,6]]){
  check(!cameraClear(x,z,y),'camera clips',x,z,y)
}
check(!clear(-112,91)&&clear(-112,91,.04,true),'ice toggle')
check(clear(-58,66,.04,true)&&clear(-58,66),'promenade')
// Trees can overhang the roof, so probe the space just above the ridge with
// the adjacent tree crowns omitted. All below-roof checks use the full scene.
const structure=load('./collision').campusCollision([])
for(const x of [-58.50,-58,-57.50])for(let i=0;i<=440;i++){
  const z=27+i*.25
  check(clear(x,z)&&clear(x,z,0,true),'promenade walking clearance',x,z)
  check(cameraClear(x,z,1.81),'promenade eye clearance',x,z)
  check(!cameraClear(x,z,3.6),'promenade roof',x,z)
  check(structure.cameraClear(x,z,4.31),'above promenade roof',x,z)
}
for(const s of [-1,1])for(let i=0;i<=20;i++){
  const x=-58+s*2,z=28+5.4*i
  check(!clear(x,z,0,true)&&!cameraClear(x,z,1.4),'promenade post',x,z)
  check(!clear(x-s*.75,z,0,true),'promenade plinth',x,z)
  check(!cameraClear(-58+s*1.99,z,2.28),'promenade knee brace',x,z)
  check(!cameraClear(-58+s*1.42,z,2.97),'promenade upper joint',x,z)
}
for(const z of [40.7,68.5,95.5,128]){
  const nearest=28+Math.round((z-28)/5.4)*5.4
  check(Math.abs(nearest-z)-.93-.17>=.75,'promenade bench end clearance',z)
  check(!clear(-56.52,z)&&clear(-57.55,z),'promenade bench and approach',z)
}
check(!clear(0,222.05)&&!clear(-217.2,0)&&!clear(15,-255.05),'bounds')
check(cameraClear(0,226,2.4),'gate camera')
check(Math.abs(ground(-93,7)-.62)<.01&&Math.abs(ground(-93,-6)-.62)<.015,'deck height')
for(const [x,a,b] of [[0,14.6,204],[57,-184,177],[-58,-23,154],[-93,-23.5,8.5],[13,-95.4,-46],[101,130,151],[105,16,37],[-6,-175,-155]]){
  for(let z=a;z<b;z+=.18)if(!clear(x,z)){
    check(false,'route',x,z.toFixed(2))
    break
  }
}
for(const actor of ['garden','street']){
  const art=campus.targets.find(m=>m.name.startsWith(actor==='garden'?'花境':'校园停车与街具'))
  const pos=art.geometry.attributes.position
  let failed=0
  for(let i=0;i<pos.count;i++){
    if(pos.getY(i)<.18)continue
    const x=pos.getX(i),z=pos.getZ(i),y=pos.getY(i)
    // The covered walk shares a batch with street furniture. Test the lens at
    // every vertex, but only ground-level structure must block pedestrians.
    const overhead=actor==='street'&&Math.abs(x+58)<=2.61&&z>=27&&z<=137&&y>=2.21
    if((!overhead&&clear(x,z))||cameraClear(x,z,y)){
      if(failed<7)console.log(actor,pos.getX(i),pos.getY(i),pos.getZ(i))
      failed++
    }
  }
  check(failed===0,actor,'uncovered vertices',failed)
}
world.updateMatrixWorld(true)
for(const m of campus.targets.filter(m=>m.name.startsWith('五四主题雕塑'))){
  const attr=m.geometry.attributes.position,pt=new T.Vector3()
  for(let i=0;i<attr.count;i++){
    pt.fromBufferAttribute(attr,i).applyMatrix4(m.matrixWorld)
    if(pt.y>.13&&(clear(pt.x,pt.z)||cameraClear(pt.x,pt.z,pt.y))){
      check(false,'sculpture',m.name,pt.toArray())
      break
    }
  }
}
const trails=campus.targets.find(m=>m.name==='花园步道').geometry.attributes.position
let misses=0
for(let i=0;i<trails.count-8;i+=8){
  if(Math.abs(trails.getY(i+3)-.062)>.001&&Math.abs(trails.getY(i+3)-.048)>.001)break
  const x=(trails.getX(i+3)+trails.getX(i+4))/2,z=(trails.getZ(i+3)+trails.getZ(i+4))/2
  if(!clear(x,z)&&++misses<10)check(false,'garden centre',x.toFixed(2),z.toFixed(2))
}
console.log('Checked',campus.solids.length,'proxies, trails, ice, spawn points and approaches')

// Check both path connectivity and barriers. A half-metre grid cannot leap
// across even the thinnest post once expanded by the walker radius.
function flood(x,z,frozen){
  const w=871,h=957,origin=511*w+435
  const grid=new Uint8Array(w*h),queue=new Int32Array(w*h)
  let n=0
  function add(i){
    if(grid[i])return
    grid[i]=1
    const x=(i%w-435)*.5,z=(Math.floor(i/w)-511)*.5
    if(clear(x,z,0,frozen)){
      // Test the upper bound of standing eye height, recheck with the exact
      // surface for any potential crown, column or low-canopy interference.
      if(!frozen&&!cameraClear(x,z,1.75))check(cameraClear(x,z,ground(x,z)+1.65),'eye blocked',x,z)
      grid[i]=2
      queue[n++]=i
    }
  }
  add(origin+Math.round(x*2)+Math.round(z*2)*w)
  for(let t=0;t<n;t++){
    const i=queue[t]
    add(i-1);add(i+1);add(i-w);add(i+w)
  }
  console.log(frozen?'Frozen':'Open water',n,'reachable half-metre cells')
  return (x,z)=>grid[origin+Math.round(x*2)+Math.round(z*2)*w]===2
}
const normal=flood(-2.4,95,false),winter=flood(-2.4,95,true)
for(const [x,z] of starts){
  check(normal(x,z),'no summer access',x,z)
  check(winter(x,z),'no winter access',x,z)
}
check(!normal(-112,91)&&winter(-112,91),'ice access route')

// Check the shipped, compressed Blender structure, not just nominal site boxes.
await MeshoptDecoder.ready
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder})
const model=await io.readBinary(readFileSync(new URL('../model/blender/campus.glb',import.meta.url)))
const m=new T.Matrix4(),v=new T.Vector3(),xyz=[]
let count=0,leaks={}
const mid=new T.Vector3()

for(const node of model.getRoot().listNodes()){
  if(!node.getMesh())continue
  m.fromArray(node.getWorldMatrix())
  for(const primitive of node.getMesh().listPrimitives()){
    const mat=primitive.getMaterial().getName(),a=primitive.getAttribute('POSITION')
    if(/(Leaf|Reed|Floret|Bloom|Sedge|Tip)/.test(mat))continue
    const index=primitive.getIndices()
    function probe(point){
      const {x,y,z}=point
      if(y<.24||Math.abs(x)>217||z< -255||z>222)return
      count++
      const walk=y<1.88&&clear(x,z,0,true)&&y>ground(x,z)+.13
      if(walk||cameraClear(x,z,y)){
        const id=(walk?'walk ':'view ')+mat
        const entry=leaks[id]??={n:0,samples:[]}
        entry.n++
        if(entry.n<=3)entry.samples.push(point.toArray().map(k=>+k.toFixed(2)))
      }
    }
    for(let i=0;i<a.getCount();i++)probe(v.fromArray(a.getElement(i,xyz)).applyMatrix4(m))
    for(let i=0;i<index.getCount();i+=3){
      mid.set(0,0,0)
      for(let k=0;k<3;k++)mid.add(v.fromArray(a.getElement(index.getScalar(i+k),xyz)))
      probe(mid.multiplyScalar(1/3).applyMatrix4(m))
    }
  }
}
console.log('Blender vertex and triangle-centre probes',count,JSON.stringify(leaks))
if(errors.length)console.log(errors.slice(0,25))
assert.equal(errors.length,0)
assert.equal(Object.keys(leaks).length,0)
