import {chromium} from 'playwright'
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const source=process.argv[2]||'dist/index.html'
const browser=await chromium.launch({channel:process.env.QA_BROWSER||'chromium',args:['--enable-webgl','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const report={timeZone:'Asia/Shanghai',testedAt:new Date().toLocaleString('sv-SE',{timeZone:'Asia/Shanghai'}),sha256:createHash('sha256').update(readFileSync(source)).digest('hex'),status:'未测试',errors:[]}
const indexCounts={}
for(const role of ['male','female']){
  const bytes=readFileSync('model/tripo/'+role+'/student.glb')
  const info=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)))
  const primitives=info.meshes.flatMap(m=>m.primitives)
  assert.equal(primitives.length,1)
  indexCounts[info.accessors[primitives[0].indices].count]=role
}
assert.equal(Object.keys(indexCounts).length,2)
try{
 const page=await browser.newPage({viewport:{width:1440,height:810}})
 page.setDefaultTimeout(60000)
 page.on('pageerror',e=>report.errors.push(e.message.slice(0,300)))
 page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(0,600))})
 // Distinguish the beauty pass (direct or HDR) from the sun, reflection
 // and shadow passes. Only publish a sample after the screen draw.
 await page.addInitScript(roles=>{
   const proto=WebGL2RenderingContext.prototype,draw=proto.drawElements,clear=proto.clear
   let draws=[],visible=[]
   const screen=gl=>gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING)===null
   const main=gl=>{
     const hdr=gl.canvas.parentElement?.dataset.pipeline==='hdr'
     if(!hdr)return screen(gl)
     if(screen(gl))return false
     const v=gl.getParameter(gl.VIEWPORT)
     return v[2]===gl.drawingBufferWidth&&v[3]===gl.drawingBufferHeight
   }
   const drawArrays=proto.drawArrays
   proto.drawArrays=function(...args){
     const result=drawArrays.apply(this,args)
     if(args[2]===3&&screen(this)&&this.canvas.parentElement?.dataset.pipeline==='hdr')visible=draws
     return result
   }
   proto.clear=function(...args){if(args[0]&this.COLOR_BUFFER_BIT&&main(this))draws=[];return clear.apply(this,args)}
   proto.drawElements=function(...args){
     if(roles[args[1]]&&main(this))draws.push(roles[args[1]])
     return draw.apply(this,args)
   }
   const frames=window.samples=[]
   let last
   function record(){
     const world=document.querySelector('.world')?.dataset
     if(world?.metrics&&world.metrics!==last){
        last=world.metrics
        frames.push({mode:world.mode,proxy:Number(world.projectionTris),draws:world.pipeline==='hdr'?visible:draws,student:world.student,state:world.walker,active:document.querySelector('button[data-student][aria-pressed=true]')?.dataset.student,portrait:world.portrait,motion:world.motion})
     }
   }
   const native=window.requestAnimationFrame.bind(window)
   window.requestAnimationFrame=callback=>native(t=>{callback(t);queueMicrotask(record)})
 },indexCounts)
 await page.goto(pathToFileURL(source).href)
 await page.waitForSelector('.world[data-ready=true][data-trees=ready]')
 const wait=async role=>page.waitForFunction(role=>{const f=window.samples.at(-1);return f?.mode==='third'&&f.state==='ready'&&f.student===role&&f.draws.join()===role},role)
 const press=key=>page.keyboard.press(key)
 const click=role=>page.locator('button[data-student='+role+']').click()
 await page.locator('.enter button').click()
 await wait('male')
 await click('female');await wait('female')
 await press('p')
 await page.waitForSelector('.world[data-portrait=true]')
 await click('male');await wait('male')
 await click('female');await wait('female')
 await press('p')
 await page.keyboard.down('w');await page.keyboard.down('Shift')
 for(let i=0;i<7;i++){await press('c');await page.waitForTimeout(54)}
 await wait('male')
 await page.keyboard.up('w');await page.keyboard.up('Shift')
 for(let i=0;i<6;i++){await click(i%2?'male':'female')}
 await wait('male')
 await press('v');await page.waitForSelector('.world[data-mode=first]')
 await press('v');await wait('male')
 await click('female');await wait('female')
 await press('Escape');await page.waitForSelector('.world[data-mode=orbit]')
 await press('v');await wait('female')
 const samples=await page.evaluate(()=>window.samples)
 const first=samples.findIndex(f=>f.draws.length)
 assert.ok(first>=0)
 const list=samples.slice(first),third=list.filter(f=>f.mode==='third')
 const missing=third.filter(f=>!f.draws.length)
 const duplicates=list.filter(f=>f.draws.length>1)
 const mismatch=third.filter(f=>f.state==='ready'&&(f.draws.join()!==f.student||f.student!==f.active))
 const leaks=list.filter(f=>f.mode!=='third'&&f.draws.length)
 Object.assign(report,{frames:list.length,third:third.length,missing:missing.length,duplicates:duplicates.length,mismatch:mismatch.length,leaks:leaks.length,swaps:third.filter((f,i)=>i&&f.draws.join()!==third[i-1].draws.join()).length,examples:[...missing,...duplicates,...mismatch,...leaks].slice(0,3)})
 report.projectionTriangles=[...new Set(third.filter(f=>f.state==='ready').map(f=>f.proxy))]
 assert.ok(report.projectionTriangles.length&&report.projectionTriangles.every(n=>n>0&&n<50000),'Missing reduced projection mesh')
 assert.ok(report.swaps>=8)
 assert.equal(missing.length+duplicates.length+mismatch.length+leaks.length+report.errors.length,0)
 report.status='通过'
} catch(e){report.status='阻塞';report.errors.push(String(e).slice(0,320));process.exitCode=1}
finally{console.log(report);await browser.close();if(!process.argv[2])writeFileSync('qa/switch.json',JSON.stringify(report,null,2)+'\n')}
