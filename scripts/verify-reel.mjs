import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {join} from 'node:path'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

const root=process.argv[2]??'dist/footage'
const browser=await chromium.launch({channel:'chromium',args:['--disable-gpu','--autoplay-policy=no-user-gesture-required']})
try{
  const page=await browser.newPage({offline:true,viewport:{width:1440,height:900}})
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  await page.goto(pathToFileURL(join(root,'index.html')).href)
  const rounds=page.locator('#rounds button'),views=page.locator('#views button')
  const count=await rounds.count()
  assert.ok(count>=1)
  assert.equal(await views.count(),3)
  for(let i=0;i<count;i++){
    await rounds.nth(i).click()
    for(let j=0;j<3;j++){
      await views.nth(j).click()
      const name='v'+(i+1)+'-'+'ABC'[j]
      await page.waitForFunction(id=>{
        const v=document.querySelector('video')
        if(v.error)throw Error(v.error.message)
        return v.currentSrc.includes('/'+id+'.')&&v.readyState>=2&&v.currentTime>0&&!v.paused
      },name)
      const [file,w,h]=await page.locator('video').evaluate(v=>[v.currentSrc.split('/').pop(),v.videoWidth,v.videoHeight])
      assert.deepEqual([w,h],[1920,1080])
      if(process.argv.includes('--reviews')){
        assert.ok(await page.locator('details summary').isVisible())
        assert.ok((await page.locator('details p').textContent()).includes('5 张解码帧'))
      }
      console.log(file,createHash('sha256').update(readFileSync(join(root,file))).digest('hex'))
    }
  }
  assert.deepEqual(errors,[])
  console.log('通过',3*count)
}finally{await browser.close()}
