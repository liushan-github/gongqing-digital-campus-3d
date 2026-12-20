import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import ts from 'typescript'

// Run the actual cloth integrator and its production camera-clearance limits.
const modules=new Map()
function load(name){
  if(modules.has(name))return modules.get(name)
  const source=readFileSync(new URL('../src/'+name+'.ts',import.meta.url),'utf8')
  const {outputText}=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}})
  const exports={}
  new Function('require','exports',outputText)(load,exports)
  modules.set(name,exports)
  return exports
}
const {createFlagCloth,cols,rows}=load('./flagCloth')
const {field,flagBounds}=load('./nationalFlag')
const stride=3*(cols+1),dx=field.width/cols,dy=field.height/rows
const {abs,min,max,sqrt}=Math

// Pause through a weather change long after scene start. A speed multiplied
// by the full scene clock would cause a discontinuity on the first new frame.
const cloth=createFlagCloth()
cloth.update(0,.18)
cloth.update(600,.18)
const previous={...cloth.state},saved=cloth.positions.slice()
assert.equal(cloth.update(600,1),false)
assert.deepEqual(cloth.positions,saved)
assert.deepEqual(cloth.state,previous)
cloth.update(600.001,1)
assert.ok(cloth.state.wind>.18&&cloth.state.wind<.2)
assert.ok(cloth.state.phase>previous.phase&&cloth.state.phase-previous.phase<.01)
assert.ok(cloth.positions.every((value,k)=>abs(value-saved[k])<.01))
cloth.update(603,1)
assert.ok(abs(1-cloth.state.wind)<.001)

// XY projection of each actual PlaneGeometry triangle relative to rest area.
// A negative determinant would reverse its facing as seen from the front.
function facing(p,a,b,c){
  return ((p[b]-p[a])*(p[c+1]-p[a+1])-(p[c]-p[a])*(p[b+1]-p[a+1]))/(dx*dy)
}
function sample(wind){
  const {positions:p,normals:n,curvature,state,update}=createFlagCloth()
  const frames=240
  let power=0,mean=0,lowest=1,stretch=0,maxZ=0,normalError=0,lengthError=0
  for(let f=0;f<frames;f++){
    update(f/8,wind)
    assert.equal(state.tip,p.at(-1))
    mean+=state.tip
    power+=state.tip**2
    if(f%3)continue // Inspect the entire mesh at 80 poses per wind speed.
    for(let j=0;j<=rows;j++){
      const first=j*stride
      assert.ok(abs(p[first]+field.width/2)<1e-6&&abs(p[first+1]-field.height/2+j*dy)<1e-6&&p[first+2]===0,'fixed hoist')
      for(let i=0;i<=cols;i++){
        const k=first+3*i,x=p[k],y=p[k+1],z=p[k+2]
        assert.ok(abs(x)<=field.width/2+1e-6&&y<=field.height/2+flagBounds.rise&&y>=-field.height/2-flagBounds.drop,'camera bounds')
        maxZ=max(maxZ,abs(z))
        normalError=max(normalError,abs(n[k]**2+n[k+1]**2+n[k+2]**2-1))
        assert.ok(n[k+2]>0&&Number.isFinite(curvature[k/3]),'normal or curvature')
        if(i<cols){
          const len=sqrt((p[k+3]-x)**2+(p[k+4]-y)**2+(p[k+5]-z)**2)
          lengthError=max(lengthError,abs(len-dx))
        }
        if(j<rows){
          const b=k+stride
          const len=sqrt((p[b]-x)**2+(p[b+1]-y)**2+(p[b+2]-z)**2)
          stretch+=(len/dy-1)**2
          if(i<cols)lowest=min(lowest,facing(p,k,b,k+3),facing(p,b,b+3,k+3))
        }
      }
    }
  }
  const strain=sqrt(stretch/(frames/3*rows*(cols+1)))
  assert.ok(lengthError<1e-6&&strain<.06,'cloth stretch')
  assert.ok(maxZ<flagBounds.sway&&normalError<1e-5&&lowest>.05,'sweep, normal or triangle facing')
  const rms=sqrt(power/frames),swing=sqrt(max(0,power/frames-(mean/frames)**2))
  console.log('wind',wind,'tip RMS (m)',rms.toFixed(4),'vertical RMS strain',strain.toFixed(4),'min facing',lowest.toFixed(3))
  return {rms,swing,phase:state.phase}
}
const still=sample(0),mist=sample(.18),clear=sample(.32),cloud=sample(.55),snow=sample(.6),rain=sample(1)
assert.ok(still.swing<1e-6,'still air should not flap')
// Check both total displacement and variation with the steady lean removed.
for(const key of ['rms','swing','phase']){
  assert.ok(still[key]<mist[key]&&mist[key]<clear[key],key)
  for(const mid of [cloud,snow])assert.ok(clear[key]<mid[key]&&mid[key]<rain[key],key)
}
console.log('通过 · 暂停、变风连续性、固定边、布长、碰撞范围、法线、三角形朝向与六档风力')
