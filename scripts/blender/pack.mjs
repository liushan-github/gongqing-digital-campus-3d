// Merge equal material passes offline and preserve the baked ambient colours.
import {NodeIO} from '@gltf-transform/core'
import {ALL_EXTENSIONS} from '@gltf-transform/extensions'
import {flatten,join,prune,weld,meshopt} from '@gltf-transform/functions'
import {MeshoptEncoder,MeshoptDecoder} from 'meshoptimizer'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
await Promise.all([MeshoptEncoder.ready,MeshoptDecoder.ready])
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder})
const src='.dashboard-workflow/blender/',out='model/blender/campus.glb'
const doc=await io.read(src+'structure.glb')
const tris=d=>d.getRoot().listMeshes().flatMap(m=>m.listPrimitives()).reduce((n,p)=>n+p.getIndices().getCount()/3,0)
const count=tris(doc)
await doc.transform(flatten(),join({keepNamed:false}),weld(),prune({keepAttributes:true}),meshopt({encoder:MeshoptEncoder,level:'medium',quantizePosition:16,quantizeNormal:10,quantizeTexcoord:13}))
await io.write(out,doc)
const copy=await io.read(out)
const batches=copy.getRoot().listMeshes().flatMap(m=>m.listPrimitives())
assert.equal(tris(copy),count)
assert.ok(batches.every(p=>p.getAttribute('COLOR_0')&&p.getAttribute('NORMAL')))
assert.ok(batches.filter(p=>p.getMaterial().getName().startsWith('glass')).every(p=>p.getAttribute('TEXCOORD_0')))
const report=JSON.parse(readFileSync(src+'build.json'))
const digest=path=>createHash('sha256').update(readFileSync(path)).digest('hex')
report.footprints=JSON.parse(readFileSync(src+'footprints.json'))
report.source=JSON.parse(readFileSync(src+'check.json'))
assert.equal(report.source.sha256,digest('model/blender/campus.blend'))
report.source.scripts=Object.fromEntries(['run.py','footprints.mjs','build.py','export.py','landscape.py','site_import.py','check.py','site.mjs','pack.mjs','forest.py','decode-trees.mjs'].map(f=>[f,digest('scripts/blender/'+f)]))
report.runtime={path:out,bytes:readFileSync(out).length,sha256:createHash('sha256').update(readFileSync(out)).digest('hex'),triangles:count,primitives:batches.length,materials:copy.getRoot().listMaterials().map(m=>m.getName())}
console.log(count,batches.length,report.runtime.bytes)
writeFileSync('qa/blender.json',JSON.stringify(report,null,2)+'\n')

