import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {existsSync,readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const entry='dist/characters/index.html'
const log={timeZone:'Asia/Shanghai',startedAt:new Date().toLocaleString('sv-SE',{timeZone:'Asia/Shanghai'}),sha256:createHash('sha256').update(readFileSync(entry)).digest('hex'),status:'未测试',checks:[],errors:[]}
const browser=await chromium.launch({channel:existsSync(chromium.executablePath())?'chromium':'chrome',args:['--enable-webgl','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
try{
 const page=await browser.newPage({viewport:{width:1440,height:900},offline:true})
 page.on('pageerror',e=>log.errors.push(e.message.slice(0,130)))
 page.on('request',r=>{if(/^https?:/.test(r.url()))log.errors.push('network')})
 await page.goto(pathToFileURL(entry).href)
 await page.waitForSelector('body[data-ready=true]')
 await page.waitForTimeout(550)
 const shot=async n=>page.screenshot({path:'qa/'+n+'.png'})
 await shot('characters')
 const state=[0,0,false,false,false,false]
 const press=async(label,index,v)=>{
   await page.getByRole('button',{name:label,exact:true}).click()
   state[index]=v
   await page.waitForFunction(s=>document.body.dataset.state===s,state.join())
   log.checks.push(label)
 }
 await press('近看',3,true);await shot('characters-close')
 await press('背面',4,true);await press('线框',5,true)
 await press('女生',0,2);await press('步行',1,1)
 await press('暂停',2,true);await press('继续',2,false)
 await press('男生',0,1)
 state[4]=state[5]=false
 await press('复位',3,false);await press('跑步',1,2)
 await press('双人',0,0)
 await page.waitForTimeout(320)
 await shot('characters-run')
 await press('跳跃',1,3)
 await press('挥手',1,4)
 assert.deepEqual(await page.locator('#motion button').allTextContents(),['待机','步行','跑步','跳跃','挥手','暂停'])
 await press('待机',1,0)
 await page.setViewportSize({width:390,height:844})
 assert.equal(await page.locator('canvas').evaluate(n=>n.clientWidth),390)
 assert.deepEqual(log.errors,[])
 log.status='通过'
} catch(e){log.status='阻塞';console.error(e.message.slice(0,400));process.exitCode=1}
finally{await browser.close();writeFileSync('qa/viewer.json',JSON.stringify(log,null,2)+'\n');console.log(log)}

