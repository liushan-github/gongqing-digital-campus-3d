// Usage: node scripts/verify-running.mjs [campus.html [report.json]]
// Compare rendered frames on the flat main avenue, without reduced motion.
// Measure by distance, so a slow GPU still covers complete cycles of the gait.
import {chromium} from 'playwright'
import {Matrix4,Vector3} from 'three'
import {createHash} from 'node:crypto'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {dirname} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

const source=process.argv[2]||'dist/index.html'
const destination=process.argv[3]||'qa/running.json'
const viewport={width:1920,height:1080}
const timeZone='Asia/Shanghai'
const route={warmupMetres:6,sampleMetres:12,landmark:[0,24,-4]}
const thresholds={verticalMm:3,lateralMm:3,projectionPx:1}
const sha256=createHash('sha256').update(readFileSync(source)).digest('hex')
const browser=await chromium.launch({channel:process.env.QA_BROWSER||'chromium',
  args:['--enable-webgl','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const report={timeZone,testedAt:new Date().toLocaleString('sv-SE',{timeZone}),browser:browser.version(),
  sha256,viewport,route,thresholds,
  status:'未测试',errors:[],modes:{}}
const peak=values=>Math.max(...values)-Math.min(...values)
const round=x=>+x.toFixed(3)
const vector=a=>new Vector3().fromArray(a)
const matrix=a=>new Matrix4().fromArray(a)

function measure(samples){
  const first=samples[0],last=samples.at(-1)
  const forward=vector(last.player).sub(vector(first.player)).normalize()
  const right=new Vector3(-forward.z,0,forward.x)
  const initial=matrix(first.projection).multiply(matrix(first.view))
  const dx=[],dy=[],height=[],lateral=[]
  for(const s of samples){
    const eye=vector(s.camera),position=vector(s.player)
    const view=matrix(s.view)
    // Reject shadow or reflection matrices. The camera dataset rounds to mm.
    assert.ok(eye.distanceTo(new Vector3().setFromMatrixPosition(view.clone().invert()))<.002)
    const offset=eye.sub(position)
    height.push(offset.y)
    lateral.push(offset.dot(right))
    // Reproject the same administration building point with ideal translation
    // only. Subtraction removes normal perspective flow as the runner advances.
    const actual=vector(route.landmark).applyMatrix4(view).applyMatrix4(matrix(s.projection))
    const ideal=vector(route.landmark).sub(position).add(vector(first.player)).applyMatrix4(initial)
    dx.push((actual.x-ideal.x)*viewport.width/2)
    dy.push((actual.y-ideal.y)*viewport.height/2)
  }
  const range={verticalMm:round(peak(height)*1000),lateralMm:round(peak(lateral)*1000),
    projectedXPx:round(peak(dx)),projectedYPx:round(peak(dy))}
  const ok=range.verticalMm<=thresholds.verticalMm&&range.lateralMm<=thresholds.lateralMm&&
    Math.max(range.projectedXPx,range.projectedYPx)<=thresholds.projectionPx
  const endpoints=[first,last].map(({camera,player,motion,speed,frame})=>({frame,camera,player,motion,speed}))
  return {status:ok?'通过':'阻塞',samples:samples.length,metres:round(vector(first.player).distanceTo(vector(last.player))),
    endpoints,peakToPeak:range}
}

try{
  const page=await browser.newPage({viewport,offline:true,reducedMotion:'no-preference'})
  page.setDefaultTimeout(90000)
  page.on('pageerror',e=>report.errors.push(e.message.slice(0,200)))
  page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(0,200))})
  // Read matrices submitted to the main viewport, including the HDR path.
  // No readPixels, synchronous GPU queries or changes to the running app.
  await page.addInitScript(()=>{
    const gl=WebGL2RenderingContext.prototype,names=new WeakMap(),sizes=new WeakMap()
    const location=gl.getUniformLocation,viewport=gl.viewport,upload=gl.uniformMatrix4fv
    const camera=window.runningMatrices={}
    gl.getUniformLocation=function(program,name){
      const result=location.call(this,program,name)
      if(result&&(name==='viewMatrix'||name==='projectionMatrix'))names.set(result,name)
      return result
    }
    gl.viewport=function(x,y,w,h){
      sizes.set(this,[w,h])
      return viewport.call(this,x,y,w,h)
    }
    gl.uniformMatrix4fv=function(slot,transpose,value,...rest){
      const name=names.get(slot),size=sizes.get(this)
      if(name&&size&&size[0]===this.drawingBufferWidth&&size[1]===this.drawingBufferHeight){
        if(name==='projectionMatrix'&&value[11]===-1)camera.projection=Array.from(value)
        if(name==='viewMatrix'&&value[14]!==0)camera.view=Array.from(value)
      }
      return upload.call(this,slot,transpose,value,...rest)
    }
  })
  await page.goto(pathToFileURL(source).href)
  await page.locator('.world[data-ready=true]').waitFor()
  await page.locator('.enter button').click()
  await page.locator('.world[data-walker=ready][data-mode=third]').waitFor()
  await page.locator('.scene-transition[data-active=true]').waitFor({state:'detached'})
  for(const mode of ['third','first']){
    if(mode==='first')await page.keyboard.press('v')
    await page.locator('.world[data-mode='+mode+']').waitFor()
    await page.keyboard.press('r')
    await page.waitForFunction(()=>document.querySelector('.world').dataset.player.endsWith(',95.000'))
    await page.keyboard.down('Shift')
    await page.keyboard.down('w')
    try{
      const samples=await page.evaluate(async({mode,warmupMetres,sampleMetres})=>{
        const s=document.querySelector('.world').dataset,out=[]
        const start=performance.now()
        let last
        while(performance.now()-start<45000){
          await new Promise(requestAnimationFrame)
          if(last===s.metrics)continue
          last=s.metrics
          const player=s.player.split(',').map(Number)
          if(95-player[2]<warmupMetres)continue
          if(s.mode!==mode||s.motion!=='run'||s.surface!=='road'||+s.speed<4)
            throw Error('Unexpected run state '+[s.mode,s.motion,s.surface,s.speed])
          out.push({frame:parseInt(last),camera:s.camera.split(',').map(Number),player,
            motion:s.motion,speed:Number(s.speed),...window.runningMatrices})
          if(out[0].player[2]-player[2]>=sampleMetres)return out
        }
        throw Error('Runner did not complete the flat route')
      },{mode,...route})
      assert.ok(samples.length>=20)
      const result=report.modes[mode]=measure(samples)
      console.log(mode,result.status,result.samples,result.peakToPeak)
    }finally{
      await page.keyboard.up('w')
      await page.keyboard.up('Shift')
    }
  }
  const ok=Object.values(report.modes).every(m=>m.status==='通过')&&!report.errors.length
  report.status=ok?'通过':'阻塞'
  if(!ok)process.exitCode=1
}catch(e){
  report.status='阻塞'
  report.errors.push(String(e).slice(0,300))
  console.error(e)
  process.exitCode=1
}finally{
  await browser.close()
  mkdirSync(dirname(destination),{recursive:true})
  writeFileSync(destination,JSON.stringify(report,null,2)+'\n')
}
