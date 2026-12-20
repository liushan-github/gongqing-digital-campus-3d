// Only the 192 px shadow and planar reflections use these index buffers.
// Share vertex and skinning data with the full-resolution Tripo mesh.
import {NodeIO} from '@gltf-transform/core'
import {ALL_EXTENSIONS} from '@gltf-transform/extensions'
import {MeshoptDecoder,MeshoptEncoder,MeshoptSimplifier} from 'meshoptimizer'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
await Promise.all([MeshoptDecoder.ready,MeshoptEncoder.ready,MeshoptSimplifier.ready])
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder})
for(const role of ['male','female']){
  const path='model/tripo/'+role+'/'
  const mesh=(await io.read(path+'student.glb')).getRoot().listMeshes()[0].listPrimitives()[0]
  const original=Uint32Array.from(mesh.getIndices().getArray())
  const points=mesh.getAttribute('POSITION').getArray()
  const [indices,error]=MeshoptSimplifier.simplify(original,points,3,3*28500,.0025)
  const bytes=MeshoptEncoder.encodeIndexSequence(new Uint8Array(indices.buffer,indices.byteOffset,indices.byteLength),indices.length,4)
  const read=new Uint32Array(indices.length)
  MeshoptDecoder.decodeIndexSequence(new Uint8Array(read.buffer),indices.length,4,bytes)
  assert.deepEqual(read,indices)
  assert.ok(indices.length<original.length*.45&&error<=.0025)
  const header=Buffer.alloc(12)
  for(const [i,n] of [points.length/3,original.length,indices.length].entries())header.writeUInt32LE(n,i*4)
  writeFileSync(path+'reflection.bin',Buffer.concat([header,bytes]))
  console.log(role,original.length/3,'->',indices.length/3,'triangles, normalized error',error,'size',bytes.length)
}
