// Run production room factories and hit tests without GPU uploads.
// Separate browser tests cover the actual paint, lighting, animation and UI.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import * as rounded from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import ts from 'typescript'

const stub=new Proxy({}, {get(obj,key){
  return obj[key]??(()=>stub)
}})
stub.createImageData=(w,h)=>({data:new Uint8ClampedArray(w*h*4)})
stub.measureText=t=>({width:t.length*9})
const canvas=()=>({getContext:()=>stub})
const modules=new Map([
  ['three',{...T,TextureLoader:class{load(){return new T.Texture()}}}],
  ['three/examples/jsm/geometries/RoundedBoxGeometry.js',rounded],
  ['three/addons/utils/SkeletonUtils.js',{}],
  ['./studentAnimation',{}],['./surfaces',{paint:()=>new T.CanvasTexture(canvas())}],
  ['./resources',{textureURL:()=>''}]
])
function load(name){
  if(modules.has(name))return modules.get(name)
  const source=readFileSync(new URL('../src/'+name+'.ts',import.meta.url),'utf8')
  const {outputText}=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}})
  const exports={}
  new Function('document','require','exports',outputText)({createElement:canvas},load,exports)
  modules.set(name,exports)
  return exports
}
const outdoor=new T.Scene(),socket=new T.Group(),shade=new T.Object3D()
outdoor.add(socket,shade)
const {studySpaces}=load('./indoors')
const {initialStudy,benches}=load('./lessons')
const v=(x,y,z)=>new T.Vector3(x,y,z)
const down=v(0,-1,0)
const space=studySpaces(socket,shade,outdoor)
for(const [room,n] of [['hall',40],['library',8]]){
  assert.ok(space.change(room))
  const scene=space.update(0,{...initialStudy,room},v(0,0,6.4))
  assert.ok(scene.children.includes(socket)&&!outdoor.children.includes(socket))
  scene.updateMatrixWorld(true)
  for(let z=-4;z<=6.42;z+=.04)assert.ok(space.clear(0,z),room+' aisle '+z)
  const cast=(x,y,z,depth)=>new T.Raycaster(v(x,y,z),down,0,depth).intersectObjects(scene.children,true)
  const positions=new Set()
  for(let i=0;i<n;i++){
    const {x,z}=space.seat(i)
    positions.add(x+','+z)
    assert.equal(space.pick(new T.Ray(v(x,1.5,z),down)),'seat'+i)
    assert.ok(!space.clear(x,z))
    const seat=cast(x,.72,z,.45)[0]
    const table=cast(x,.86,z-.48,.15)[0]
    assert.ok(seat&&Math.abs(seat.point.y-.46)<.002,room+' seat '+i)
    assert.ok(table&&Math.abs(table.point.y-.745)<.002,room+' desk '+i)
    assert.equal(cast(x,.64,z-.4,.53).length,0,room+' knee clearance '+i)
    const cam=room==='hall'?v(x+.52,1.76,z+Math.min(2.12,7.65-z)):v(x+(x>0?-1:1),1.68,z+1.08)
    const target=v(x,1.1,z)
    for(let s=0;s<.99;s+=.04){
      const q=cam.clone().lerp(target,s)
      assert.ok(space.clear(q.x,q.z,q.y),room+' camera '+i)
    }
  }
  if(room==='library')for(let i=0;i<4;i++){
    const a=i%2?1:-1,z=i<2?4:1.75
    const origin=v(a*1.05,1.5,z)
    assert.equal(space.near(origin),'shelf'+i)
    assert.equal(space.pick(new T.Ray(origin,v(a,-.1,0).normalize())),'shelf'+i)
    assert.equal(space.pick(new T.Ray(v(a*3.6,1.5,z),v(-a,.29,0).normalize())),'shelf'+i)
    assert.equal(space.pick(new T.Ray(origin,v(a,.55,0).normalize())),'shelf'+i)
  }
  assert.equal(positions.size,n)
  assert.equal(space.seat(n),undefined)
  console.log(room,n,'seat heights, desks, knee clearances, sight lines and picking passed')
}
space.change(null)
assert.ok(outdoor.children.includes(socket)&&outdoor.children.includes(shade))
for(const [i,{x,z}] of benches.entries()){
  assert.equal(space.near({x,z}),'bench'+i)
  assert.equal(space.pick(new T.Ray(v(x,1.8,z),down)),'bench'+i)
}
space.dispose()
assert.equal(outdoor.children.length,2)
console.log(benches.length,'benches, indoor exits and cleanup passed')
