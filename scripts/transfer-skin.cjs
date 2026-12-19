#!/usr/bin/env node
'use strict'

// node scripts/transfer-skin.cjs rig.glb detail-150k.glb out.glb [--normal-from original.glb]
// Offline dependencies: three r180 plus @gltf-transform/{core,extensions,functions} 4.4.2
// and meshoptimizer. AVATAR_NODE_MODULES works as in pack-avatar.cjs.
const fs = require('node:fs')
const { rig, preserveNodeTransforms } = require('./pack-avatar.cjs')
const path = require('node:path')
const { createRequire } = require('node:module')
const { createHash } = require('node:crypto')
const { strict: assert } = require('node:assert')
const { Vector3, Box3, Matrix4, Triangle } = require('three')
const lib = process.env.AVATAR_NODE_MODULES
  ? createRequire(path.resolve(process.env.AVATAR_NODE_MODULES, '..', 'package.json')) : require
const hash = bytes => createHash('sha256').update(bytes).digest('hex')

function header(bytes) {
  assert(bytes.toString('ascii', 0, 4) === 'glTF' && bytes.readUInt32LE(4) === 2, 'Expected GLB v2')
  return JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)))
}

// Read only the referenced image bytes, without decoding the multi-million-face original.
function useOriginalNormal(file, material) {
  const bytes = fs.readFileSync(file)
  const gltf = header(bytes)
  const start = 28 + bytes.readUInt32LE(12)
  const image = slot => {
    const img = gltf.images[gltf.textures[slot.index].source]
    const view = gltf.bufferViews[img.bufferView]
    assert(view.buffer === 0 && start + (view.byteOffset || 0) + view.byteLength <= bytes.length)
    const offset = start + (view.byteOffset || 0)
    return { img, data: bytes.subarray(offset, offset + view.byteLength) }
  }
  const [source] = gltf.materials
  const pbr = source.pbrMetallicRoughness
  assert(hash(image(pbr.baseColorTexture).data) === hash(material.getBaseColorTexture().getImage())
    && hash(image(pbr.metallicRoughnessTexture).data) === hash(material.getMetallicRoughnessTexture().getImage()),
  'Original and detail texture sets differ. Check --normal-from.')
  const { img, data } = image(source.normalTexture)
  assert(img.mimeType === 'image/png', 'Expected the original lossless normal texture')
  const tex = material.getNormalTexture()
  const size = tex.getSize()
  tex.setImage(data).setMimeType(img.mimeType).setName(img.name || 'normal')
  assert.deepEqual(tex.getSize(), size, 'Normal map dimensions differ')
}

// Index triangles in the unposed POSITION coordinate system of the source skin.
// No scene node transform or current pose may be baked into bind-space positions.
function surface(primitive) {
  const pos = primitive.getAttribute('POSITION')
  const vertices = Array.from({ length: pos.getCount() }, (_, i) => new Vector3().fromArray(pos.getElement(i, [])))
  const indices = primitive.getIndices()?.getArray()
  const faces = []
  for (let i = 0; i < (indices?.length ?? vertices.length); i += 3) {
    const ids = [0, 1, 2].map(k => indices ? indices[i + k] : i + k)
    const tri = new Triangle(...ids.map(j => vertices[j]))
    if (tri.getArea() > 0) faces.push({ ids, tri, center: tri.getMidpoint(new Vector3()) })
  }
  assert(faces.length, 'Empty source geometry')
  function build(list) {
    const box = new Box3()
    for (const { tri } of list) box.expandByPoint(tri.a).expandByPoint(tri.b).expandByPoint(tri.c)
    if (list.length <= 12) return { box, list }
    const size = box.getSize(new Vector3())
    const axis = size.x > size.y ? (size.x > size.z ? 'x' : 'z') : (size.y > size.z ? 'y' : 'z')
    list.sort((a, b) => a.center[axis] - b.center[axis])
    const mid = list.length >> 1
    return { box, a: build(list.slice(0, mid)), b: build(list.slice(mid)) }
  }
  const tree = build(faces)
  const tmp = new Vector3()
  const hit = { point: new Vector3(), distance: Infinity, face: null }
  function visit(node, p) {
    if (node.list) {
      for (const face of node.list) {
        const d = face.tri.closestPointToPoint(p, tmp).distanceTo(p)
        if (d < hit.distance) {
          hit.face = face
          hit.distance = d
          hit.point.copy(tmp)
        }
      }
      return
    }
    const da = node.a.box.distanceToPoint(p), db = node.b.box.distanceToPoint(p)
    if (Math.min(da, db) < hit.distance) visit(da <= db ? node.a : node.b, p)
    if (Math.max(da, db) < hit.distance) visit(da <= db ? node.b : node.a, p)
  }
  return { box: tree.box, nearest(p) {
    hit.distance = Infinity
    visit(tree, p)
    return hit
  } }
}

