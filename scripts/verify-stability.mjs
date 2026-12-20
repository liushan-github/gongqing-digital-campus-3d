// Compare near-identical views along a real drag. Stop the animation clock
// first, then use subpixel yaw samples to separate shimmer from subject motion.
import {chromium} from 'playwright'
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import sharp from 'sharp'

const input=process.argv[2]||'dist/index.html',dest=process.argv[3]||'qa/stability.json'
const b=await chromium.launch({channel:'chromium',args:['--enable-webgl','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const page=await b.newPage({viewport:{width:1920,height:1080},offline:!process.env.PREVIEW,reducedMotion:'reduce'})
page.setDefaultTimeout(85000)
const report={status:'未测试',browser:b.version(),timeZone:'Asia/Shanghai',
  testedAt:new Date().toLocaleString('sv-SE',{timeZone:'Asia/Shanghai'}),
  sha256:process.env.PREVIEW?null:createHash('sha256').update(readFileSync(input)).digest('hex'),errors:[],samples:{},sizes:{}}
page.on('pageerror',e=>report.errors.push(e.message.slice(0,150)))
page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(0,200))})
const when=q=>page.locator(q).waitFor()
const click=q=>page.locator(q).click()
async function clickTool(name){
  const control=page.locator('[aria-label="'+name+'"]')
  if(process.argv[2]&&!await control.count())return click('[title="'+name+'"]')
  await control.click()
}
const state=()=>page.locator('.world').evaluate(n=>({...n.dataset,camera:n.dataset.camera+document.querySelector('.map-person').style.transform}))
const next=last=>page.waitForFunction(prev=>document.querySelector('.world').dataset.camera+document.querySelector('.map-person').style.transform!==prev, last)
async function measure(selector){
  const {width,height}=await page.locator(selector).boundingBox()
  report.sizes[selector]={width,height,area:Math.round(width*height)}
}
async function run(name,x,y,delta,clip){
  const before=await state()
  await page.mouse.move(960,580)
  await page.mouse.down()
  await page.mouse.move(x,y)
  await next(before.camera)
  await page.waitForTimeout(350)
  let prev,back,last,mean=[],changes=[],flashes=[],cameras=new Set(),scales=new Set(),luma=[]
  for(let i=0;i<8;i++){
    if(i){
      await page.mouse.move(x+delta*i,y)
      await next(last)
    }
    const s=await state()
    last=s.camera
    cameras.add(last);scales.add(s.resolution)
    const png=await page.screenshot({clip,timeout:60000})
    const bytes=await sharp(png).greyscale().raw().toBuffer()
    let total=0,n=0,k=0,light=0
    for(let j=0;j<bytes.length;j++){
      const c=bytes[j]
      light+=c
      if(prev){
        const diff=Math.abs(c-prev[j])
        total+=diff
        if(diff>24)n++
        if(back&&diff>24&&Math.abs(back[j]-c)<8&&Math.abs(back[j]-prev[j])>24)k++
      }
    }
    luma.push(+(light/bytes.length).toFixed(2))
    if(prev){changes.push(n);mean.push(total/bytes.length)}
    if(back)flashes.push(k)
    back=prev;prev=bytes
  }
  await page.mouse.up()
  const avg=a=>+(a.reduce((p,v)=>p+v,0)/a.length).toFixed(4)
  const result=report.samples[name]={clip,samples:cameras.size,dx:delta,scales:[...scales],luma,meanDelta:avg(mean),changedPixels:avg(changes),reversals:avg(flashes)}
  console.log(name,JSON.stringify(result))
  assert.equal(cameras.size,8)
  assert.ok(Math.max(...luma)-Math.min(...luma)<3)
  if(!process.argv[2])assert.equal(scales.size,1)
}
try{
  await page.goto(process.env.PREVIEW||pathToFileURL(input).href)
  await when('.world[data-ready=true][data-walker=hidden]')
  // A previous build may be passed explicitly as a comparison baseline.
  const collapsible=await page.locator('.scene-rail [data-tool=scene]').isVisible()
  if(!process.argv[2])assert.ok(collapsible)
  if(collapsible){
    assert.ok(await page.locator('.atmosphere').isHidden())
    assert.ok(await page.locator('.instruments').isHidden())
  }
  if(await page.locator('.scene-rail').isVisible())await measure('.scene-rail')
  await measure('.layers')
  if(collapsible)await click('.scene-rail [data-tool=weather]')
  await when('.atmosphere')
  await measure('.atmosphere')
  if(collapsible)await click('.scene-rail [data-tool=scene]')
  if(collapsible||await page.locator('.instruments').isVisible()){
    await when('.instruments')
    await measure('.instruments')
  }
  await clickTool('隐藏标注')
  if(collapsible)await click('.scene-rail [data-tool=scene]')
  const clip={x:520,y:292,width:872,height:530}
  await run('campus',914,593,.015625,clip)
  await run('courts',836,622,.015625,clip)
  if(collapsible)await click('.scene-rail [data-tool=scene]')
  await clickTool('复位视角')
  await click('.enter button')
  await when('.world[data-walker=ready]')
  await measure('.tourbar')
  await click('.tourbar > button:nth-of-type(2)')
  await when('.world[data-mode=first]')
  await run('avenue',1010,636,.015625,{x:370,y:219,width:1120,height:717})
  assert.deepEqual(report.errors,[])
  report.status='通过'
}finally{
  writeFileSync(dest,JSON.stringify(report,null,2)+'\n')
  await b.close()
}
