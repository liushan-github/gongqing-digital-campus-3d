import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'

// Use a temporary isolated browser profile, with the actual single-file build offline.
const channel=process.env.QA_BROWSER || (existsSync(chromium.executablePath())?'chromium':'chrome')
const artifact='dist/index.html', url=pathToFileURL(artifact).href
const lock=JSON.parse(readFileSync('design/containers.lock.json','utf8'))
const now=()=>new Date().toLocaleString('sv-SE',{timeZone:'Asia/Shanghai'})
const tests=[], errors=[], network=new Set()
const report={artifact,channel,startedAt:now(),timeZone:'Asia/Shanghai',tests,errors,network:[]}
const numbers=t=>t.split(',').map(Number)
const integer=t=>Number(t.replaceAll(',',''))
const sites=[
  ['hall','第一教学楼',1486,2841],['library','图书馆',1052,2126],
  ['lab','实验楼',864,3568],['field','田径场',326,268],
  ['dorm','学生公寓',2604,4786],['gate','北门广场',133,128],
  ['admin','行政大楼',218,1093],['courts','篮球场',183,176]
]
let browser,page,session,home,ground
function test(name,run){tests.push({name,status:'未测试',run})}
const el=selector=>page.locator(selector)
const click=selector=>el(selector).click()
const button=(scope,name)=>el(scope).getByRole('button',{name,exact:true}).click()
const dockTool=id=>el('.scene-rail [data-tool='+id+']')
async function dockState(open){
  for(const [id,panel] of [['weather','.atmosphere'],['scene','.instruments']]){
    const expanded=id===open
    await el(panel).waitFor({state:expanded?'visible':'hidden'})
    assert.equal(await dockTool(id).getAttribute('aria-expanded'),String(expanded),id)
  }
}
async function openSceneTools(){
  if(!await el('.instruments').isVisible())await dockTool('scene').click()
  await dockState('scene')
}
const ready=()=>el('.world[data-ready=true][data-trees=ready]').waitFor({timeout:60000})
const state=()=>el('.world').evaluate(e=>({...e.dataset}))
const player=async()=>numbers((await state()).player)
const frames=n=>page.evaluate(async n=>{while(n-->0)await new Promise(requestAnimationFrame)},n)
const waitCamera=from=>page.waitForFunction(from=>document.querySelector('.world').dataset.camera!==from,from)
const settle=async()=>{
  await el('.world[data-settled=true]').waitFor()
  return (await state()).camera
}
const homeView=()=>page.waitForFunction(camera=>{
  const w=document.querySelector('.world').dataset
  return w.settled==='true'&&w.camera===camera
},home)
const drag=async()=>{
  await page.mouse.move(955,553)
  await page.mouse.down()
  await page.mouse.move(1040,574,{steps:5})
  await page.mouse.up()
}
async function layer(id,name,values){
  await button('.layers',name)
  await el('.world[data-layer='+id+']').waitFor()
  assert.equal(await el('.layers button[aria-pressed=true]').innerText(),name)
  assert.deepEqual((await el('.headline strong').allTextContents()).map(integer),values)
  assert.equal(await el('.detail').count(),0)
}
async function details([id,name,people,kwh]){
  await el('.detail strong').filter({hasText:name}).waitFor()
  assert.equal(await el('.detail strong').innerText(),name)
  assert.deepEqual((await el('.detail b').allTextContents()).map(t=>integer(t.split(' ')[0])),[people,kwh])
  if(await el('.pin').count())assert.equal(await el('.pin[aria-pressed=true]').getAttribute('data-place'),id)
}
async function rankings(id){
  const index=id==='energy'?3:2
  const rows=[...sites].sort((a,b)=>b[index]-a[index])
  const size=id==='overview'?5:4
  const verified=[]
  for(let p=0;p<(id==='overview'?1:2);p++){
    if(p)await button('.ranking-switch','5–8')
    if(id!=='overview')assert.equal(await el('.ranking-switch [aria-pressed=true]').innerText(),p?'5–8':'1–4')
    assert.equal(await el('.flow button').count(),size)
    for(let i=0;i<size;i++){
      const row=el('.flow button').nth(i), pos=p*size+i, expected=rows[pos]
      assert.equal(await row.locator('i').innerText(),'0'+(pos+1))
      assert.equal(await row.locator('span').innerText(),expected[1])
      assert.equal(integer(await row.locator('strong').innerText()),expected[index])
      await row.click()
      await details(expected)
      assert.equal(await row.getAttribute('aria-pressed'),'true')
      verified.push(expected[1])
    }
  }
  if(id!=='overview'){
    await button('.ranking-switch','1–4')
    assert.equal(await el('.flow button span').first().innerText(),rows[0][1])
  }
  return verified
}

