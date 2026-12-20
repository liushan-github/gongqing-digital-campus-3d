import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {join} from 'node:path'
const dest=process.argv[2]||'dist/footage'
mkdirSync(dest,{recursive:true})
const b=await chromium.launch({channel:'chromium',args:['--enable-webgl','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']})
const p=await b.newPage({viewport:{width:1920,height:1080},offline:!process.env.PREVIEW})
p.setDefaultTimeout(75000)
p.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,510))})
p.on('pageerror',e=>console.error(e.stack.slice(0,410)))
const click=q=>p.locator(q).click(),wait=q=>p.locator('.world'+q).waitFor()
const recordings=[],errors=[]
p.on('pageerror',e=>errors.push(e.message.slice(0,250)))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,340))})
async function film(name,dx,dy,walk=0){
  await p.waitForTimeout(1200)
  const data=await p.evaluate(async({dx,dy,walk})=>{
    const c=document.querySelector('.world canvas')
    const stream=c.captureStream(30)
    const type=['video/mp4;codecs=avc1.42002A','video/webm;codecs=vp8'].find(v=>MediaRecorder.isTypeSupported(v))
    const rec=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:16000000})
    const parts=[]
    rec.ondataavailable=e=>parts.push(e.data)
    const capture=new Promise(resolve=>rec.onstop=()=>resolve(new Blob(parts,{type})))
    rec.start()
    const event=(type,t)=>c.dispatchEvent(new PointerEvent(type,{pointerId:1,bubbles:true,clientX:870+dx*t,clientY:622+dy*t,button:0,buttons:1}))
    const start=performance.now()
    const key=type=>window.dispatchEvent(new KeyboardEvent(type,{key:'w',code:'KeyW',bubbles:true}))
    let held=false,previous,elapsed=0
    const intervals=[]
    const surface=c.parentElement.dataset
    const initial=surface.player
    event('pointerdown',0)
    while(true){
      const time=await new Promise(requestAnimationFrame)
      if(previous&&time>start+160)intervals.push(time-previous)
      previous=time;elapsed=time-start
      if(!held&&walk&&elapsed>220&&elapsed<walk){key('keydown');held=true}
      if(held&&elapsed>=walk){key('keyup');held=false}
      const t=Math.max(0,Math.min(1,(elapsed-200)/3650))
      const u=t*t*t*(10+t*(6*t-15))
      event('pointermove',u)
      if(t>=1)break
    }
    event('pointerup',1)
    await new Promise(res=>setTimeout(res,200))
    rec.stop()
    const blob=await capture
    for(const track of stream.getTracks())track.stop()
    const url=URL.createObjectURL(blob)
    const video=document.createElement('video')
    video.muted=true;video.playsInline=true
    const done=new Promise((resolve,reject)=>{video.onended=resolve;video.onerror=()=>reject(new Error('Video decode error'))})
    video.src=url
    const snap=document.createElement('canvas'),ctx=snap.getContext('2d')
    snap.width=1280;snap.height=720
    const samples=[]
    function frame(t,info){
      if(info.mediaTime>=.28+samples.length*.82&&samples.length<5){
        ctx.drawImage(video,0,0,snap.width,snap.height)
        samples.push({time:info.mediaTime,data:snap.toDataURL('image/jpeg',.95).split(',')[1]})
      }
      if(!video.ended)video.requestVideoFrameCallback(frame)
    }
    video.requestVideoFrameCallback(frame)
    await video.play();await done
    URL.revokeObjectURL(url)
    const content=await new Promise(resolve=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.readAsDataURL(blob)})
    return {type,elapsed,intervals,initial,end:surface.player,frames:video.getVideoPlaybackQuality().totalVideoFrames,samples,base64:content.split(',')[1]}
  },{dx,dy,walk})
  const file=name+(data.type.includes('mp4')?'.mp4':'.webm')
  writeFileSync(join(dest,file),Buffer.from(data.base64,'base64'))
  for(const [i,item] of data.samples.entries())writeFileSync(join(dest,name+'-'+i+'.jpg'),Buffer.from(item.data,'base64'))
  const info={file,frames:data.frames,from:data.initial,to:data.end,sampleTimes:data.samples.map(s=>s.time)}
  console.log(info);recordings.push(info)
  if(data.samples.length!==5||walk&&data.initial===data.end||errors.length)throw Error('Invalid take '+name+' '+errors.join(' | '))
}
try{
  await p.goto(process.env.PREVIEW||pathToFileURL('dist/index.html').href)
  await wait('[data-ready=true]')
  await click('.enter button');await wait('[data-walker=ready]')
  await film('A',-95,18,3610)
  await click('[data-tool=visit]');await click('[data-go=hall]');await wait('[data-room=hall]')
  await click('.tourbar>button:nth-of-type(2)');await wait('[data-mode=first]')
  await film('B',-81,12)
  await click('.tourbar>button:first-child');await wait('[data-room=outside]')
  await click('.tourbar>button:nth-of-type(3)')
  await click('button[data-student=female]');await wait('[data-student=female]')
  await click('[data-tool=visit]');await click('[data-go=library]');await wait('[data-room=library]')
  await film('C',81,12,1980)
  writeFileSync(join(dest,'index.json'),JSON.stringify(recordings,null,2)+'\n')
}finally{await b.close()}
