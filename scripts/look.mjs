import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const sustained=process.argv.includes('--sustained')
const browser=await chromium.launch({channel:process.env.QA_BROWSER||'chromium',args:['--enable-webgl','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const page=await browser.newPage({viewport:{width:1920,height:1080}})
page.setDefaultTimeout(60000)
const log=(t)=>console.log(t.slice(0,2400))
page.on('console',m=>{if(m.type()!=='debug')log(m.text())})
page.on('requestfailed',r=>log('failed '+r.url().slice(0,160)))
page.on('pageerror',e=>log(e.stack))
const info=()=>page.locator('.world').evaluate(e=>JSON.stringify(e.dataset))
const click=q=>page.locator(q).click()
const report={browser:browser.version(),timeZone:'Asia/Shanghai',testedAt:new Date().toLocaleString('sv-SE',{timeZone:'Asia/Shanghai'}),sha256:createHash('sha256').update(readFileSync('dist/index.html')).digest('hex'),status:'未测试',views:{},motion:{}}
async function chooseWeather(weather){
 await click('.tourbar [data-tool=weather]')
 await click('button[data-weather='+weather+']')
 await page.waitForSelector('.world[data-weather='+weather+']')
 await click('.tourbar [data-tool=weather]')
 await page.locator('.timeline input').waitFor({state:'hidden'})
}
async function profile(weather){
 await chooseWeather(weather)
 if(weather!=='clear')await page.waitForFunction(w=>+document.querySelector('.world').dataset[w==='rain'?'puddles':'snowCover']>.60,weather)
 await page.keyboard.press('r')
 await page.keyboard.down('w')
 try{
  const result=await page.evaluate(async extended=>{
   const w=document.querySelector('.world')
   const start=performance.now(),dts=[],triangles=[],scales=new Set()
   let clock,last,before,minimum=Infinity
   while(performance.now()-start<(extended?13000:5100)){
     const t=await new Promise(requestAnimationFrame)
     const s=w.dataset
     if(last===s.metrics||t-start<(extended?3000:1050))continue
     if(clock)dts.push(t-clock)
     if(!before)before=s.player
     minimum=Math.min(minimum,Number(s.followClearance))
     scales.add(Number(s.resolution))
     last=s.metrics;clock=t
     triangles.push(+s.metrics.split(',')[2])
   }
   const ms=dts.reduce((a,b)=>a+b,0)
   dts.sort((a,b)=>a-b)
   return {renderedIntervals:dts.length,ms:Math.round(ms),fps:+(1000*dts.length/ms).toFixed(1),
     p95ms:+dts[Math.floor(.95*dts.length)]?.toFixed(1),minClearance:minimum,scales:[...scales],
     triangles:Math.round(triangles.reduce((a,b)=>a+b,0)/triangles.length),before,after:w.dataset.player}
  },sustained)
  console.log(weather,result)
  assert.ok(result.renderedIntervals>8&&result.before!==result.after&&result.minClearance>1)
  report.motion[weather]=result
 }finally{await page.keyboard.up('w')}
}
async function shot(name,delay=480){
 await page.locator('.scene-transition[data-active=true]').waitFor({state:'detached'})
 await page.waitForTimeout(delay)
 console.log(name,await info())
 report.views[name]=JSON.parse(await info())
 await page.screenshot({path:'qa/'+name+'.png',timeout:60000})
}
try{
 await page.goto(pathToFileURL(resolve('dist/index.html')).href)
 await page.waitForSelector('.world[data-ready=true]')
 if(sustained){
   await click('.enter button')
   await page.waitForSelector('.world[data-mode=third][data-walker=ready]')
   report.warmupMs=3000
   report.sampleMs=10000
   report.renderer=await page.locator('.world canvas').evaluate(canvas=>{
     const gl=canvas.getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info')
     return ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)
   })
   for(const weather of ['clear','rain','snow'])await profile(weather)
   report.status='通过'
   writeFileSync('qa/sustained.json',JSON.stringify(report,null,2)+'\n')
 }else{
 await shot('overview')
 await click('.scene-rail [data-tool=scene]')
 await click('.holo-control button')
 await shot('holo',1600)
 await click('.holo-control button')
 await click('.enter button')
 await page.waitForTimeout(2400)
 await page.waitForSelector('.world[data-walker=ready][data-student=male]')
 await shot('third')
 await click('button[data-student=female]')
 await page.waitForSelector('.world[data-walker=ready][data-student=female]')
 await shot('female')
 await page.keyboard.press('p')
 await shot('female-front')
 await click('button[data-student=male]')
 await page.waitForSelector('.world[data-walker=ready][data-student=male]')
 await shot('male-front')
 await page.keyboard.press('r')
 await page.keyboard.down('w')
 await page.waitForTimeout(1200)
 await page.keyboard.up('w')
 await click('.tourbar > button:nth-of-type(2)')
 await shot('first')
 await click('.tourbar > button:nth-of-type(4)')
 await shot('fly')
 await click('.tourbar > button:nth-of-type(2)')
 await page.waitForSelector('.world[data-mode=first]')
 for(const id of ['admin','library','hall','field','gate','courts','lab','dorm']){
  await page.locator('.mini select').selectOption(id)
  await shot('visit-'+id,340)
 }
 await click('.tourbar > button:first-of-type')
 await click('.layers button:nth-child(2)')
 await page.waitForSelector('.world[data-layer=people][data-settled=true]')
 await shot('people')
 await click('.layers button:nth-child(3)')
 await page.waitForSelector('.world[data-layer=energy][data-settled=true]')
 await shot('energy')
 for(const id of ['hall','dorm','admin','lab','gate']){
   await click('.pin[data-place='+id+']')
   await page.waitForSelector('.detail')
   await page.waitForTimeout(260)
   await page.waitForSelector('.world[data-settled=true]')
   await shot('power-'+id,180)
   await page.keyboard.press('Escape')
   await page.waitForTimeout(200)
   await page.waitForSelector('.world[data-settled=true]')
 }
 await click('.locate')
 await shot('library',2400)
 await click('.layers button:first-child')
 await click('.enter button')
 await page.waitForSelector('.world[data-mode=third][data-walker=ready]')
 for(const weather of ['clear','rain','snow'])await profile(weather)
 await page.waitForFunction(()=>+document.querySelector('.world').dataset.ice>=.9)
 await click('.ice-tour')
 await page.waitForSelector('.world[data-surface=water]')
 await chooseWeather('clear')
 await page.waitForSelector('.world[data-surface=shelter]')
 assert.equal(JSON.parse(await info()).player.split(',')[0],'-58.000')
 report.thawReturn=true
 report.status='通过'
 writeFileSync('qa/roam.json',JSON.stringify(report,null,2)+'\n')
 console.log('screenshots complete')
 }
} finally{await browser.close()}