// Read the rendered ground patch in the same frame as Three's draw call. Merely
// observing a hit counter would miss a broken or invisible fragment shader.
async function sample(thresholds=[0]){
  return page.evaluate(async thresholds=>{
    const world=document.querySelector('.world'), canvas=world.querySelector('canvas')
    const patch=document.createElement('canvas')
    patch.width=300
    patch.height=200
    const ctx=patch.getContext('2d',{willReadFrequently:true})
    const samples=[],deadline=performance.now()+12000
    let last=world.dataset.metrics
    while(samples.length<thresholds.length&&performance.now()<deadline){
      await new Promise(requestAnimationFrame)
      const {metrics,age,camera}=world.dataset
      if(metrics===last||Number(age)<thresholds[samples.length])continue
      last=metrics
      ctx.drawImage(canvas,750,600,300,200,0,0,300,200)
      const pixels=ctx.getImageData(0,0,300,200).data
      if(!pixels[3])continue
      let red=0,green=0,blue=0
      for(let j=0;j<pixels.length;j+=4){
        red+=pixels[j]
        green+=pixels[j+1]
        blue+=pixels[j+2]
      }
      const mean=n=>Number((n/(patch.width*patch.height)).toFixed(2))
      samples.push({age:Number(age),red:mean(red),green:mean(green),blue:mean(blue),camera})
    }
    if(samples.length!==thresholds.length)throw Error('未取得完整着色器采样')
    return samples
  },thresholds)
}
const networkCamera=[366.118,505.282,184.859]
async function networkPixels(){
  return page.evaluate(async()=>{
    const w=document.querySelector('.world'),canvas=w.querySelector('canvas')
    const patch=document.createElement('canvas')
    patch.width=990;patch.height=625
    const ctx=patch.getContext('2d',{willReadFrequently:true})
    const start=performance.now()
    let first,t,last=w.dataset.metrics
    while(performance.now()-start<10000){
      await new Promise(requestAnimationFrame)
      if(last===w.dataset.metrics||first&&performance.now()-t<290)continue
      last=w.dataset.metrics
      ctx.drawImage(canvas,465,270,990,625,0,0,990,625)
      const p=ctx.getImageData(0,0,990,625).data
      if(!p[3])continue
      if(!first){first=p;t=performance.now();continue}
      const count={cyan:0,red:0,gold:0,animated:0}
      for(let j=0;j<p.length;j+=4){
        const r=p[j],g=p[j+1],b=p[j+2]
        if(b>180&&g>150&&b>r+75)count.cyan++
        if(r>210&&r>b+50&&g<135)count.red++
        if(r>220&&g>100&&b<170&&r>b+65)count.gold++
        if(Math.abs(first[j]-r)+Math.abs(first[j+1]-g)+Math.abs(first[j+2]-b)>80)count.animated++
      }
      return count
    }
    throw Error('没有取到两帧图层像素')
  })
}
const touch=(type,touchPoints=[])=>session.send('Input.dispatchTouchEvent',{type,touchPoints})
const moveBy=(axis,start,delta)=>page.waitForFunction(([axis,start,delta])=>{
  const value=Number(document.querySelector('.world').dataset.player.split(',')[axis])
  return (value-start)/delta>=1
},[axis,start,delta])
async function move(key,axis,delta){
  const pos=await player()
  await page.keyboard.down(key)
  try{await moveBy(axis,pos[axis],delta)}finally{await page.keyboard.up(key)}
  await frames(2)
  return player()
}

