import {chromium} from 'playwright'
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'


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
const transition='.scene-transition[data-active=true]'
const settled=()=>qs(transition).waitFor({state:'detached'})
const when=async(name,v)=>{
  await qs('.world[data-'+name+'="'+v+'"]').waitFor()
  if(['room','mode','walker','nearby'].includes(name))await settled()
}

// Subscribe before activating the destination. A fast scene can finish
// loading during a click, particularly when its assets are already cached.
async function captureTransition(){
  const visible=await page.waitForFunction(selector=>{
    const el=document.querySelector(selector)
    if(!el||!el.checkVisibility({opacityProperty:true,visibilityProperty:true}))return
    const {width,height}=el.getBoundingClientRect()
    if(!width||!height||Number(getComputedStyle(el).opacity)<.55)return
    return {width,height,caption:el.innerText,animations:el.getAnimations({subtree:true}).length}
  },transition,{timeout:12000})
  report.transition=await visible.jsonValue()
  await page.screenshot({path:'qa/transition.png'})
  await settled()
  report.transition.closed=true
}

async function checkCard(name,selector){
  const card=qs('.study-card.'+selector)
  await card.waitFor({state:'visible'})
  const layout=await card.evaluate(el=>{
    const r=el.getBoundingClientRect()
    const collisions=[]
    for(const other of document.querySelectorAll('.tourbar,.context-bar,.gestures,.mini,.pad,.ice-tour')){
      if(!other.checkVisibility({opacityProperty:true,visibilityProperty:true}))continue
      const b=other.getBoundingClientRect()
      if(b.width&&b.height&&b.left<r.right&&r.left<b.right&&b.top<r.bottom&&r.top<b.bottom)
        collisions.push(other.className)
    }
    return {box:r.toJSON(),collisions,visible:el.checkVisibility({opacityProperty:true,visibilityProperty:true})}
  })
  const {left,top,right,bottom}=layout.box
  const {width,height}=page.viewportSize()
  assert.ok(layout.visible&&left>=0&&top>=0&&right<=width&&bottom<=height,name+' panel outside viewport')
  assert.deepEqual(layout.collisions,[],name+' panel overlaps other controls')
  ;(report.cards??={})[name]=layout.box
}

