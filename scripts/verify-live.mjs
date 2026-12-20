import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'

const file='dist/index.html',timeZone='Asia/Shanghai'
const report={timeZone,testedAt:new Date().toLocaleString('sv-SE',{timeZone}),
  sha256:createHash('sha256').update(readFileSync(file)).digest('hex'),status:'未测试',errors:[],lectures:[]}
const b=await chromium.launch({channel:'chromium',args:['--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
const p=await b.newPage({offline:true,viewport:{width:1920,height:1080}})
p.setDefaultTimeout(80000)
p.on('pageerror',e=>report.errors.push(e.message.slice(0,340)))
p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(0,500))})
p.on('request',r=>{if(/^https?:/.test(r.url()))report.errors.push(r.url().slice(0,90))})
const q=s=>p.locator(s),click=s=>q(s).click()
const arrive=()=>q('.scene-transition[data-active=true]').waitFor({state:'detached'})
const sample=async()=>p.evaluate(()=>{
  const text=s=>document.querySelector(s).textContent
  const num=s=>Number(text(s).replaceAll(',',''))
  return {time:text('.clock strong'),headline:num('.headline div:last-child strong'),visits:num('.services div:nth-child(2) strong'),
    seats:text('.dial strong'),current:[...document.querySelectorAll('.seats b')].map(el=>parseInt(el.textContent)),
    rest:num('.seatfoot b'),classes:text('.teach .major strong'),flow:text('.flow button strong'),
    energy:text('.power .major strong'),path:document.querySelector('.power svg path[stroke="#68f4c2"]').getAttribute('d')}
})
try{
  await p.goto(pathToFileURL(file).href)
  await q('.world[data-ready=true]').waitFor();await arrive()
  await q('.demo-badge').waitFor()
  assert.match(await q('.demo-badge').innerText(),/数据模拟/)
  assert.doesNotMatch(await q('body').innerText(),/一卡通|消费笔数|消费金额|¥|￥/)
  const logo=await q('.campus-seal img').evaluate(e=>[e.naturalWidth,e.naturalHeight,e.src.startsWith('data:image/png')])
  assert.deepEqual(logo,[800,200,true])
  report.schoolMark=logo
  const initial=await sample()
  await p.waitForFunction(v=>document.querySelector('.clock strong').textContent!==v,initial.time)
  await click('.demo-badge')
  const next=await sample()
  for(const v of [initial,next]){
    const sum=v.current.reduce((a,b)=>a+b,0)
    assert.equal(sum+v.rest,1280)
    assert.equal(+(sum/12.8).toFixed(1),parseFloat(v.seats))
    assert.equal(v.visits,v.headline)
  }
  assert.notEqual(next.time,initial.time)
  await p.waitForTimeout(5500)
  assert.deepEqual(await sample(),next)
  await click('.demo-badge')
  await p.waitForFunction(v=>document.querySelector('.clock strong').textContent!==v,next.time)
  const after=await sample()
  assert.ok(after.visits>initial.visits)
  report.data=[initial,next,after]
  console.log('data',report.data.map(d=>[d.time,d.headline,d.seats,d.classes]))
  await p.screenshot({path:'qa/dashboard-live.png'})
  await p.keyboard.press('v');await q('.world[data-walker=ready][data-mode=third]').waitFor();await arrive()
  const visit=async id=>{
    await click('[data-tool=visit]');await click('[data-go='+id+']')
    await q('.world[data-room='+id+']').waitFor()
    await arrive()
  }
  await visit('hall')
  await click('[data-interact]')
  for(let i=0;i<3;i++){
    await click('[data-listen]')
    await p.waitForFunction(()=>document.querySelector('.lecture audio')?.currentTime>.35)
    const info=await q('.lecture audio').evaluate(a=>{
      window.lastLecture=a
      return {title:a.parentElement.querySelector('h3').innerText,seconds:a.duration,inline:a.currentSrc.startsWith('data:audio/')}
    })
    assert.ok(info.seconds>15&&info.inline)
    await q('.lecture p [data-spoken=true]').waitFor()
    if(!i)await p.screenshot({path:'qa/lesson-voice.png'})
    await q('.lecture audio').evaluate(a=>{a.currentTime=5})
    await q('.lecture p span:nth-child(2)[data-spoken=true]').waitFor()
    if(i<2)await click('[data-next]')
    else await p.keyboard.press('Escape')
    await p.waitForFunction(()=>window.lastLecture.paused&&!window.lastLecture.isConnected)
    report.lectures.push(info);console.log(info)
  }
  const key=k=>p.keyboard.press(k)
  async function first(){
    await key('v');await q('.world[data-mode=first]').waitFor()
    await arrive();await key('r');await p.waitForTimeout(650)
  }
  async function move(code,axis,to,sign){
    await q('.world').evaluate(async(e,{code,axis,to,sign})=>{
      const event=type=>window.dispatchEvent(new KeyboardEvent(type,{key:code,code:'Key'+code,bubbles:true}))
      const end=performance.now()+12000
      event('keydown')
      try{
        while((to-Number(e.dataset.player.split(',')[axis]))*sign>.02){
          if(performance.now()>end)throw Error('route blocked '+e.dataset.player)
          await new Promise(requestAnimationFrame)
        }
      }finally{event('keyup')}
    },{code,axis,to,sign})
  }
  async function turn(yaw,pitch){
    await p.mouse.move(900,520);await p.mouse.down()
    await p.mouse.move(900+Math.round(yaw/.0046),520-Math.round(pitch/.0038),{steps:4})
    await p.mouse.up()
    await p.waitForTimeout(870)
  }
  async function photo(name){
    const snap=await q('.world').evaluate(async e=>{
      const canvas=e.querySelector('canvas')
      for(let i=0;i<8;i++){
        await new Promise(requestAnimationFrame)
        const c=document.createElement('canvas')
        c.width=1920;c.height=1080
        const ctx=c.getContext('2d')
        ctx.drawImage(canvas,0,0,1920,1080)
        if(ctx.getImageData(763,532,1,1).data[3])
          return {image:c.toDataURL('image/jpeg',.96).split(',')[1],camera:e.dataset.camera,focus:e.dataset.focus}
      }
      throw Error('empty canvas')
    })
    console.log(name,snap.camera,snap.focus)
    writeFileSync('qa/'+name+'.jpg',Buffer.from(snap.image,'base64'))
  }
  await first()
  await move('W',2,4.55,-1)
  await turn(3.14,-.04)
  await photo('class-door')
  await turn(-.19,.215)
  await photo('class-exit')
  await key('r');await p.waitForTimeout(460)
  await move('D',0,3.98,1)
  await turn(.71,.18)
  await photo('class-frame')
  await key('r');await p.waitForTimeout(450)
  await move('W',2,-3.36,-1)
  await turn(.11,.102)
  await photo('class-screen')
  await key('v');await q('.world[data-mode=third]').waitFor();await arrive()
  await p.keyboard.press('Escape');await q('.world[data-room=outside]').waitFor();await arrive()
  await visit('library')
  await p.screenshot({path:'qa/library-entry.png'})
  await click('[data-interact]')
  await click('[data-book="1"]');await click('[data-borrow]');await click('[data-read]')
  await q('.world[data-motion=read]').waitFor()
  await click('[data-next]');await p.waitForTimeout(800)
  await p.screenshot({path:'qa/library-live.png'})
  await click('[data-books]');await click('[data-return]')
  await q('.world[data-motion=lesson]').waitFor()
  report.borrowReadReturn=true
  await key('Escape');await q('[data-return]').waitFor({state:'detached'})
  await key('e');await q('.world[data-seated="-1"]').waitFor()
  await first()
  await turn(1.23,.316)
  await photo('library-index')
  await key('r');await p.waitForTimeout(450)
  await move('W',2,2.22,-1)
  await turn(-.52,.381)
  await photo('library-sign')
  await turn(.52,-.38)
  await photo('library-wall')
  await key('Escape');await q('.world[data-room=outside]').waitFor();await arrive()
  await click('[data-tool=visit]');await click('[data-go=youth]')
  await arrive()
  await p.waitForTimeout(1200)
  await photo('youth')
  assert.ok(Math.abs(+((await q('.world').getAttribute('data-player')).split(',')[0])-15.54)<.1)
  await move('W',0,18.23,1)
  await turn(.025,.032)
  await photo('youth-close')
  report.sculpture=true
  await turn(-.14,.058)
  await photo('hall-west')
  for(const [id,yaw,pitch] of [['admin',-.06,.234],['hall',.09,.092],['lab',.046,.115],['library',-.338,.097],['youth',0,0]]){
    await q('.mini select').selectOption(id)
    await arrive()
    await turn(yaw,pitch)
    if(id!=='youth')await photo('site-'+id)
  }
  await q('.world[data-player^="15.540,"]').waitFor()
  report.quickVisit=true
  assert.deepEqual(report.errors,[])
  report.status='通过'
}catch(error){
  report.errors.push(String(error).slice(0,450))
  console.log(report.errors)
  await p.screenshot({path:'dist/test-error.png'}).catch(()=>{})
  report.status='阻塞'
  throw error
}finally{
  writeFileSync('qa/live.json',JSON.stringify(report,null,2)+'\n')
  await b.close()
}