test('离线单文件加载与三维渲染',async()=>{
  const loadStart=performance.now()
  await page.goto(url+'?snapshot')
  await ready()
  const loadMs=Math.round(performance.now()-loadStart)
  await el('.scene-transition[data-active=false]').waitFor({state:'attached'})
  assert.equal(await el('.scene-transition').isVisible(),false)
  for(const pin of await el('button.pin').all()){
    assert.ok(await pin.evaluate(b=>['::before','::after'].every(p=>getComputedStyle(b,p).content==='none')))
  }
  await frames(3)
  home=await settle()
  const {mode,layer,metrics}=await state()
  assert.equal(mode,'orbit')
  assert.equal((await state()).buildings,'blender')
  assert.equal(layer,'overview')
  await dockState()
  assert.ok(numbers(metrics)[2]>1000)
  assert.deepEqual(numbers(home),[85.89,115.7,313.76])
  return {home,metrics,loadMs}
})

for(const [width,height] of [[1366,768],[1440,900],[1920,1080]]){
  test(width+'×'+height+' 七个素材库组件与画布等比居中',async()=>{
    await page.setViewportSize({width,height})
    const scale=Math.min(width/1920,height/1080),left=(width-1920*scale)/2,top=(height-1080*scale)/2
    const expected=([x,y,w,h])=>[left+x*scale,top+y*scale,w*scale,h*scale]
    const delta=(a,b)=>Math.max(...a.map((n,i)=>Math.abs(n-b[i])))
    await page.waitForFunction(([w,h])=>{
      const r=document.querySelector('.world canvas').getBoundingClientRect()
      return Math.abs(r.width-w)<1&&Math.abs(r.height-h)<1
    },[1920*scale,1080*scale])
    const {x,y,width:w,height:h}=await el('.world canvas').boundingBox()
    let error=delta([x,y,w,h],expected([0,0,1920,1080]))
    const slots=await el('.dv-slot:visible').evaluateAll(elements=>elements.map(e=>{
      const c=e.querySelector('[data-header-variant],[data-frame-variant]')
      const {x,y,width,height}=(e.querySelector('header')||c).getBoundingClientRect()
      return {id:e.dataset.slot,component:e.dataset.id,variant:c.dataset.headerVariant||c.dataset.frameVariant,rect:[x,y,width,height],text:e.innerText}
    }))
    assert.equal(slots.length,7)
    for(const {id,componentId,variant,rect,config} of lock.slots){
      const s=slots.find(row=>row.id===id)
      assert.equal(s.component,componentId)
      assert.equal(s.variant,variant)
      assert.ok(s.text.includes(config.title),id)
      error=Math.max(error,delta(s.rect,expected(rect)))
    }
    assert.ok(error<1,'容器偏差 '+error+' px')
    return {maxErrorPx:+error.toFixed(4),slots:slots.length}
  })
}

test('进入与退出浏览器全屏',async()=>{
  await button('.clock','全屏显示')
  await el('.clock [aria-label=退出全屏]').waitFor()
  assert.ok(await page.evaluate(()=>!!document.fullscreenElement))
  await button('.clock','退出全屏')
  await el('.clock [aria-label=全屏显示]').waitFor()
  assert.ok(await page.evaluate(()=>!document.fullscreenElement))
})

test('学院概况、教室本节和下节、座席与校园服务',async()=>{
  assert.equal(await el('.facts strong').count(),4)
  assert.equal(await el('.services strong').count(),4)
  assert.equal(await el('.seatfoot b').first().innerText(),'320')
  assert.equal(await el('.dial strong').innerText(),'75%')
  for(const [title,ratio,used] of [['下节','71.4%',120],['本节','80.4%',135]]){
    await button('[data-slot=teaching]',title)
    assert.equal(await el('.teach strong').innerText(),ratio)
    assert.equal(await el('.teach em').innerText(),'使用中 '+used+' / 168 间')
  }
})

test('逐时用电图首、中、末数据提示',async()=>{
  const {x,y,width,height}=await el('.power svg').boundingBox()
  for(const [hour,today,yesterday] of [[0,410,385],[9,1490,1286],[18,1276,1170]]){
    await page.mouse.move(x+width*(36+hour*17.35)/356,y+height*.5)
    assert.equal(await el('.tip').innerText(),hour+'时 · 今日 '+today+' / 昨日 '+yesterday+' kWh')
  }
  await page.mouse.move(960,540)
  await el('.tip').waitFor({state:'hidden'})
})