const shot=async name=>{
  await settled()
  await page.waitForTimeout(320)
  const card={borrow:'loan',lesson:'lecture',lecture:'lecture',reading:'reader',book:'reader',
    'book-male':'reader','outdoor-reading':'reader'}[name]
  if(card)await checkCard(name,card)
  const {mode,room,seated,nearby,player,motion,camera,metrics,student}=await state()
  console.log(name,room,seated,motion,player,metrics)
  report.frames[name]={mode,room,seated,nearby,player,motion,camera,metrics,student}
  await page.screenshot({path:'qa/'+name+'.png'})
}
async function icon(zone){
  const button=qs('[data-anchor="'+zone+'"] [data-interact]')
  await button.waitFor({state:'visible'})
  const box=await button.boundingBox()
  assert.ok(box.x>0&&box.y>145&&box.x+box.width<=1920&&box.y+box.height<=1080)
  assert.ok(box.width<=54&&box.height<=54)
  assert.equal(await button.locator('svg').count(),1)
  assert.ok(await button.getAttribute('aria-label'))
  // An inset frame may use both pseudo-elements. Reject only the small
  // outward-facing leaders and dots on the group or its action button.
  const pointers=await button.evaluate(el=>{
    const found=[]
    for(const node of [el.closest('.context-bar'),el]){
      for(const pseudo of ['::before','::after']){
        const s=getComputedStyle(node,pseudo)
        if(['none','normal'].includes(s.content)||s.display==='none'||s.visibility==='hidden'||!+s.opacity)continue
        const w=parseFloat(s.width),h=parseFloat(s.height)
        const x=parseFloat(s.left),y=parseFloat(s.top)
        if((w<=3||h<=3||w<=12&&h<=12)&&
           (x+w<=0||y+h<=0||x>=node.clientWidth||y>=node.clientHeight))found.push(node.className+pseudo)
      }
    }
    return found
  })
  assert.deepEqual(pointers,[],zone+' still has a leader or dot')
  ;(report.anchors??={})[zone]=box
  return button
}
const go=async id=>{
  await click('[data-tool=visit]')
  const target='[data-go='+id+']'
  if(id==='hall')await Promise.all([captureTransition(),click(target)])
  else await click(target)
  if(id!=='gallery')await when('room',id)
}
const actor=async()=>{
  await settled()
  const xy=await qs('.stage').evaluate(el=>['--actor-x','--actor-y'].map(n=>parseFloat(el.style.getPropertyValue(n))))
  await page.mouse.click(...xy)
  await qs('.gestures').waitFor()
}
try{
  await page.goto(pathToFileURL(artifact).href)
  await when('ready','true')
  await click('.enter button');await when('walker','ready')
  assert.equal(await qs('.gestures').count(),0)
  assert.equal(await qs('[data-anchor]').count(),0)
  const camera=await state()
  if(camera.pipeline==='hdr')assert.ok(+camera.bloom>=.8&&+camera.focus>2)
  report.pipeline={mode:camera.pipeline,bloom:camera.bloom,focus:camera.focus}
  await actor()
  await shot('actions')
  await click('[data-action=wave]')
  await when('motion','wave')
  await when('motion','idle')
  await go('hall')
  await shot('classroom')
  const start=await state()
  await (await icon(start.nearby)).click();await when('motion','lesson')
  assert.equal('seat'+(await state()).seated,start.nearby)
  await shot('lesson')
  assert.ok((await qs('.lecture').innerText()).includes('光的方向与明暗'))
  await click('[data-next]')
  assert.ok((await qs('.lecture').innerText()).includes('粗糙度与高光'))
  await click('[data-applaud]');await when('motion','clap')
  await click('button[data-student=female]');await when('student','female')
  assert.equal((await state()).seated,report.frames.lesson.seated)
  await key('v');await when('mode','first')
  await click('[data-next]')
  assert.ok((await qs('.lecture').innerText()).includes('金属与非金属'))
  await shot('lecture')
  await key('v');await when('mode','third')
  await key('Escape');await when('motion','idle')
  assert.equal((await state()).player,start.player)
  await key('Escape');await when('room','outside')
  await when('nearby','hall')
  await (await icon('hall')).click();await when('room','hall')
  await click('.tourbar > button:first-child')
  await when('room','outside')
  await go('library')
  await icon('shelf0')
  await shot('library-room')
  // The aisle-facing spines on the left are an actual 3D pick target.
  await settled()
  await page.mouse.click(612,513)
  await qs('.loan').waitFor()
  assert.equal(await qs('[data-book]').count(),4)
  await click('[data-book="1"]');await click('[data-borrow]')
  await shot('borrow')
  await click('[data-read]');await when('motion','read')
  await click('[data-next]')
  await shot('reading')
  const content=await qs('.reader p').innerText()
  assert.ok(content.includes('陶土'))
  await key('v');await when('mode','first')
  await shot('book')
  await key('v');await when('mode','third')
  await key('c');await when('student','male')
  await key('v');await when('mode','first')
  await shot('book-male')
  await key('v');await when('mode','third')
  await key('e');await when('seated','-1')
  await key('Escape');await when('room','outside')
  await (await icon('library')).click();await when('room','library')
  await key('e');await when('motion','read')
  assert.equal(await qs('.reader p').innerText(),content)
  await click('.tourbar > button:first-child')
  await when('room','outside')
  await go('gallery')
  await when('nearby','bench1')
  await key('e');await when('motion','rest')
  await click('[data-outdoor-read]');await when('motion','read')
  assert.equal(await qs('.reader p').innerText(),content)
  await shot('outdoor-reading')
  await key('e');await when('motion','idle')
  await go('library')
  await key('e');await when('motion','read')
  await click('[data-books]');await click('[data-return]')
  await when('motion','lesson')
  await key('Escape')
  await click('.tourbar > button:first-child')
  await when('room','outside')
  await go('gallery')
  await when('nearby','bench1')
  const before=await state()
  const bench=await icon('bench1')
  await key('v');await when('mode','first')
  await page.mouse.move(940,610);await page.mouse.down()
  await page.mouse.move(1580,610,{steps:5});await page.mouse.up()
  await bench.waitFor({state:'hidden'})
  await settled()
  await page.mouse.move(1580,610);await page.mouse.down()
  await page.mouse.move(940,610,{steps:5});await page.mouse.up()
  await key('v');await when('mode','third')
  await (await icon('bench1')).click();await when('motion','rest')
  await shot('gallery')
  assert.ok(+(await state()).followClearance>1.85)
  await settled()
  await page.mouse.move(1138,566)
  await page.mouse.down()
  await page.mouse.move(1270,591,{steps:5})
  await page.mouse.up()
  assert.notEqual((await state()).camera,report.frames.gallery.camera)
  assert.ok(+(await state()).followClearance>1.32)
  await actor()
  await click('[data-action=clap]');await when('motion','clap')
  await when('motion','rest')
  await key('e');await when('motion','idle')
  assert.equal((await state()).player,before.player)
  assert.deepEqual(report.errors,[])
  assert.equal(hash(),report.sha256)
  report.status='通过'
}finally{
  if(report.errors.length)console.log(report.errors)
  writeFileSync('qa/study.json',JSON.stringify(report,null,2)+'\n')
  await browser.close()
}
