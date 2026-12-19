#!/usr/bin/env node
'use strict'

// Offline: node scripts/pack-avatar.cjs source.glb out.glb
// Use project dependencies, or set AVATAR_NODE_MODULES to a trusted node_modules directory.
// Tested with @gltf-transform/{core,extensions,functions} 4.4.2, meshoptimizer 0.24.0,
// sharp 0.34.5, plus draco3dgltf for Draco inputs. No network access or auto-installs.
const fs = require('node:fs')
const path = require('node:path')
const { createRequire } = require('node:module')
const { createHash } = require('node:crypto')
const { strict: assert } = require('node:assert')

const ultra = process.argv[4] === '--ultra'
const target = ultra ? Infinity : 150000
const MiB = 1024 * 1024
const hash = bytes => createHash('sha256').update(bytes).digest('hex')
const moduleDir = process.env.AVATAR_NODE_MODULES
const lib = moduleDir ? createRequire(path.resolve(moduleDir, '..', 'package.json')) : require

// The glTF Transform writer omits near-identity TRS values (within 1e-6).
// Reinsert the original node transforms verbatim. Offsets inside BIN stay unchanged.
function preserveNodeTransforms(original, result) {
  const bytes = Buffer.from(result.buffer, result.byteOffset, result.byteLength)
  const gltf = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)))
  assert.equal(gltf.nodes.length, original.nodes.length)
  gltf.nodes.forEach((node, i) => {
    const old = original.nodes[i]
    assert.equal(node.name || '', old.name || '')
    for (const key of ['translation', 'rotation', 'scale', 'matrix']) node[key] = old[key]
  })
  const json = Buffer.from(JSON.stringify(gltf))
  const size = Math.ceil(json.length / 4) * 4
  const chunk = Buffer.alloc(20 + size, 0x20)
  bytes.copy(chunk, 0, 0, 20)
  chunk.writeUInt32LE(size, 12)
  json.copy(chunk, 20)
  const output = Buffer.concat([chunk, bytes.subarray(20 + bytes.readUInt32LE(12))])
  output.writeUInt32LE(output.length, 8)
  return output
}

// Compare decoded channel bytes, bind matrices, joint order and hierarchy after writing.
// No keyframe resampling, mesh merging, flattening or pose baking.
function rig(root) {
  const nodes = root.listNodes()
  const nodeIndex = new Map(nodes.map((node, i) => [node, i]))
  const data = accessor => accessor && [accessor.getType(), accessor.getComponentType(),
    accessor.getNormalized(), hash(accessor.getArray())]
  return {
    nodes: nodes.map(n => [n.getName(), nodeIndex.get(n.getParentNode()), n.getMatrix(),
      n.getWeights(), root.listSkins().indexOf(n.getSkin())]),
    skins: root.listSkins().map(s => [s.getName(), nodeIndex.get(s.getSkeleton()),
      s.listJoints().map(j => nodeIndex.get(j)), data(s.getInverseBindMatrices())]),
    clips: root.listAnimations().map(a => [a.getName(), a.listChannels().map(c => {
      const sampler = c.getSampler()
      return [nodeIndex.get(c.getTargetNode()), c.getTargetPath(), sampler.getInterpolation(),
        data(sampler.getInput()), data(sampler.getOutput())]
    })])
  }
}

function skinCheck(root) {
  let bound = 0
  for (const n of root.listNodes()) {
    if (!n.getSkin() || !n.getMesh()) continue
    const jointCount = n.getSkin().listJoints().length
    for (const p of n.getMesh().listPrimitives()) {
      const count = p.getAttribute('POSITION').getCount()
      assert(count > 0 && p.getAttribute('JOINTS_0') && p.getAttribute('WEIGHTS_0'),
        'Missing skinned vertices, JOINTS_0 or WEIGHTS_0')
      for (const key of p.listSemantics().filter(k => k.startsWith('JOINTS_'))) {
        const joints = p.getAttribute(key)
        const weights = p.getAttribute(key.replace('JOINTS_', 'WEIGHTS_'))
        assert(joints.getCount() === count && weights?.getCount() === count, 'Skin accessor mismatch')
        for (const i of joints.getArray()) assert(i < jointCount, 'Invalid joint index')
      }
      bound++
    }
  }
  assert(bound, 'Expected a skinned GLB. Rig the character before packing.')
  return bound
}