test('底部工具默认收起，悬浮与键盘提示、互斥展开、外部关闭及天气保留',async()=>{
  const weather=dockTool('weather'),scene=dockTool('scene')
  const tip=el('.stage [role=tooltip]')
  const showTip=hasText=>tip.filter({hasText}).waitFor({state:'visible',timeout:5000})
  const hideTip=()=>tip.waitFor({state:'hidden',timeout:5000})
  assert.equal(await el('.layers button:visible').count(),3)
  assert.ok(await el('.enter button').isVisible())
  assert.ok(await weather.isVisible()&&await scene.isVisible())
  await dockState()
  await weather.hover()
  await showTip('时间和天气')
  await dockState()
  await page.mouse.move(960,540)
  await hideTip()
  await weather.press('Tab')
  assert.ok(await scene.evaluate(b=>b===document.activeElement))
  await showTip('场景工具')
  await dockState()
  await scene.click()
  await hideTip()
  await dockState('scene')
  await el('.instruments [aria-label=放大]').hover()
  await showTip('放大')
  await scene.click()
  await dockState()
  await weather.click()
  await dockState('weather')
  const slider=el('.timeline input')
  await slider.fill('720')
  await click('button[data-weather=cloud]')
  await el('.world[data-minutes="720"][data-weather=cloud]').waitFor()
  await dockState('weather')
  await scene.click()
  await dockState('scene')
  await scene.click()
  await dockState()
  await weather.press('Enter')
  await dockState('weather')
  assert.equal(await slider.inputValue(),'720')
  assert.equal(await el('button[data-weather=cloud]').getAttribute('aria-pressed'),'true')
  await slider.press('Escape')
  await dockState()
  await scene.tap()
  await dockState('scene')
  await button('[data-slot=teaching]','本节')
  await dockState()
  await weather.click()
  await dockState('weather')
  await click('[aria-label="恢复默认光照和天气"]')
  await el('.world[data-minutes="990"][data-weather=clear]').waitFor()
  await weather.click()
  await dockState()
})

test('射线拾取与点击波纹扩散、衰减',async()=>{
  const [before]=await sample()
  ground=before
  const clicks=Number((await state()).clicks||0)
  await page.mouse.click(900,700)
  await page.waitForFunction(n=>Number(document.querySelector('.world').dataset.clicks)>n,clicks)
  const {wave}=await state()
  assert.ok(numbers(wave).every(Number.isFinite))
  const samples=await sample([.12,.39,.66,1.65])
  for(const [i,s] of samples.entries()){
    assert.equal(s.camera,home)
    if(i)assert.ok(s.age>samples[i-1].age)
  }
  assert.ok(Math.max(...samples.map(s=>s.green))>before.green+6)
  assert.ok(Math.abs(samples.at(-1).green-before.green)<3)
  return {wave,before,samples}
})

test('全息场景按钮与 H 快捷键',async()=>{
  await openSceneTools()
  await button('.holo-control','全息场景')
  await dockState('scene')
  await el('.world[data-holo="1.00"]').waitFor()
  const [holo]=await sample()
  // The moving scan line affects brightness. Test the blue shift instead.
  assert.ok(holo.blue-holo.red>ground.blue-ground.red+40)
  await page.keyboard.press('h')
  await el('.world[data-holo="0.00"]').waitFor()
  await homeView()
  return {normal:ground,hologram:holo}
})

test('标注显示、动效暂停与继续',async()=>{
  await openSceneTools()
  assert.equal(await el('.pin:visible').count(),4)
  await click('[aria-label=隐藏标注]')
  await el('.pin:visible').first().waitFor({state:'hidden'})
  await click('[aria-label=显示标注]')
  await el('.pin:visible').first().waitFor()
  await click('[aria-label=暂停动效]:visible')
  await el('html.pause .stage.held').waitFor()
  await frames(7)
  const stopped=(await state()).metrics
  await frames(5)
  assert.equal((await state()).metrics,stopped)
  await click('[aria-label=播放动效]:visible')
  await page.waitForFunction(prev=>document.querySelector('.world').dataset.metrics!==prev,stopped)
})

