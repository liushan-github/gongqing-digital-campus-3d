import assert from 'node:assert/strict'
import {readFileSync,readdirSync,statSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {chromium} from 'playwright'
import {preview} from 'vite'

const dir='dist-pages'
const original=readFileSync('public/images/identity/gongqing-campus-wordmark.png')
const outline=readFileSync('src/roofPaths.ts','utf8').match(/\[-?\d+(?:,-?\d+){16}/)[0]
const files=readdirSync(dir,{recursive:true}).filter(f=>statSync(join(dir,f)).isFile())
assert.ok(files.includes('.nojekyll')&&files.includes('index.html'))
assert.equal(files.filter(f=>/student-.*\.glb$/.test(f)).length,2)
for(const file of files){
  assert.match(file,/^(\.nojekyll|index\.html|THIRD-PARTY-NOTICES\.txt|assets\/[\w.-]+\.(js|css|glb|wasm|hdr|wav)|images\/(scene|environment)\/[\w.-]+\.(jpg|png))$/)
  const data=readFileSync(join(dir,file))
  assert.ok(!data.includes(original)&&!data.includes(original.toString('base64')),file)
  if(/\.(js|html|css)$/.test(file)){
    assert.doesNotMatch(data.toString(),/校徽|school-mark|wordmark|\/Users\/|\/images\/identity\//i)
    assert.ok(!data.includes(outline),'Rooftop outlines in '+file)
  }
}
console.log('通过 · 发布文件清单和校徽检查',files.length)
const online=process.argv[2]
const base='/campus-test/'
const local=online?null:await preview({mode:'pages',base,preview:{host:'127.0.0.1',port:5374,strictPort:false}})
const url=online||local.resolvedUrls.local[0]
const browser=await chromium.launch({channel:process.env.QA_BROWSER||'chromium',
  args:['--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--no-proxy-server']})
const page=await browser.newPage({viewport:{width:1920,height:1080}})
page.setDefaultTimeout(120000)
const errors=[],loaded=new Set()
page.on('pageerror',e=>errors.push(e.message.slice(0,260)))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,240))})
page.on('response',r=>{
  if(!/^https?:/.test(r.url()))return
  if(!r.url().startsWith(url)||r.status()>=400)errors.push([r.status(),r.url().slice(0,240)])
  else loaded.add(r.url().slice(url.length))
})
const q=s=>page.locator(s),click=s=>q(s).click()
const settled=()=>q('.scene-transition[data-active=true]').waitFor({state:'detached'})
const dest=process.env.PAGES_CAPTURES
if(dest)mkdirSync(dest,{recursive:true})
async function shot(name){
  await settled()
  if(dest)await page.screenshot({path:join(dest,name+'.png')})
  assert.deepEqual(errors,[])
  console.log('通过 ·',name)
}
async function visit(id){
  await click('[data-tool=visit]')
  await click('[data-go='+id+']')
  await q('.world[data-room='+id+']').waitFor()
  await settled()
}
try{
  console.log(url)
  const response=await page.goto(url,{waitUntil:'domcontentloaded',timeout:120000})
  assert.equal(response.status(),200)
  await q('.demo-badge').waitFor()
  assert.match(await q('.demo-badge').innerText(),/数据模拟/)
  assert.equal(await q('.campus-seal,[alt*=校徽],.city img').count(),0)
  await q('.world[data-ready=true][data-buildings=blender][data-trees=ready] canvas').first().waitFor()
  await shot('campus')
  for(const [i,layer] of [[1,'people'],[2,'energy'],[0,'overview']]){
    await q('.layers button').nth(i).click()
    await q('.stage[data-tab='+layer+']').waitFor()
  }
  await click('.enter button')
  await q('.world[data-walker=ready][data-mode=third][data-student=male]').waitFor()
  await settled()
  await click('button[data-student=female]')
  await q('.world[data-walker=ready][data-student=female]').waitFor()
  await shot('walk')
  await visit('hall')
  await click('[data-interact]')
  await click('[data-listen]')
  await q('.lecture p [data-spoken=true]').waitFor()
  await shot('classroom')
  await click('.tourbar > button:first-child')
  await q('.world[data-room=outside]').waitFor()
  await settled()
  await visit('library')
  await click('[data-interact]')
  await click('[data-book="1"]')
  await click('[data-borrow]')
  await click('[data-read]')
  await q('.world[data-motion=read]').waitFor()
  await shot('library')
  await page.goto(url+'?fallback')
  await q('.poster').evaluate(img=>img.decode())
  assert.equal(await q('.campus-seal,.city img').count(),0)
  assert.ok([...loaded].every(f=>!/identity|wordmark/.test(f)))
  await shot('fallback')
  console.log('通过 ·',loaded.size,'项网络资源')
}finally{
  if(errors.length)console.error(errors.slice(0,8))
  await browser.close()
  await local?.close()
}