// Map the three distinct human body extents to each other. Score all four proper
// rotations, including Y-up/Z-up exports. Never reflect the body or warp its proportions.
function align(pos, source) {
  const box = new Box3(new Vector3().fromArray(pos.getMin([])), new Vector3().fromArray(pos.getMax([])))
  const dims = b => {
    const size = b.getSize(new Vector3()).toArray()
    return [0, 1, 2].sort((a, b) => size[b] - size[a]).map(i => ({ axis: i, length: size[i] }))
  }
  const from = dims(box), to = dims(source.box)
  const height = to[0].length
  const scale = height / from[0].length
  const error = Math.max(...to.map((d, i) => Math.abs(d.length - from[i].length * scale))) / height
  assert(error < 0.025, 'Bind pose or body proportions differ. Extent error / height = ' + error)
  const candidates = []
  const p = new Vector3()
  for (let mask = 0; mask < 8; mask++) {
    const rotation = new Matrix4().makeScale(0, 0, 0)
    from.forEach((d, i) => { rotation.elements[4 * d.axis + to[i].axis] = (mask & (1 << i)) ? -1 : 1 })
    if (rotation.determinant() < 0) continue
    const unit = 10 ** Math.round(Math.log10(scale))
    const choices = Math.abs(scale / unit - 1) < 0.001 ? [unit, scale] : [scale]
    for (const s of new Set(choices)) {
      const matrix = rotation.clone().scale(new Vector3(s, s, s))
      const offset = source.box.getCenter(new Vector3()).sub(box.getCenter(new Vector3()).applyMatrix4(matrix))
      const shifts = [offset]
      if (offset.length() < 0.001 * height && offset.length() > 0) shifts.push(new Vector3())
      for (const shift of shifts) {
        matrix.setPosition(shift)
        let sum = 0, count = 0
        for (let i = 0; i < pos.getCount(); i += Math.max(1, Math.floor(pos.getCount() / 1536))) {
          const hit = source.nearest(p.fromArray(pos.getElement(i, [])).applyMatrix4(matrix))
          sum += hit.distance ** 2
          count++
        }
        candidates.push({ matrix: matrix.clone(), height, rms: Math.sqrt(sum / count) / height })
      }
    }
  }
  const best = candidates.sort((a, b) => a.rms - b.rms)[0]
  assert(best.rms < 0.003, 'Models do not align. Sample RMS / height = ' + best.rms)
  return best
}