test('缩放、旋转、复位、拖拽与滚轮',async()=>{
  await openSceneTools()
  await click('[aria-label=放大]')
  await waitCamera(home)
  const near=await settle()
  assert.ok(numbers(near)[1]<numbers(home)[1])
  await click('[aria-label=缩小]')
  await homeView()
  await click('[aria-label=旋转视角]')
  await waitCamera(home)
  const rotated=await settle()
  assert.notEqual(numbers(rotated)[0],numbers(home)[0])
  await click('[aria-label=复位视角]')
  await homeView()
  await drag()
  await dockState()
  await waitCamera(home)
  await page.keyboard.press('r')
  await homeView()
  await page.keyboard.down('Shift')
  try{await drag()}finally{await page.keyboard.up('Shift')}
  await waitCamera(home)
  await page.mouse.wheel(0,160)
  await page.waitForFunction(y=>Number(document.querySelector('.world').dataset.camera.split(',')[1])>y,numbers(home)[1])
  await page.keyboard.press('r')
  await homeView()
  return {near,rotated}
})

test('触屏双指缩放',async()=>{
  const clicks=(await state()).clicks
  await touch('touchStart',[{id:0,x:810,y:550},{id:1,x:1110,y:550}])
  try{
    await touch('touchMove',[{id:0,x:740,y:550},{id:1,x:1180,y:550}])
    await waitCamera(home)
  }finally{await touch('touchEnd')}
  assert.ok(numbers((await state()).camera)[1]<numbers(home)[1])
  assert.equal((await state()).clicks,clicks)
  await openSceneTools()
  await click('[aria-label=复位视角]')
  await homeView()
  await dockTool('scene').click()
  await dockState()
})

test('总览标注、图书馆定位、详情卡片与关闭',async()=>{
  await click('.pin[data-place=hall]')
  await details(sites[0])
  await waitCamera(home)
  await page.keyboard.press('Escape')
  await el('.detail').waitFor({state:'hidden'})
  await homeView()
  await click('.locate')
  await details(sites[1])
  await waitCamera(home)
  const position=numbers(await settle())
  assert.ok(position[2]<0)
  await button('.detail','关闭详情')
  await homeView()
  return {position}
})

test('校园总览与前五名',async()=>{
  await layer('overview','校园总览',[8462,126,3216])
  return rankings('overview')
})
for(const [id,name,values,unit] of [
  ['people','场所人流',[6866,8,2604],'人'],['energy','楼宇用电',[18696,14986,1490],'kWh']
]){
  test(name+'图层、数值标注、两页八个场所排名和详情',async()=>{
    await layer(id,name,values)
    const view=await settle()
    assert.deepEqual(numbers(view),networkCamera)
    const pixels=await networkPixels()
    if(id==='people')assert.ok(pixels.cyan>1000&&pixels.red>100,JSON.stringify(pixels))
    else assert.ok(pixels.gold>100,JSON.stringify(pixels))
    assert.ok(pixels.animated>50,JSON.stringify(pixels))
    if(id==='energy'){
      const s=await state()
      assert.equal(+s.powerBlocks,18)
      assert.equal(+s.powerBranches,87)
    }
    await el('.legend').waitFor()
    await el('.pin.'+id+':visible').first().waitFor()
    const pins=el('.pin.'+id+':visible')
    assert.equal(await pins.count(),sites.length)
    for(const [place,,people,energy] of sites){
      const v=id==='energy'?energy:people
      assert.equal(await el('[data-place='+place+'] b').textContent(),v.toLocaleString('en-US')+' '+unit)
    }
    const ranking=await rankings(id)
    if(id==='energy'){
      await el('.flow button').filter({hasText:'第一教学楼'}).click()
      await details(sites[0])
      const focus=await settle()
      const building=await networkPixels()
      assert.notEqual(focus,view)
      assert.ok(building.gold>1200&&building.animated>100,JSON.stringify(building))
      return {view,pixels,rankings:ranking,focus,building,blocks:18,branches:87}
    }
    return {view,pixels,rankings:ranking}
  })
}

