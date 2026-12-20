import {chromium} from 'playwright'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

const file='dist/index.html',timeZone='Asia/Shanghai'
const report={timeZone,testedAt:new Date().toLocaleString('sv-SE',{timeZone}),
  sha256:createHash('sha256').update(readFileSync(file)).digest('hex'),status:'未测试',errors:[],screens:{}}
const browser=await chromium.launch({channel:'chromium',args:['--enable-webgl','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const p=await browser.newPage({viewport:{width:1920,height:1080},offline:true})
p.setDefaultTimeout(65000)
p.on('pageerror',e=>report.errors.push(e.message.slice(0,130)))
p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(0,140))})
p.on('request',r=>{if(/^https?:/.test(r.url()))report.errors.push(new URL(r.url()).origin)})
const q=s=>p.locator(s),click=s=>q(s).click()
const idle=()=>q('.scene-transition[data-active=false]').waitFor({state:'attached'})
const wait=s=>q('.world'+s).waitFor()
const rest=async()=>{await p.mouse.move(1132,491);await p.waitForTimeout(240)}
async function snap(name,selector,pad=12){
  const box=await q(selector).boundingBox()
  assert.ok(box&&box.x>=0&&box.y>=0&&box.x+box.width<=1920&&box.y+box.height<=1080,selector)
  report.screens[name]=box
  const b={x:Math.max(0,box.x-pad),y:Math.max(0,box.y-pad),width:box.width+2*pad,height:box.height+2*pad}
  await p.screenshot({path:'qa/'+name+'.png',clip:b})
  console.log(name,Math.round(box.width),Math.round(box.height))
  return box
}
const hud=async selector=>{
  assert.equal(await q(selector).evaluate(el=>getComputedStyle(el,'::before').clipPath.startsWith('polygon(')),true,selector)
}
try{
  await p.goto(pathToFileURL(file).href)
  await wait('[data-ready=true][data-trees=ready]')
  await idle()
  await p.screenshot({path:'qa/overview.png'})
  for(const [index,id] of [[2,'people'],[3,'energy']]){
    await click('.layers button:nth-child('+index+')')
    await wait('[data-layer='+id+'][data-settled=true]')
    await rest()
    await hud('.legend')
    await snap('legend-'+id,'.legend')
  }
  await click('.layers button:first-child')
  await wait('[data-layer=overview]')
  await click('.enter button')
  await wait('[data-mode=third][data-walker=ready]')
  await idle()
  await rest()
  await hud('.mini')
  const markers=await q('.map-point').evaluateAll(items=>items.map(item=>({
    size:parseFloat(getComputedStyle(item.querySelector('text')).fontSize),
    dot:getComputedStyle(item.querySelector('.map-dot')).fill
  })))
  assert.equal(markers.length,8)
  assert.ok(markers.every(m=>m.size>=28&&m.dot!=='rgb(0, 0, 0)'))
  assert.equal(await q('.map-person').evaluate(el=>getComputedStyle(el).pointerEvents),'none')
  await snap('map-compact','.mini')
  const menu=q('.mini-travel select')
  assert.equal(await menu.locator('option:enabled').count(),8)
  await menu.click()
  await p.waitForTimeout(270)
  report.nativePicker=await menu.evaluate(e=>getComputedStyle(e).appearance)
  if(report.nativePicker==='base-select'){
    assert.ok(await menu.evaluate(e=>e.matches(':open')))
    await p.screenshot({path:'qa/map-picker.png',clip:{x:0,y:620,width:286,height:460}})
  }
  await p.keyboard.press('Escape')
  await wait('[data-mode=third]')
  await menu.selectOption('hall')
  await idle()
  assert.equal(await menu.inputValue(),'hall')
  await p.keyboard.press('r')
  await click('.tourbar [data-tool=weather]')
  await click('[data-weather=snow]')
  await wait('[data-weather=snow][data-skate=true]')
  await rest()
  await hud('.surface-state')
  await snap('surface-hud','.surface-state')
  await click('.tourbar [data-tool=weather]')
  await p.keyboard.press('m')
  await q('.mini[data-expanded=true]').waitFor()
  await rest()
  const map=await snap('map-expanded','.mini')
  const ice=await q('.ice-tour').boundingBox()
  assert.ok(ice&&ice.x>map.x+map.width)
  report.mapIceGap=ice.x-map.x-map.width
  await p.screenshot({path:'qa/map.png'})
  await p.keyboard.press('Escape')
  await q('.mini[data-expanded=false]').waitFor()
  await p.keyboard.press('f')
  await wait('[data-mode=fly]')
  await idle()
  await click('[data-tool=controls]')
  await rest()
  await hud('.guide')
  await hud('.pad button:first-child')
  assert.equal(await q('.pad button:visible').count(),6)
  await snap('flight-help','.guide')
  await snap('flight-pad','.pad')
  await p.screenshot({path:'qa/flight-controls.png'})
  for(const [name,direction] of [['上升',1],['下降',-1]]){
    const key=q('.pad [aria-label="'+name+'"]')
    const alt=+(await q('.world').getAttribute('data-player')).split(',')[1]
    await key.hover()
    await q('[role=tooltip]').filter({hasText:name}).waitFor({timeout:5000})
    await p.mouse.down()
    try{
      await p.waitForFunction(([base,sign])=>(+document.querySelector('.world').dataset.player.split(',')[1]-base)*sign>.45,[alt,direction],{timeout:5000})
    }finally{await p.mouse.up()}
  }
  await p.keyboard.press('Escape')
  assert.ok(await q('.guide').isHidden()&&await q('.pad').isHidden())
  await p.keyboard.press('v')
  await wait('[data-mode=third]')
  await idle()
  await click('[data-tool=controls]')
  await rest()
  assert.equal(await q('.pad button:visible').count(),4)
  await snap('walk-help','.guide')
  await snap('walk-pad','.pad')
  const session=await p.context().newCDPSession(p)
  await session.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2})
  await p.waitForTimeout(170)
  const forward=await q('.pad [aria-label="前进"]').boundingBox()
  const coarse=await p.evaluate(()=>matchMedia('(pointer:coarse)').matches)
  report.touch={coarse,width:forward.width,height:forward.height}
  assert.ok(forward.width>=(coarse?54:46)&&forward.height>=(coarse?54:46))
  const before=await q('.world').getAttribute('data-player')
  await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[
    {x:forward.x+forward.width/2,y:forward.y+forward.height/2}
  ]})
  try{
    await p.waitForFunction(prev=>document.querySelector('.world').dataset.player!==prev,before,{timeout:5000})
  }finally{await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}
  await p.setViewportSize({width:1366,height:768})
  await p.waitForTimeout(350)
  for(const item of ['.guide','.pad','.mini']){
    const r=await q(item).boundingBox()
    assert.ok(r.x>=0&&r.y>=0&&r.x+r.width<=1366&&r.y+r.height<=768)
  }
  await p.goto(pathToFileURL(file).href+'?fallback=1')
  await q('.offline').waitFor()
  await hud('.offline')
  assert.equal(await q('.offline button').count(),9)
  await snap('offline-panel','.offline')
  assert.deepEqual(report.errors,[])
  report.status='通过'
}catch(error){
  report.status='阻塞'
  console.error(String(error.stack).slice(0,480))
  process.exitCode=1
}finally{
  writeFileSync('qa/panels.json',JSON.stringify(report,null,2)+'\n')
  await browser.close()
}
