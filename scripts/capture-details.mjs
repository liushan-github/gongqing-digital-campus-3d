import {chromium} from 'playwright'
import {createHash} from 'node:crypto'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

const bench=process.argv.includes('--benchmark')
const dir=bench?'qa':process.argv[2]||'dist/details'
mkdirSync(dir,{recursive:true})
const build='dist/index.html',timeZone='Asia/Shanghai'
const report={recording:!bench,sha256:createHash('sha256').update(readFileSync(build)).digest('hex'),timeZone,
  testedAt:new Date().toLocaleString('sv-SE',{timeZone}),status:'未测试',clips:[],errors:[]}
const b=await chromium.launch({channel:'chromium',args:['--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
const p=await b.newPage({viewport:{width:1920,height:1080},offline:true})
p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(0,450))})
p.on('pageerror',e=>report.errors.push(e.message.slice(0,270)))
p.setDefaultTimeout(65000)
const click=q=>p.locator(q).click(),key=k=>p.keyboard.press(k)
const state=()=>p.locator('.world').evaluate(e=>({...e.dataset}))
const wait=s=>p.locator('.world'+s).waitFor()
const arrive=()=>p.locator('.scene-transition[data-active=true]').waitFor({state:'detached'})
async function go(id){
  await click('[data-tool=visit]');await click('[data-go='+id+']')
  await wait('[data-room='+(id==='gallery'||id==='youth'?'outside':id)+']')
  await arrive()
}
async function move(code,axis,to,fast=false){
  const result=await p.evaluate(async({code,axis,to,fast})=>{
    const w=document.querySelector('.world')
    const read=()=>Number(w.dataset.player.split(',')[axis])
    const sign=Math.sign(to-read()),started=performance.now()
    const fire=(key,type)=>window.dispatchEvent(new KeyboardEvent(type,{key,code:key==='Shift'?'ShiftLeft':'Key'+key,bubbles:true}))
    if(fast)fire('Shift','keydown')
    fire(code,'keydown')
    try{
      let old=read(),last=started
      while((to-read())*sign>0){
        await new Promise(requestAnimationFrame)
        if(old!==read()){old=read();last=performance.now()}
        if(performance.now()-last>1050||performance.now()-started>12000)break
      }
    }finally{fire(code,'keyup');fire('Shift','keyup')}
    return w.dataset.player
  },{code,axis,to,fast})
  console.log(code,result)
}
async function turn(dx,dy){
  await p.mouse.move(960,520);await p.mouse.down()
  await p.mouse.move(960+dx,520+dy,{steps:6})
  await p.mouse.up();await p.waitForTimeout(500)
}
async function film(id,dx,dy){
  await p.waitForTimeout(1300)
  const metrics=await state()
  console.log(id,metrics.camera,metrics.pipeline,metrics.focus)
  const shot=await p.evaluate(async({dx,dy,bench})=>{
    const c=document.querySelector('.world canvas')
    const s=bench?null:c.captureStream(30)
    const mimeType=['video/mp4;codecs=avc1.42002A','video/webm;codecs=vp8'].find(v=>MediaRecorder.isTypeSupported(v))
    const rec=s?new MediaRecorder(s,{mimeType,videoBitsPerSecond:14500000}):null
    const chunks=[]
    if(rec)rec.ondataavailable=e=>chunks.push(e.data)
    const end=rec?new Promise(resolve=>rec.onstop=()=>resolve(new Blob(chunks,{type:mimeType}))):null
    const event=(type,t)=>c.dispatchEvent(new PointerEvent(type,{pointerId:1,bubbles:true,
      clientX:960+dx*t,clientY:522+dy*t,button:0,buttons:type==='pointerup'?0:1}))
    rec?.start()
    event('pointerdown',0)
    const start=performance.now(),intervals=[]
    let prev=start
    for(;;){
      const t=await new Promise(requestAnimationFrame)
      if(t-start>350)intervals.push(t-prev)
      prev=t
      const u=Math.max(0,Math.min(1,(t-start-180)/3470))
      event('pointermove',u*u*(3-2*u))
      if(u===1)break
    }
    const scale=document.querySelector('.world').dataset.hdrScale
    event('pointerup',1)
    if(bench)return {intervals,scale}
    await new Promise(r=>setTimeout(r,260))
    rec.stop()
    const video=await end
    s.getTracks().forEach(t=>t.stop())
    const data=await new Promise(resolve=>{const file=new FileReader();file.onload=()=>resolve(file.result.split(',')[1]);file.readAsDataURL(video)})
    return {mimeType,data,intervals,scale}
  },{dx,dy,bench})
  let source={id}
  if(!bench){
    const file=id+(shot.mimeType.includes('mp4')?'.mp4':'.webm')
    const bytes=Buffer.from(shot.data,'base64')
    writeFileSync(dir+'/'+file,bytes)
    source={file,sha256:createHash('sha256').update(bytes).digest('hex')}
  }
  const intervals=shot.intervals.sort((a,b)=>a-b)
  const clip={...source,internalScale:shot.scale,camera:metrics.camera,focus:metrics.focus,
    pipeline:metrics.pipeline,bloom:metrics.bloom,draw:metrics.metrics,
    fps:+(1000*intervals.length/intervals.reduce((a,b)=>a+b,0)).toFixed(2),p95ms:+intervals[Math.floor(.95*intervals.length)].toFixed(1)}
  console.log(clip.file??id,clip.fps,clip.p95ms)
  report.clips.push(clip)
}
try{
  await p.goto(pathToFileURL(build).href)
  await wait('[data-ready=true]');await arrive()
  await key('v');await wait('[data-mode=third][data-walker=ready]');await arrive()
  await key('v');await wait('[data-mode=first]');await arrive()
  await go('library')
  await move('A',0,-.91);await move('W',2,4.81)
  await turn(-179,41)
  await film('A',124,10)
  await key('Escape');await wait('[data-room=outside]');await arrive()
  await go('gallery')
  await move('S',0,-59.37)
  await turn(-725,146)
  await film('B',112,42)
  await p.locator('.mini select').selectOption('hall');await arrive()
  await move('S',2,161.46,true);await move('A',0,80.5,true)
  await turn(-158,93)
  await film('C',136,-15)
  await go('youth')
  await turn(-56,0)
  await film('D',116,-12)
  assert.deepEqual(report.errors,[])
  report.status='通过'
}catch(e){
  report.errors.push(String(e).slice(0,450));report.status='阻塞';throw e
}finally{
  writeFileSync(dir+(bench?'/performance.json':'/measure.json'),JSON.stringify(report,null,2)+'\n')
  await b.close()
}