test('第三人称资源加载与侧栏触控穿透',async()=>{
  await layer('overview','校园总览',[8462,126,3216])
  await homeView()
  await click('.enter button')
  await el('.world[data-mode=third][data-walker=ready]').waitFor()
  await el('.scene-transition[data-active=true]').waitFor({state:'detached'})
  assert.equal(await el('.dv-slot:visible').count(),1)
  assert.equal(await el('.pad').isVisible(),await page.evaluate(()=>matchMedia('(pointer:coarse)').matches))
  assert.ok(await el('.timeline input').isHidden())
  assert.ok(await el('[data-action=jump]').isHidden())
  const ok=await page.evaluate(()=>[[60,157],[1700,270]].every(([x,y])=>document.elementFromPoint(x,y).tagName==='CANVAS'))
  assert.ok(ok)
  return {player:await player(),metrics:(await state()).metrics}
})

test('男女生角色切换、骨骼动作与漫游位置保持',async()=>{
  const result={}
  for(const student of ['female','male']){
    const before=await player()
    if(student==='male')await page.keyboard.press('c')
    else await click('button[data-student=female]')
    await el('.world[data-student='+student+'][data-walker=ready][data-motion=idle]').waitFor()
    assert.equal(await el('button[data-student][aria-pressed=true]').getAttribute('data-student'),student)
    assert.deepEqual(await player(),before)
    const info=await state()
    assert.ok(+info.bones>10&&+info.tris>10000)
    result[student]={bones:+info.bones,triangles:+info.tris}
    await button('.stage','看正面')
    await el('.world[data-portrait=true]').waitFor()
    assert.notEqual((await state()).camera,info.camera)
    await page.keyboard.press('p')
    await el('.world[data-portrait=false]').waitFor()
    await page.keyboard.down('w')
    try{
      await el('.world[data-motion=walk]').waitFor()
      await page.keyboard.down('Shift')
      await el('.world[data-motion=run]').waitFor()
      await frames(4)
    }finally{await page.keyboard.up('w');await page.keyboard.up('Shift')}
    await el('.world[data-motion=idle]').waitFor()
    assert.ok((await player())[2]<before[2])
  }
  await page.keyboard.press('r')
  await frames(5)
  return result
})

test('WASD 键盘移动、触摸方向键与松手停止',async()=>{
  for(const [key,axis,delta] of [['w',2,-.58],['s',2,.58],['a',0,-.58],['d',0,.58]])await move(key,axis,delta)
  const start=await player()
  await click('[data-tool=controls]')
  const forward=el('.pad button[aria-label=前进]')
  await forward.click({trial:true})
  const {x,y,width,height}=await forward.boundingBox()
  await touch('touchStart',[{x:x+width/2,y:y+height/2}])
  try{await moveBy(2,start[2],-.65)}finally{await touch('touchEnd')}
  await frames(3)
  const end=await player()
  await frames(5)
  assert.deepEqual(await player(),end)
  return {start,end}
})

test('第三人称转向跟随、第一人称切换与位置保持',async()=>{
  const before=await state()
  await drag()
  await waitCamera(before.camera)
  await click('.tourbar > button:nth-of-type(2)')
  await el('.world[data-mode=first]').waitFor()
  assert.equal(await el('[data-tool=controls]').getAttribute('aria-pressed'),'false')
  assert.equal(await el('.pad').isVisible(),await page.evaluate(()=>matchMedia('(pointer:coarse)').matches))
  const first=await state()
  assert.equal(first.player,before.player)
  assert.ok(numbers(first.camera)[1]<numbers(before.camera)[1])
  await move('w',2,-.5)
  const pos=await player()
  await page.keyboard.press('v')
  await el('.world[data-mode=third]').waitFor()
  assert.deepEqual(await player(),pos)
  await page.keyboard.press('v')
  await el('.world[data-mode=first]').waitFor()
  await click('.tourbar > button:nth-of-type(3)')
  await el('.world[data-mode=third]').waitFor()
})

test('小地图、地点菜单与边界碰撞',async()=>{
  const menu=page.getByRole('combobox',{name:'漫游地点'})
  const arrived={}
  await click('.tourbar [data-tool=weather]')
  await el('.timeline input').waitFor()
  for(const [id] of sites){
    const prev=(await state()).player
    await menu.selectOption(id)
    await page.waitForFunction(prev=>document.querySelector('.world').dataset.player!==prev,prev)
    if(id===sites[0][0])await el('.timeline input').waitFor({state:'hidden'})
    arrived[id]=(await state()).player
  }
  assert.equal(new Set(Object.values(arrived)).size,sites.length)
  await el('.map-point[aria-label=前往北门广场] rect').click()
  await page.waitForFunction(dest=>document.querySelector('.world').dataset.player===dest,arrived.gate)
  assert.equal(await menu.inputValue(),'gate')
  await page.keyboard.down('Shift')
  await page.keyboard.down('s')
  try{
    await moveBy(2,220,1.71)
    await frames(9)
    const stop=await player()
    assert.ok(stop[2]<=222)
    await frames(8)
    assert.deepEqual(await player(),stop)
    return {arrived,stop}
  }finally{
    await page.keyboard.up('s')
    await page.keyboard.up('Shift')
  }
})

