// node scripts/blender/decode-trees.mjs [output-directory]
// Keep the compact runtime GLBs intact. Blender receives plain glTF 2.0,
// with float attributes and embedded RGBA PNGs, including foliage cutouts.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {dirname,join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {compileFunction} from 'node:vm'
import {NodeIO} from '@gltf-transform/core'
import {ALL_EXTENSIONS} from '@gltf-transform/extensions'
import {MeshoptDecoder} from 'meshoptimizer'
import sharp from 'sharp'

const root=fileURLToPath(new URL('../../',import.meta.url))
const input=join(root,'model/environment')
const output=resolve(process.argv[2]||join(root,'qa/blender/trees'))
assert.notEqual(output,input,'Choose a separate output directory')
await mkdir(output,{recursive:true})
const sources=JSON.parse(await readFile(join(input,'sources.json'),'utf8')).assets
const sha=data=>createHash('sha256').update(data).digest('hex')

// Three ships a UMD Basis wrapper in an ES module package. Give the installed
// wrapper its Node bindings explicitly and load only its bundled local WASM.
async function loadBasis(){
  const js=fileURLToPath(import.meta.resolve('three/addons/libs/basis/basis_transcoder.js'))
  const source=await readFile(js,'utf8')
  const factory=compileFunction(source+'\nreturn BASIS;',['__dirname','__filename','require'])
  const init=factory(dirname(js),js,createRequire(js))
  const basis=await init({wasmBinary:await readFile(join(dirname(js),'basis_transcoder.wasm'))})
  basis.initializeBasis()
  return basis
}

const basis=await loadBasis()
await MeshoptDecoder.ready
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder})
const plain=new NodeIO()

async function decodeTexture(texture){
  assert.equal(texture.getMimeType(),'image/ktx2')
  const ktx=new basis.KTX2File(texture.getImage())
  try{
    assert(ktx.isValid()&&ktx.getFaces()===1&&ktx.getLayers()<=1,texture.getName())
    assert(ktx.startTranscoding(),texture.getName())
    const width=ktx.getWidth(),height=ktx.getHeight(),rgba32=13
    const pixels=new Uint8Array(ktx.getImageTranscodedSizeInBytes(0,0,0,rgba32))
    assert.equal(pixels.length,width*height*4)
    assert(ktx.transcodeImage(pixels,0,0,0,rgba32,0,-1,-1),texture.getName())
    const png=await sharp(pixels,{raw:{width,height,channels:4}}).png().toBuffer()
    texture.setImage(png).setMimeType('image/png').setURI('')
  }finally{
    ktx.close()
    ktx.delete()
  }
}

function triangleCount(doc){
  return doc.getRoot().listMeshes().flatMap(mesh=>mesh.listPrimitives())
    .reduce((sum,p)=>sum+p.getIndices().getCount()/3,0)
}

for(const name of ['ginkgo-tree-lod2.glb','plane-tree-lod2.glb','sugar-maple-lod2.glb']){
  const record=sources.find(item=>item.path===name)
  const source=await readFile(join(input,name))
  assert.equal(sha(source),record.sha256,name)
  const doc=await io.readBinary(source)
  const tree=doc.getRoot()
  // Accessor.getElement expands normalized integers. Leave index buffers
  // untouched and expand each shared vertex attribute only once.
  for(const mesh of tree.listMeshes())for(const prim of mesh.listPrimitives()){
    for(const attr of prim.listAttributes()){
      if(attr.getArray() instanceof Float32Array)continue
      const size=attr.getElementSize(),data=new Float32Array(attr.getCount()*size),tmp=[]
      for(let i=0;i<attr.getCount();i++)data.set(attr.getElement(i,tmp),i*size)
      attr.setArray(data).setNormalized(false)
    }
  }
  for(const texture of tree.listTextures())await decodeTexture(texture)
  // The original bark and leaf specular scalar is retained as a custom
  // material property for renderers importing core glTF only.
  for(const material of tree.listMaterials()){
    const spec=material.getExtension('KHR_materials_specular')
    if(spec)material.setExtras({...material.getExtras(),specularFactor:spec.getSpecularFactor()})
  }
  for(const ext of tree.listExtensionsUsed())doc.disposeExtension(ext.extensionName)
  const bytes=await plain.writeBinary(doc)
  const file=join(output,name)
  try{
    await writeFile(file,bytes,{flag:'wx'})
  }catch(error){
    if(error.code!=='EEXIST')throw error
    assert.equal(sha(await readFile(file)),sha(bytes),'Different file exists, use a new output directory')
  }
  const saved=await readFile(file)
  const {json}=await plain.binaryToJSON(saved)
  assert(!json.extensionsUsed?.length&&!json.extensionsRequired?.length)
  assert(json.images.every(image=>image.mimeType==='image/png'&&image.bufferView!==undefined))
  const verify=await plain.readBinary(saved)
  assert.equal(triangleCount(verify),record.triangles)
  assert.equal(verify.getRoot().listNodes().length,tree.listNodes().length)
  const cutouts=verify.getRoot().listMaterials().filter(m=>m.getAlphaMode()==='MASK')
  assert(cutouts.length,'Missing foliage')
  for(const material of cutouts){
    const stats=await sharp(material.getBaseColorTexture().getImage()).stats()
    const alpha=stats.channels[3]
    assert(alpha&&alpha.min<128&&alpha.max>=128,'Missing leaf alpha')
  }
  console.log(JSON.stringify({name,triangles:record.triangles,png:json.images.length,cutouts:cutouts.length,bytes:saved.length,sha256:sha(saved)}))
}
