import assert from 'node:assert/strict'
import {inspectFlag} from './flag-camera.mjs'

await inspectFlag('flag-weather',async({p,world,wait,frame,report})=>{
  const weather=p.locator('.tourbar [data-tool=weather]')
  const pause=p.locator('.tourbar [aria-label=暂停动效]')
  const resume=p.locator('.tourbar [aria-label=播放动效]')
  const read=()=>world.evaluate(({dataset:s})=>({
    wind:+s.flagWind,phase:+s.flagPhase,tip:+s.flagTip,camera:s.camera,minutes:s.minutes
  }))
  const {camera,minutes}=await read()
  for(const [id,target] of [['mist',.18],['clear',.32],['rain',1]]){
    await weather.click()
    await p.locator('button[data-weather='+id+']').click()
    await wait('[data-weather='+id+']')
    await weather.click()
    await p.locator('.timeline input').waitFor({state:'hidden'})
    await p.waitForFunction(target=>Math.abs(+document.querySelector('.world').dataset.flagWind-target)<.012,
      target,{timeout:15000})

    // Sample one simulated cycle. Recording just the tip in the page avoids
    // one screenshot encode and one browser round trip per animation frame.
    const cycle=await world.evaluate(async({dataset:s})=>{
      const start=+s.flagPhase,deadline=performance.now()+10000
      let min=+s.flagTip,max=min,n=1,phase=start
      while(phase-start<2*Math.PI){
        await new Promise(requestAnimationFrame)
        if(performance.now()>deadline)throw Error('Flag phase stalled in '+s.weather)
        if(+s.flagPhase===phase)continue
        phase=+s.flagPhase
        min=Math.min(min,+s.flagTip)
        max=Math.max(max,+s.flagTip)
        n++
      }
      return {samples:n,radians:+(phase-start).toFixed(3),min,max,span:+(max-min).toFixed(3)}
    })
    assert.ok(cycle.samples>=5&&cycle.span>.004,id+' flag tip should move')

    // Freeze before capturing so the numerical state belongs to the image.
    await pause.click()
    await resume.waitFor()
    await p.waitForTimeout(160)
    const frozen=await read()
    assert.equal(frozen.camera,camera)
    assert.equal(frozen.minutes,minutes)
    assert.ok(Math.abs(frozen.wind-target)<.012,id+' wind did not settle')
    await frame(id)
    await p.waitForTimeout(300)
    assert.deepEqual(await read(),frozen,id+' motion while paused')
    await resume.click()
    await p.waitForFunction(({phase,tip})=>{
      const s=document.querySelector('.world').dataset
      return +s.flagPhase>phase&&+s.flagTip!==tip
    },frozen,{timeout:5000})
    Object.assign(report.frames[id],{...frozen,cycle,pauseResume:true})
    console.log(id,'wind',frozen.wind,'tip span (m)',cycle.span)
  }
})