function transfer(doc, source, prim, count, surfaceIndex, height, neutral) {
  const attrs = source.listSemantics().filter(k => k.startsWith('JOINTS_')).map(key => ({
    joints: source.getAttribute(key), weights: source.getAttribute(key.replace('JOINTS_', 'WEIGHTS_'))
  }))
  assert(attrs.length && attrs.every(a => a.weights && !a.joints.getNormalized()), 'Missing skin attributes')
  const pos = prim.getAttribute('POSITION')
  const n = pos.getCount()
  const joints = new Uint16Array(4 * n), weights = new Float32Array(4 * n)
  const distances = new Float64Array(n)
  const p = new Vector3(), bary = new Vector3(), ji = [], wi = []
  const sums = new Map()
  let squared = 0, discarded = 0
  for (let i = 0; i < n; i++) {
    const hit = surfaceIndex.nearest(p.fromArray(pos.getElement(i, [])))
    distances[i] = hit.distance / height
    squared += distances[i] ** 2
    assert(hit.face.tri.getBarycoord(hit.point, bary), 'Degenerate source triangle')
    sums.clear()
    for (let c = 0; c < 3; c++) {
      const index = hit.face.ids[c]
      for (const attr of attrs) {
        attr.joints.getElement(index, ji)
        attr.weights.getElement(index, wi)
        for (let k = 0; k < 4; k++) {
          const w = bary.getComponent(c) * wi[k]
          if (w <= 0) continue
          assert(ji[k] < count && Number.isFinite(w), 'Invalid source joint or weight')
          sums.set(ji[k], (sums.get(ji[k]) || 0) + w)
        }
      }
    }
    // Three.js uses four influences. Merge identical joints before selecting the top four.
    const ranked = [...sums].sort((a, b) => b[1] - a[1])
    const total = ranked.slice(0, 4).reduce((sum, item) => sum + item[1], 0)
    assert(total > 0, 'Unweighted vertex at ' + i)
    for (let k = 0; k < ranked.length; k++) {
      if (k >= 4) discarded += ranked[k][1]
      else {
        joints[i * 4 + k] = ranked[k][0]
        weights[i * 4 + k] = ranked[k][1] / total
      }
    }
  }
  // Tripo may assign isolated vertices to a stationary helper outside Hips.
  // Replace only those influences. Fully unbound vertices inherit a local
  // value on the same connected surface, including coincident UV seam points.
  let repaired=0
  if(neutral>=0){
    const bad=new Set()
    for(let i=0;i<n;i++)for(let a=4*i;a<4*i+4;a++){
      if(joints[a]===neutral&&weights[a]>0){bad.add(i);break}
    }
    repaired=bad.size
    const ix=prim.getIndices().getArray(), adj=new Map()
    for(const i of bad)adj.set(i,new Set())
    for(let a=0;a<ix.length;a+=3){
      const tri=[ix[a],ix[a+1],ix[a+2]]
      for(const i of tri)if(bad.has(i))for(const j of tri)if(i!==j)adj.get(i).add(j)
    }
    while(bad.size){
      const work=[]
      for(const i of bad){
        sums.clear()
        const use=(j,w)=>{for(let m=4*j;m<4*j+4;m++)if(joints[m]!==neutral&&weights[m]>0)
          sums.set(joints[m],(sums.get(joints[m])||0)+w*weights[m])}
        use(i,1)
        if(!sums.size){
          p.fromArray(pos.getElement(i,[]))
          for(const j of adj.get(i))if(!bad.has(j)){
            const len=p.distanceTo(new Vector3().fromArray(pos.getElement(j,[])))
            use(j,1/Math.max(1e-6,len))
          }
        }
        if(!sums.size)continue
        const top=[...sums].sort((a,b)=>b[1]-a[1]).slice(0,4)
        const total=top.reduce((s,e)=>s+e[1],0)
        for(let k=0;k<4;k++){
          joints[4*i+k]=top[k]?.[0]??0
          weights[4*i+k]=(top[k]?.[1]??0)/total
        }
        work.push(i)
      }
      assert(work.length,'Unbound mesh island requires manual inspection')
      for(const i of work)bad.delete(i)
    }
  }
  distances.sort()
  const metrics = { rms: Math.sqrt(squared / n), p99: distances[Math.floor(0.99 * n)], max: distances[n - 1] }
  assert(metrics.rms < 0.003 && metrics.p99 < 0.012 && metrics.max < 0.03,
    'Excessive surface distance / height ' + JSON.stringify(metrics))
  const accessor = data => doc.createAccessor().setType('VEC4').setArray(data).setBuffer(pos.getBuffer())
  prim.setAttribute('JOINTS_0', accessor(joints)).setAttribute('WEIGHTS_0', accessor(weights))
  return { vertices: n, stationaryHelperVerticesRepaired:repaired, distanceOverHeight: metrics, meanDiscardedWeight: discarded / n }
}

