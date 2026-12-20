import {chromium} from 'playwright'
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import sharp from 'sharp'

// Use the same offline build, flight path and crop for all flag inspections.
export async function inspectFlag(prefix,inspect,{roam=false}={}){
  const url='dist/index.html',timeZone='Asia/Shanghai'
  const report={timeZone,testedAt:new Date().toLocaleString('sv-SE',{timeZone}),status:'未测试',
    sha256:createHash('sha256').update(readFileSync(url)).digest('hex'),frames:{},errors:[]}
  const b=await chromium.launch({channel:process.env.QA_BROWSER||'chromium',args:['--enable-webgl','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
  const p=await b.newPage({viewport:{width:1920,height:1080},offline:true,reducedMotion:'no-preference'})
  p.setDefaultTimeout(65000)
  p.on('pageerror',e=>report.errors.push(e.message.slice(0,200)))
  p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(0,220))})
  const world=p.locator('.world')
  const wait=s=>p.locator('.world'+s).waitFor()
  const arrive=()=>p.locator('.scene-transition[data-active=true]').waitFor({state:'detached'})
  const key=k=>p.keyboard.press(k)
  const position=async()=> (await world.getAttribute('data-player')).split(',').map(Number)

  // Stop each leg on a rendered frame to allow for different machine speeds.
  async function move(code,axis,to){
    await p.evaluate(async({code,axis,to})=>{
      const el=document.querySelector('.world')
      const coord=()=>+el.dataset.player.split(',')[axis]
      const dir=Math.sign(to-coord())
      const press=type=>window.dispatchEvent(new KeyboardEvent(type,{code:'Key'+code,key:code.toLowerCase(),bubbles:true}))
      const end=performance.now()+6000
      press('keydown')
      try{
        while((to-coord())*dir>0){
          await new Promise(requestAnimationFrame)
          if(performance.now()>end)throw Error('Motion blocked at '+el.dataset.player)
        }
      }finally{press('keyup')}
    },{code,axis,to})
  }
  let yaw=0,pitch=-.55
  async function aim(nextYaw,nextPitch){
    const dx=Math.round((nextYaw-yaw)/.0046),dy=Math.round((pitch-nextPitch)/.0038)
    if(Math.max(Math.abs(dx),Math.abs(dy))<3)return
    await p.mouse.move(760,555)
    await p.mouse.down()
    await p.mouse.move(760+dx,555+dy)
    await p.mouse.up()
    yaw+=dx*.0046
    pitch-=dy*.0038
    await p.waitForTimeout(550)
  }
  async function aimAtFlag(){
    const [x,y,z]=await position()
    const dx=-6.08-x,dz=z-29
    const angle=Math.atan2(dx,dz)
    await aim(angle< -Math.PI/2?angle+2*Math.PI:angle,Math.atan2(11.89-y,Math.hypot(dx,dz)))
  }
  async function frame(name){
    const clip={x:444,y:182,width:1032,height:716}
    const png=await p.screenshot({path:'qa/'+prefix+'-'+name+'.png',clip})
    const bytes=await sharp(png).removeAlpha().raw().toBuffer()
    let red=0,left=0,right=0
    for(let j=0;j<bytes.length;j+=3){
      const r=bytes[j],g=bytes[j+1],b=bytes[j+2]
      if(r>115&&r>g*1.65&&r>b*1.5)red++
      if(r>138&&g>117&&r>b*1.6&&g>b*1.45){
        if((j/3)%clip.width<clip.width/2)left++
        else right++
      }
    }
    report.frames[name]={position:await position(),red,left,right}
    console.log(name,report.frames[name])
  }
  try{
    await p.goto(pathToFileURL(url).href)
    await wait('[data-ready=true]')
    await arrive()
    await key('v')
    await wait('[data-mode=third][data-walker=ready]')
    await arrive()
    if(roam)await p.screenshot({path:'qa/'+prefix+'-roam.png'})
    await key('f')
    await wait('[data-mode=fly]')
    await arrive()
    await p.locator('.mini select').selectOption('admin')
    await arrive()
    await p.mouse.move(850,650)
    await move('A',0,-5.86)
    await move('Q',1,12.38)
    await move('W',2,34.45)
    await aimAtFlag()
    await inspect({p,world,report,key,wait,aim,aimAtFlag,move,frame})
    assert.deepEqual(report.errors,[])
    for(const [name,s] of Object.entries(report.frames)){
      assert.ok(s.red>40000,name+' red cloth')
      const [near,far]=name==='back'?[s.right,s.left]:[s.left,s.right]
      assert.ok(near>1300&&near>far*1.5,name+' gold at hoist')
    }
    report.status='通过'
  }catch(error){
    report.status='阻塞'
    report.errors.push(error.message.slice(0,450))
    throw error
  }finally{
    writeFileSync('qa/'+prefix+'.json',JSON.stringify(report,null,2)+'\n')
    await b.close()
  }
}
