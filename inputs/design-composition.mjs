import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {mkdir,writeFile,readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const file=(f)=>resolve('design/v2',f);
const base=pathToFileURL(resolve('dist/index.html')).href
const digest=async f=>createHash('sha256').update(await readFile(f)).digest('hex')
const save=(f,obj)=>writeFile(file(f),JSON.stringify(obj,null,2)+'\n')
const lock=JSON.parse(await readFile('design/containers.lock.json','utf8'))
const expected=lock.slots.map(({id,componentId,variant,rect})=>({id,componentId,variant,rect}))
for (const [k,v] of Object.entries(lock.runtime)) assert.equal(await digest('vendor/aether-ui/'+k),v)
const browser=await chromium.launch({channel:'chrome',args:['--enable-webgl','--enable-unsafe-swiftshader']})
try {
const page=await browser.newPage({viewport:{width:1920,height:1080},timezoneId:'Asia/Shanghai',reducedMotion:'reduce'})
page.setDefaultTimeout(10000)
await page.goto(base+'?design')
await page.waitForSelector('.world[data-ready=true]')
await page.evaluate(async()=>{await document.fonts.ready;document.querySelectorAll('svg').forEach(svg=>{svg.pauseAnimations();svg.setCurrentTime(0)})})
await page.waitForTimeout(650)
const opt=process.argv[2]==='aerial'?{name:'design-aerial',image:'aerial.png',width:1296,top:177,places:[['田径场',559,185],['行政大楼',962,285],['教学楼群',1132,599],['篮球场',356,620]]}:{name:'design',image:'campus.png',width:1410,top:136,places:[['田径场',398,279],['行政大楼',895,326],['教学楼群',1245,423],['篮球场',511,680]]}
const photo='data:image/png;base64,'+(await readFile(file(opt.image))).toString("base64")
await page.addStyleTag({content:`
.world {overflow:hidden;cursor:default;background:linear-gradient(180deg,#051829 0%,#062338 40%, #042331 75%,#031522 100%)}
.world img{display:block;position:absolute;left:50%;transform:translateX(-50%);mask-image:linear-gradient(90deg,transparent 0%,#0002 7%,#000b 14%,#000 23%,#000 77%,#000b 86%,#0002 93%,transparent 100%)}
.vignette{background:linear-gradient(180deg,#021528 0%,#031728 12.7%,#04182bea 16%,#041c309e 21%,#041f3330 30%,transparent 38%,transparent 73%,#0215273a 82%,#021627cd 94%,#021426 99%),linear-gradient(90deg,#031726 0%,#031a2b96 21%,transparent 31%,transparent 69%,#031a2b96 79%,#031726 100%)}
.headline>div {color:#d1eef6;text-shadow:0 1px 6px #021623}
.pin {visibility:visible;color:#f4fffc;border-color:#80f5d4bf;background:linear-gradient(#0d4752f5,#072533f7);font-weight:500;letter-spacing:.07em;box-shadow:0 3px 13px #00152555, inset 0 0 12px #5af7c213}
.pin:before{background:#95ffe6;width:1px}
.pin:after{animation:none;background:#e2fff8;box-shadow:0 0 0 4px #00f4b555,0 0 0 1px #2de7ae,0 0 13px #00ffcb}
`})
if(opt.image==='aerial.png')await page.addStyleTag({content:'.world img{mask-image:linear-gradient(90deg,transparent,#0009 9%,#000 17%,#000 83%,#0009 91%,transparent),linear-gradient(transparent,#000 17%,#000 84%,transparent 100%);mask-composite:intersect}.vignette{background:linear-gradient(#031728 0%,#031728 16%,#03182992 22%,#041f3322 30%,transparent 38%,transparent 72%,#02152730 82%,#021627b0 92%,#021426 100%),linear-gradient(90deg,#031726 0%,#031a2b96 21%,transparent 32%,transparent 68%,#031a2b96 79%,#031726 100%)}'})
const markers=await page.evaluate(async({photo,opt})=>{
 const original=document.querySelector('.stage'),stage=original.cloneNode(true);
 original.replaceWith(stage);
 const world=stage.querySelector('.world');
 const scene=new Image();scene.src=photo;scene.alt="南昌大学共青学院·蓝调时刻校园主轴效果图";scene.style.width=opt.width+'px';scene.style.top=opt.top+'px'
 world.replaceChildren(scene);await scene.decode()
 stage.querySelectorAll('.pin').forEach(p=>p.remove())
 const s=opt.width/scene.naturalWidth
 
 const sign=document.createElement('span')
 sign.className='university-sign'
 sign.innerText='南昌大学'
 const roof=opt.image==='aerial.png'?{x:970,y:359,shear:0.065,px:17,space:1.7}:{x:909,y:380,shear:0,px:17,space:3.2}
 sign.style.cssText='position:absolute;left:'+roof.x+'px;top:'+roof.y+'px;font-family:"Kaiti SC","STKaiti","PingFang SC",sans-serif;font-size:'+roof.px+'px;line-height:1;font-weight:800;color:#ef6351;letter-spacing:'+roof.space+'px;transform-origin:0 0;transform:matrix(1,'+roof.shear+',-.05,1,0,0);text-shadow:0 1px #430f0e,1px 0 #772322,0 1px 3px #090b08,0 0 6px #060907;white-space:nowrap'
 world.appendChild(sign)
 await document.fonts.ready
 const pins=[]
 for(const [name,cx,cy] of opt.places) {
   const pin=document.createElement('button');pin.className='pin';pin.innerText=name;stage.append(pin);
   const x=Math.round(960-opt.width/2+cx*s),y=Math.round(opt.top+cy*s);
   const rect=[Math.round(x-pin.offsetWidth/2),Math.round(y-pin.offsetHeight-26),pin.offsetWidth,pin.offsetHeight]
   pin.style.transform='translate3d('+rect[0]+'px,'+rect[1]+'px,0)'
   pins.push({name,point:[x,y],rect})
 }
 return pins
},{photo,opt})
assert.equal(await page.locator('.university-sign').innerText(),'南昌大学')
const slots=await page.locator('.dv-slot').evaluateAll(slots=>slots.map(x=>{
    const c=x.querySelector('[data-header-variant]')||x.querySelector('[data-frame-variant]')
    const v=c.dataset.headerVariant||c.dataset.frameVariant
    const r=(x.querySelector('header')||c).getBoundingClientRect()
    return {id:x.dataset.slot,componentId:(c.dataset.headerVariant?'header-':'frame-')+v,variant:v,rect:[r.x,r.y,r.width,r.height].map(Math.round)}
  }))
assert.deepEqual(slots,expected)
for (const {rect:[x,y,w,h]} of markers) {assert(x>426&&x+w<1494&&y>218&&y+h+32<960)}
for (const a of markers) for (const b of markers) if(a!==b) {
 const [x,y,w,h]=a.rect,[xx,yy,ww,hh]=b.rect
 assert(x+w<xx||xx+ww<x||y+h+32<yy||yy+hh+32<y)
}
await page.screenshot({path:file(opt.name+'.png'),animations:'disabled'})
await page.addStyleTag({content:'.pin{display:none!important}.instruments button:nth-child(5){color:#d5f4ff!important}'})
await page.screenshot({path:file(opt.name+'-clean.png'),animations:'disabled'})
const log={candidateId:opt.image==='aerial.png'?'gongqing-v2-aerial':'gongqing-v2-axis',roofText:await page.locator('.university-sign').innerText(),sourceSha256:await digest(file(opt.name+'.png')),cleanSha256:await digest(file(opt.name+'-clean.png')),sceneSha256:await digest(file(opt.image)),library:lock.repository,revision:lock.revision,canvas:lock.canvas,mode:'LIBRARY_COMPOSITE',type:'static-design',testedAt:new Date().toLocaleString('sv-SE',{timeZone:'Asia/Shanghai'}),timezone:'Asia/Shanghai',containerCheck:'通过',pinLayout:'通过',runtime3D:'未测试',slots,markers}
console.log(log);await save(opt.name+'-proof.json',log)
}finally{await browser.close()}
