// Build a new skinnable mesh from the original Tripo Ultra rather than subdividing
// the mobile mesh. Preserve atlas seams and untouched PBR images. The original
// invalid tangent VEC3 is replaced with glTF VEC4 during skin packing.
import {NodeIO} from '@gltf-transform/core'
import {MeshoptSimplifier} from 'meshoptimizer'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
const [source,output]=process.argv.slice(2)
assert(source && output && !existsSync(output))
await MeshoptSimplifier.ready
const io=new NodeIO()
const doc=await io.read(source)
const mesh=doc.getRoot().listMeshes()[0].listPrimitives()[0]
const pos=mesh.getAttribute('POSITION').getArray()
const normals=mesh.getAttribute('NORMAL').getArray()
const idx=mesh.getIndices().getArray()
const preserve=new Uint8Array(pos.length/3)
let fixed=0
for(let i=0;i<preserve.length;i++){
  const [x,y,z]=[pos[3*i],pos[3*i+1],pos[3*i+2]]
  const face=y>.865&&Math.abs(x)<.055&&z>.012
  const hands=y>.365&&y<.546&&Math.abs(x)>.139
  const shoe=y<.059
  const weight=face?.18:hands?.053:shoe?.012:0
  const key=Math.imul(Math.floor(x*1e5),19349663)^Math.imul(Math.floor(y*1e5),73856093)^Math.imul(Math.floor(z*1e5),83492791)
  if((key&65535)<weight*65536){preserve[i]=1;fixed++}
}
const target=source.includes('female')?369000:363000
const [kept,error]=MeshoptSimplifier.simplifyWithAttributes(idx,pos,3,normals,3,[.0014,.0014,.0014],preserve,3*target,.00135)
const [remap,n]=MeshoptSimplifier.compactMesh(kept)
console.log({triangles:kept.length/3,error,fixed,n})
assert(kept.length<3*650000 && kept.length>3*280000)
for(const attr of mesh.listAttributes()){
  const old=attr.getArray(),width=attr.getElementSize(),next=new old.constructor(width*n)
  for(let i=0;i<remap.length;i++)if(remap[i]<n){
    const base=remap[i]*width
    for(let j=0;j<width;j++)next[base+j]=old[i*width+j]
  }
  attr.setArray(next)
}
mesh.getIndices().setArray(kept)
await io.write(output,doc)
