import {chromium} from 'playwright'
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import sharp from 'sharp'

const artifact='dist/index.html'
const hash=()=>createHash('sha256').update(readFileSync(artifact)).digest('hex')
const report={timeZone:'Asia/Shanghai',testedAt:new Date().toLocaleString('sv-SE',{timeZone:'Asia/Shanghai'}),sha256:hash(),status:'未测试',errors:[],frames:{}}
const browser=await chromium.launch({channel:process.env.QA_BROWSER||'chromium',args:['--enable-webgl','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const page=await browser.newPage({offline:true,viewport:{width:1920,height:1080},reducedMotion:'no-preference'})
page.setDefaultTimeout(60000)
page.on('pageerror',e=>report.errors.push(e.message.slice(0,320)))
page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(0,450))})
page.on('request',r=>{if(/^https?:/.test(r.url()))report.errors.push(new URL(r.url()).origin)})
const qs=q=>page.locator(q)
const click=q=>qs(q).click()
const key=k=>page.keyboard.press(k)
const state=()=>qs('.world').evaluate(e=>({...e.dataset}))
const when=(name,v)=>qs('.world[data-'+name+'="'+v+'"]').waitFor()
const level=(name,from,to=1)=>page.waitForFunction(([name,from,to])=>{
  const n=Number(document.querySelector('.world').dataset[name])
  return n>=from&&n<=to
},[name,from,to])
// Both camera modes use the same timeline. Hide it before sampling a frame.
async function climatePanel(open){
  const toggle=qs('[data-tool=weather]:visible')
  await toggle.waitFor()
  const slider=qs('.timeline input')
  if(await slider.isVisible()!==open)await toggle.click()
  await slider.waitFor({state:open?'visible':'hidden'})
}
async function weather(id){
  await climatePanel(true)
  await click('button[data-weather='+id+']')
  await when('weather',id)
  await climatePanel(false)
}
async function time(n){
  await climatePanel(true)
  await qs('.timeline input').fill(String(n))
  await qs('.timeline input').blur()
  await when('minutes',n)
  await climatePanel(false)
}
async function action(name){
  const item=qs('[data-action='+name+']')
  assert.ok(await item.isHidden())
  await click('[data-tool=actions]')
  await item.click()
  await item.waitFor({state:'hidden'})
}
async function contact(kind){
  await when('impact',kind)
  const s=await state()
  assert.ok(+s.lift<.012)
  assert.ok(s.contact.split(',').every(v=>Number.isFinite(+v)))
  report.frames[kind]=s
  console.log(kind,s.contact,s.footsteps,s.splashes)
}
// Capture the exact live WebGL frame, before its drawing buffer is cleared.
// Browser screenshot encoding can otherwise take longer than the splash.
async function landing(kind){
  const previous=+(await state()).landings||0
  await key('Space')
  const snap=await page.evaluate(async ([kind,previous])=>{
    const e=document.querySelector('.world'),canvas=e.querySelector('canvas')
    const deadline=performance.now()+18000
    let peak=0
    while(performance.now()<deadline){
      await new Promise(requestAnimationFrame)
      const s=e.dataset
      peak=Math.max(peak,+s.lift)
      if(+s.landings>previous&&s.impact===kind+'-landing'&&+s.impactAge>=.11){
        const frame=document.createElement('canvas')
        frame.width=1920; frame.height=1080
        const ctx=frame.getContext('2d')
        ctx.drawImage(canvas,0,0,1920,1080)
        if(!ctx.getImageData(960,720,1,1).data[3])continue
        return {state:{...s},peak,frame:frame.toDataURL()}
      }
    }
    throw Error('未捕捉到落地画面 '+kind)
  },[kind,previous])
  assert.ok(snap.peak>.375&&+snap.state.lift===0&&+snap.state.landings===previous+1)
  assert.ok(+snap.state.impactAge<.32)
  writeFileSync('qa/'+kind+'-landing.png',Buffer.from(snap.frame.split(',')[1],'base64'))
  report.frames[kind+'-landing']=snap.state
  await when('motion','idle')
  console.log(kind+'-landing',snap.state.impactAge,snap.state.contact)
}
async function capture(name,save=true){
  await qs('.scene-transition[data-active=true]').waitFor({state:'detached'})
  const s=await state()
  const png=await page.screenshot({path:save?'qa/'+name+'.png':undefined})
  // A fixed patch of roadway just to the left of the character.
  const {channels}=await sharp(png).extract({left:626,top:685,width:230,height:130}).png().toBuffer().then(b=>sharp(b).stats())
  const mean=Math.round(channels.slice(0,3).reduce((sum,c)=>sum+c.mean/3,0))
  report.frames[name]={...s,mean}
  console.log(name,s.mode,s.weather,s.minutes,s.snowCover,s.ice,s.puddles,s.lift,mean)
  return mean
}
try{
  await page.goto(pathToFileURL(artifact).href)
  await when('ready',true)
  assert.ok(await qs('.timeline input').isHidden())
  await climatePanel(true)
  const slider=await qs('.timeline input').boundingBox()
  const y=slider.y+slider.height*.5
  await page.mouse.move(slider.x+slider.width*.68,y)
  await page.mouse.down()
  await page.mouse.move(slider.x+slider.width*.91,y,{steps:4})
  await page.mouse.up()
  await level('minutes',1250,1439)
  await click('.time-play')
  const start=(await state()).minutes
  await page.waitForFunction(v=>document.querySelector('.world').dataset.minutes!==v,start)
  await click('.time-play')
  await time(1230)
  await weather('cloud')
  await weather('mist')
  await climatePanel(true)
  await click('[aria-label="恢复默认光照和天气"]')
  await when('weather','clear')
  await when('minutes',990)
  await click('.enter button')
  await when('walker','ready')
  assert.ok(await qs('.timeline input').isHidden())
  await key('m')
  await qs('.mini[data-expanded=true]').waitFor()
  await page.waitForTimeout(310)
  await capture('map')
  await key('Escape')
  await qs('.mini[data-expanded=false]').waitFor()
  await when('mode','third')
  await time(1250)
  const night=await capture('night')
  await time(990)
  const dry=await capture('day',false)
  assert.ok(dry>night+12)
  await weather('rain')
  await level('wetness',.16)
  assert.equal(+(await state()).puddles,0)
  await click('.tourbar [aria-label=暂停动效]')
  await page.waitForTimeout(140)
  const paused=await state()
  await page.waitForTimeout(600)
  assert.equal((await state()).wetness,paused.wetness)
  await click('.tourbar [aria-label=播放动效]')
  await level('puddles',.62)
  const wet=await capture('weather-rain')
  assert.ok(Math.abs(dry-wet)>5)
  await landing('water')
  assert.equal(+report.frames['water-landing'].splashes,2)
  await page.keyboard.down('w')
  try{await contact('water-step')}finally{await page.keyboard.up('w')}
  await when('motion','idle')
  await key('r')
  await when('player',report.frames.day.player)
  await time(450)
  await weather('snow')
  await level('ice',.93)
  await level('snowCover',.74)
  assert.ok(+(await state()).temperature<0)
  const white=await capture('weather-snow')
  assert.ok(white>dry+45)
  assert.equal(report.frames.day.camera,report.frames['weather-snow'].camera)
  await landing('snow')
  assert.equal(+report.frames['snow-landing'].footsteps,2)
  await page.keyboard.down('w')
  try{await contact('snow-step');await level('footsteps',7,100)}finally{await page.keyboard.up('w')}
  await when('motion','idle')
  await capture('tracks')
  await click('.ice-tour')
  await when('surface','water')
  await qs('.scene-transition[data-active=true]').waitFor({state:'detached'})
  await page.keyboard.down('Shift')
  await page.keyboard.down('w')
  try{await level('speed',3.6,5)}finally{await page.keyboard.up('w');await page.keyboard.up('Shift')}
  await level('slip',.55)
  const released=await state()
  await capture('sliding')
  await level('speed',0,.001)
  const stopped=await state()
  report.slideMetres=+((+released.player.split(',')[2])-(+stopped.player.split(',')[2])).toFixed(2)
  assert.ok(report.slideMetres>1&&report.slideMetres<12)
  await click('.ice-tour')
  await when('surface','shelter')
  assert.equal((await state()).player.split(',')[0],'-58.000')
  await key('f')
  await when('mode','fly')
  await capture('frozen-lake')
  await time(775)
  await weather('clear')
  await level('ice',.18,.57)
  await level('puddles',.035)
  await capture('thaw')
  const melt=report.frames.thaw
  assert.ok(+melt.snowCover>0&&+melt.temperature>0)
  await key('v')
  await when('walker','ready')
  await key('p')
  await when('portrait',true)
  await key('g')
  await when('motion','wave')
  await page.waitForTimeout(720)
  await capture('wave')
  await when('motion','idle')
  await action('wave')
  await when('motion','wave')
  await when('motion','idle')
  await key('p')
  await when('portrait',false)
  await click('button[data-student=female]')
  await when('student','female')
  await key('Space')
  await level('lift',.34)
  await capture('jump')
  await when('motion','idle')
  assert.equal(+(await state()).lift,0)
  await action('jump')
  await level('lift',.10)
  await key('c')
  await when('student','male')
  const swapped=await state()
  assert.ok(+swapped.lift>0&&swapped.motion==='jump')
  report.frames.swapped=swapped
  await when('motion','idle')
  await click('.tourbar > button:nth-of-type(2)')
  await when('mode','first')
  const before=+(await state()).camera.split(',')[1]
  await key('Space')
  await level('lift',.31)
  const first=await state()
  assert.ok(+first.camera.split(',')[1]>before+.24)
  report.frames.first=first
  await when('motion','idle')
  await level('wetness',0,.001)
  await level('ice',0,0)
  await level('snowCover',0,0)
  await capture('dry-after-thaw',false)
  const count=(await state()).splashes
  await key('Space')
  await when('motion','jump')
  await when('motion','idle')
  assert.equal((await state()).splashes,count)
  assert.ok(await qs('.ice-tour').isHidden())
  assert.equal(hash(),report.sha256)
  assert.deepEqual(report.errors,[])
  report.status='通过'
}catch(e){
  report.status='阻塞'
  report.errors.push(String(e.stack).replaceAll(process.cwd(),'.').slice(0,550))
  console.log((await state().catch(()=>null)),report.errors)
  process.exitCode=1
}finally{
  console.log(report.status)
  await browser.close()
  writeFileSync('qa/conditions.json',JSON.stringify(report,null,2)+'\n')
}