async function main() {
  const [rigFile, detailFile, output, option, original] = process.argv.slice(2)
  assert((process.argv.length === 5 || (process.argv.length === 7 && option === '--normal-from'))
    && [rigFile, detailFile, output].every(f => /\.glb$/i.test(f)),
  'Usage: node scripts/transfer-skin.cjs rig.glb detail-150k.glb out.glb [--normal-from original.glb]')
  assert(!fs.existsSync(output), 'Choose a new output path')
  const { NodeIO, PropertyType } = lib('@gltf-transform/core')
  const { ALL_EXTENSIONS } = lib('@gltf-transform/extensions')
  const { transformPrimitive, copyToDocument, prune, unpartition } = lib('@gltf-transform/functions')
  const { MeshoptDecoder } = lib('meshoptimizer')
  await MeshoptDecoder.ready
  const inputs = [rigFile, detailFile].map(f => fs.readFileSync(f))
  const deps = { 'meshopt.decoder': MeshoptDecoder }
  if (inputs.some(b => header(b).extensionsUsed?.includes('KHR_draco_mesh_compression'))) {
    deps['draco3d.decoder'] = await lib('draco3dgltf').createDecoderModule()
  }
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies(deps)
  const [doc, detail] = await Promise.all(inputs.map(b => io.readBinary(b)))
  const root = doc.getRoot()
  const nodes = root.listNodes().filter(n => n.getMesh())
  assert(nodes.length === 1 && nodes[0].getSkin() && root.listSkins().length === 1, 'Expected one skinned character')
  const node = nodes[0]
  const mesh = detail.getRoot().listMeshes()[0]
  assert(mesh && detail.getRoot().listMeshes().length === 1, 'Expected one detail mesh')
  for (const m of [node.getMesh(), mesh]) {
    const parts = m.listPrimitives()
    assert(parts.length === 1 && parts[0].getMode() === 4 && !parts[0].listTargets().length,
      'Expected one triangle primitive without morph targets')
  }
  const source = node.getMesh().listPrimitives()[0], target = mesh.listPrimitives()[0]
  assert(target.getAttribute('POSITION').getArray() instanceof Float32Array, 'Expected float detail geometry')
  if (original) useOriginalNormal(original, target.getMaterial())
  const textureHashes = r => r.listTextures().map(t => hash(t.getImage())).sort()
  const images = textureHashes(detail.getRoot())
  const before = rig(root)
  const bones = node.getSkin().listJoints().length
  const index = surface(source)
  const { matrix, height } = align(target.getAttribute('POSITION'), index)
  if (!matrix.equals(new Matrix4())) transformPrimitive(target, matrix.toArray())
  const neutral=node.getSkin().listJoints().findIndex(x=>x.getName()==='neutral_bone')
  const report = transfer(detail, source, target, bones, index, height, neutral)
  for (const ext of root.listExtensionsUsed()) {
    if (['KHR_draco_mesh_compression', 'EXT_meshopt_compression'].includes(ext.extensionName)) ext.dispose()
  }
  node.setMesh(copyToDocument(doc, detail, [mesh]).get(mesh))
  await doc.transform(prune({ propertyTypes: [PropertyType.MESH, PropertyType.PRIMITIVE,
    PropertyType.MATERIAL, PropertyType.TEXTURE, PropertyType.ACCESSOR], keepAttributes: true,
    keepIndices: true, keepSolidTextures: true }), unpartition())
  const bytes = preserveNodeTransforms(header(inputs[0]), await io.writeBinary(doc))
  const checked = (await io.readBinary(bytes)).getRoot()
  assert.deepEqual(rig(checked), before, 'Changed skeleton, bind matrices, initial pose or animations')
  assert.deepEqual(textureHashes(checked), images, 'Changed detail textures')
  const part = checked.listNodes().find(n => n.getSkin()).getMesh().listPrimitives()[0]
  for (const attr of target.listSemantics()) {
    assert.equal(hash(part.getAttribute(attr).getArray()), hash(target.getAttribute(attr).getArray()), attr + ' changed')
  }
  fs.mkdirSync(path.dirname(output), { recursive: true })
  fs.writeFileSync(output, bytes, { flag: 'wx' })
  console.log(JSON.stringify({ output, bytes: bytes.length, bones, animations: before.clips.map(c => c[0]),
    triangles: (part.getIndices()?.getCount() ?? report.vertices) / 3, bindTransform: matrix.toArray(),
    textures: checked.listTextures().map(t => [t.getMimeType(), t.getSize()]), ...report }, null, 2))
}

main().catch(error => {
  if (error.code === 'MODULE_NOT_FOUND') console.error('Set AVATAR_NODE_MODULES to your offline node_modules folder.')
  console.error(error.message)
  process.exitCode = 1
})