async function main() {
  const [input, output] = process.argv.slice(2)
  assert((process.argv.length === 4 || (ultra && process.argv.length === 5)) && [input, output].every(x => /\.glb$/i.test(x)),
    'Usage: node scripts/pack-avatar.cjs source.glb out.glb [--ultra]')
  assert(path.resolve(input) !== path.resolve(output), 'Input and output must be different')
  const source = fs.readFileSync(input)
  assert(source.toString('ascii', 0, 4) === 'glTF' && source.readUInt32LE(4) === 2, 'Expected GLB v2')
  const json = JSON.parse(source.subarray(20, 20 + source.readUInt32LE(12)))
  assert(json.skins?.length, 'Expected a skinned GLB. Rig the character before packing.')
  assert(!fs.existsSync(output), 'Choose a new output path to keep the previous model.')
  const { NodeIO, PropertyType } = lib('@gltf-transform/core')
  const { ALL_EXTENSIONS, EXTMeshoptCompression, EXTTextureWebP } = lib('@gltf-transform/extensions')
  const { weld, simplifyPrimitive, getGLPrimitiveCount, reorder, quantize, prune, listTextureSlots } =
    lib('@gltf-transform/functions')
  const { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } = lib('meshoptimizer')
  const sharp = lib('sharp')
  await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready])
  const deps = { 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder }
  if (json.extensionsUsed?.includes('KHR_draco_mesh_compression')) {
    deps['draco3d.decoder'] = await lib('draco3dgltf').createDecoderModule()
  }
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies(deps)
  const doc = await io.readBinary(source)
  const root = doc.getRoot()
  const before = rig(root)
  const skinned = skinCheck(root)
  for (const ext of root.listExtensionsUsed()) {
    if (ext.extensionName === 'KHR_draco_mesh_compression') ext.dispose()
  }
  const triangles = () => root.listMeshes().flatMap(m => m.listPrimitives()).filter(p => p.getMode() >= 4)
  const count = () => triangles().reduce((sum, p) => sum + getGLPrimitiveCount(p), 0)
  const initial = count()
  if (initial > target) {
    await doc.transform(weld({ overwrite: true }))
    // Keep tiny parts (eyes, lashes, accessories) and give the remaining meshes a shared ratio.
    const parts = triangles().sort((a, b) => getGLPrimitiveCount(a) - getGLPrimitiveCount(b))
    let remaining = count(), budget = target
    for (const p of parts) {
      const size = getGLPrimitiveCount(p)
      const keep = Math.min(size, Math.max(256, Math.round(size * budget / remaining)))
      if (keep < size) simplifyPrimitive(p, { simplifier: MeshoptSimplifier, ratio: keep / size, error: 0.002 })
      remaining -= size
      budget -= getGLPrimitiveCount(p)
    }
  }
  if(ultra){
    const {unweld,tangents}=lib('@gltf-transform/functions')
    const mikk=await import('three/addons/libs/mikktspace.module.js')
    await mikk.ready
    for(const part of triangles())part.getAttribute('TANGENT')?.dispose()
    await doc.transform(unweld(),tangents({ generateTangents:mikk.generateTangents }),weld())
    const {Vector3}=lib('three')
    const t=new Vector3(),n=new Vector3()
    for(const part of triangles()){
      const a=part.getAttribute('TANGENT').getArray()
      const b=part.getAttribute('NORMAL').getArray()
      for(let i=0;i<a.length/4;i++){
        t.fromArray(a,4*i)
        n.fromArray(b,3*i).normalize()
        t.addScaledVector(n,-t.dot(n))
        if(!(t.lengthSq()>1e-8)){
          if(Math.abs(n.x)>.86)t.set(0,1,0)
          else t.set(1,0,0)
          t.cross(n)
        }
        t.normalize().toArray(a,4*i)
      }
      assert(a.every(Number.isFinite))
    }
  }
  // Restrict quantization to shading data. POSITION would rewrite inverse bind matrices.
  // Meshopt's unfiltered mode preserves the original animation samples and skin weights.
  await doc.transform(reorder({ encoder: MeshoptEncoder, target: 'size', cleanup: false }),
    quantize({ pattern: /^(NORMAL|TANGENT|TEXCOORD_\d+)$/, patternTargets: /(?!)/,
      quantizeNormal: 12, quantizeTexcoord: 16, normalizeWeights: false, cleanup: false }),
    prune({ propertyTypes: [PropertyType.ACCESSOR], keepAttributes: true, keepIndices: true }))
  doc.createExtension(EXTMeshoptCompression).setRequired(true)
    .setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE })

  const images = root.listTextures().map(texture => {
    const slots = listTextureSlots(texture)
    const color = slots.some(s => /baseColor|diffuse|emissive/i.test(s))
    return { texture, color, bytes: texture.getImage(), type: texture.getMimeType() }
  })
  // Encode each pass from the original. Budget reductions affect packed maps before face color.
  // Keep KTX2 as-is. For opaque normal and ORM images use 4:4:4 to preserve independent channels.
  let result=ultra ? await io.writeBinary(doc) : null
  for (const [colorSize, mapSize, quality] of (ultra ? [] : [[4096, 2048, 94], [3072, 1536, 92], [2048, 1024, 90]])) {
    for (const { texture, color, bytes, type } of images) {
      if (!['image/png', 'image/jpeg', 'image/webp'].includes(type)) continue
      const size = color ? colorSize : mapSize
      const image = sharp(bytes)
      const meta = await image.metadata()
      const scaled = image.resize(size, size, { fit: 'inside', withoutEnlargement: true })
      const webp = color || meta.hasAlpha
      const buffer = webp
        ? await scaled.webp({ quality, alphaQuality: 100, effort: 4, smartSubsample: true }).toBuffer()
        : await scaled.jpeg({ quality: 95, chromaSubsampling: '4:4:4' }).toBuffer()
      if (buffer.length >= bytes.length && Math.max(meta.width, meta.height) <= size) {
        texture.setImage(bytes).setMimeType(type)
      } else {
        texture.setImage(buffer).setMimeType(webp ? 'image/webp' : 'image/jpeg')
      }
    }
    const webp = doc.createExtension(EXTTextureWebP)
    if (images.some(t => t.texture.getMimeType() === 'image/webp')) webp.setRequired(true)
    else webp.dispose()
    const candidate = await io.writeBinary(doc)
    if (!result || candidate.byteLength < result.byteLength) result = candidate
    if (result.byteLength <= 8 * MiB || (colorSize === 3072 && result.byteLength <= 14 * MiB)) break
  }
  result = preserveNodeTransforms(json, result)
  // Verify using the exact decoder bundled by the dashboard.
  const { MeshoptDecoder: decoder } = await import('three/examples/jsm/libs/meshopt_decoder.module.js')
  await decoder.ready
  const check = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': decoder })
  const packed = (await check.readBinary(result)).getRoot()
  assert.deepEqual(rig(packed), before, 'Rig, bind matrices, initial transforms or animation samples changed')
  assert.equal(skinCheck(packed), skinned, 'Skinned primitive count changed')
  assert.equal(packed.listTextures().length, images.length, 'Texture count changed')
  const report = { inputBytes: source.length, outputBytes: result.byteLength,
    inputTriangles: initial, triangles: count(), bones: root.listSkins().map(s => s.listJoints().length),
    animations: root.listAnimations().map(a => a.getName()), textures: packed.listTextures().map(t =>
      [t.getMimeType(), t.getSize(), listTextureSlots(t)]), sha256: hash(result) }
  console.log(JSON.stringify(report, null, 2))
  if(ultra){
    assert.equal(initial,count())
    assert.deepEqual(packed.listTextures().map(t=>hash(t.getImage())).sort(),images.map(i=>hash(i.bytes)).sort())
    assert(packed.listMeshes().every(m=>m.listPrimitives().every(p=>p.getAttribute('TANGENT')?.getType()==='VEC4')))
  } else assert(result.byteLength <= 14 * MiB, 'Over 14 MiB. Review geometry seams and texture slots before further reduction.')
  fs.mkdirSync(path.dirname(output), { recursive: true })
  fs.writeFileSync(output, result, { flag: 'wx' })
}

module.exports = { rig, preserveNodeTransforms }

if (require.main === module) main().catch(error => {
  if (error.code === 'MODULE_NOT_FOUND') console.error('Set AVATAR_NODE_MODULES to your offline node_modules folder.')
  console.error(error.message)
  process.exitCode = 1
})
