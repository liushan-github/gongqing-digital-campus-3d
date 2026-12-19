// Exchange the metre-scale site plan, vector artwork and landscape with Blender.
// No UI, data layers, camera plates or student models enter this interchange.
import {build} from 'esbuild'
import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
const out='.dashboard-workflow/blender/'
mkdirSync(out,{recursive:true})
const {outputFiles}=await build({stdin:{contents:`
import * as T from 'three'
import {buildCampus} from './src/campus'
import {facadeMaps} from './src/facades'
const world=new T.Scene()
const site=buildCampus(world,{prepare:m=>m})
const maps=facadeMaps()
const atlas={}
function mapID(t){
 if(!t)return ''
 if(t.name)return t.name
 if(!(t.image instanceof HTMLCanvasElement))return ''
 const id=Object.keys(maps).find(k=>maps[k]===t)||('print'+t.id)
 atlas[id]=t.image.toDataURL()
 return id
}
for(const tex of Object.values(maps))mapID(tex)
const meshes=[],m=new T.Matrix4(),col=new T.Color()
const arr=a=>a?Array.from(a,x=>Math.round(x*1e5)/1e5):[]
world.updateMatrixWorld(true)
world.traverse(o=>{
 if(!o.isMesh||/^lamp:|^panel:(poplar|linden|willow|oak)/.test(o.name))return
 const g=o.geometry,material=o.material,attr=g.attributes
 const item={name:o.name||'Feature',texture:mapID(material.map),
  vertices:arr(attr.position.array),uv:arr(attr.uv?.array),color:arr(attr.color?.array),
  faces:arr(g.index?.array),instances:[]}
 if(o.isInstancedMesh){
  for(let i=0;i<o.count;i++){
   o.getMatrixAt(i,m);o.getColorAt(i,col)
   item.instances.push([arr(m.elements),arr(col.toArray())])
  }
 }else item.instances.push([arr(o.matrixWorld.elements),arr(material.color.toArray())])
 meshes.push(item)
})
window.exchange={atlas,meshes,lamps:site.lamps,trees:site.avenueTrees,solids:site.solids}
`,resolveDir:process.cwd()},write:false,platform:'browser',bundle:true,
 define:{'process.env.NODE_ENV':'"production"'},plugins:[{name:'plan',setup(b){
  b.onResolve({filter:/\/resources$/},()=>({path:'local',namespace:'plan'}))
  b.onResolve({filter:/\?(url|raw)$/},()=>({path:'local',namespace:'plan'}))
  b.onLoad({filter:/.*/,namespace:'plan'},()=>({contents:"export const textureURL=id=>'data:,';export default ''"}))
 }}]})
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage()
 page.on('pageerror',e=>console.error(e.message))
 await page.addScriptTag({content:outputFiles[0].text})
 const {atlas,...site}=await page.evaluate(()=>window.exchange)
 for(const [name,src] of Object.entries(atlas))writeFileSync(out+name+'.png',Buffer.from(src.split(',')[1],'base64'))
 writeFileSync(out+'site.json',JSON.stringify(site))
 console.log(site.trees.length,'trees',site.lamps.length,'lights',site.meshes.length,'sets',Object.keys(atlas).length,'materials')
}finally{await browser.close()}