test('自由飞行、升降、全息漫游、退出与快捷键',async()=>{
  await click('.tourbar > button:nth-of-type(4)')
  await el('.world[data-mode=fly]').waitFor()
  const up=await move('e',1,2)
  const down=await move('q',1,-2)
  await move('w',2,-2)
  await button('.tourbar','全息场景')
  await el('.world[data-holo="1.00"]').waitFor()
  await page.keyboard.press('h')
  await el('.world[data-holo="0.00"]').waitFor()
  await click('.tourbar > button:first-of-type')
  await homeView()
  assert.equal(await el('.dv-slot:visible').count(),7)
  await page.keyboard.press('f')
  await el('.world[data-mode=fly]').waitFor()
  await page.keyboard.press('Escape')
  await homeView()
  return {up,down}
})

test('三维降级入口、八处场所、切换图层和重试恢复',async()=>{
  await page.goto(url+'?fallback')
  await el('.offline').waitFor()
  assert.ok(await el('.world').isHidden())
  assert.ok(await el('.poster').evaluate(e=>e.complete&&e.naturalWidth>0))
  for(const item of sites){
    await button('.offline',item[1])
    await details(item)
  }
  await button('.layers','楼宇用电')
  assert.equal(await el('.stage').getAttribute('data-tab'),'energy')
  await button('.offline','重试加载')
  await ready()
  await homeView()
  assert.equal((await state()).layer,'overview')
  assert.equal(await el('.offline').count(),0)
})

test('系统减少动态效果偏好',async()=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.reload()
  await ready()
  await el('html.pause .stage.held').waitFor()
  await click('.locate')
  await details(sites[1])
  await waitCamera(home)
})

test('离线运行且无渲染及脚本报错',async()=>{
  assert.equal(report.sha256,createHash('sha256').update(readFileSync(artifact)).digest('hex'),'测试中构建产物发生变化')
  assert.equal(network.size,0)
  assert.deepEqual(errors,[])
})

function sanitize(message){
  return String(message).replaceAll(process.cwd(),'.').replace(/(data:|blob:)\S+/g,'[asset]').replace(/\x1b\[[0-9;]*m/g,'').slice(0,450)
}
try{
  report.sha256=createHash('sha256').update(readFileSync(artifact)).digest('hex')
  browser=await chromium.launch({channel,args:['--enable-webgl','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
  report.browser=browser.version()
  page=await browser.newPage({viewport:{width:1920,height:1080},hasTouch:true,reducedMotion:'no-preference',offline:true})
  page.setDefaultTimeout(60000)
  session=await page.context().newCDPSession(page)
  page.on('pageerror',e=>errors.push(sanitize(e.message)))
  page.on('console',m=>{if(m.type()==='error')errors.push(sanitize(m.text()))})
  page.on('request',r=>{if(/^https?:/.test(r.url()))network.add(new URL(r.url()).origin)})
  page.on('requestfailed',r=>errors.push(sanitize(r.failure()?.errorText)))
  for(const item of tests){
    try{
      item.evidence=await item.run()
      item.status='通过'
      console.log(item.status,item.name)
    }catch(e){
      item.status='阻塞'
      item.error=sanitize(e.message)
      console.error(item.name)
      throw e
    }
  }
  report.status='通过'
}catch(e){
  report.status='阻塞'
  report.error=sanitize(e.message)
  console.error(report.status,report.error)
  process.exitCode=1
}finally{
  await browser?.close()
  report.network=[...network]
  report.finishedAt=now()
  mkdirSync('qa',{recursive:true})
  writeFileSync('qa/verify.json',JSON.stringify(report,null,2)+'\n')
}
