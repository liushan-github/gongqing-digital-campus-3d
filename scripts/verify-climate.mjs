import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import ts from 'typescript'

// Exercise the actual state integrator without starting a renderer or writing a build.
const source=readFileSync(new URL('../src/precipitationState.ts',import.meta.url),'utf8')
const {outputText}=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}})
const {createPrecipitationState}=await import('data:text/javascript;base64,'+Buffer.from(outputText).toString('base64'))
const channels=['wetness','snowCover','ice','puddles']
const dry=s=>channels.every(key=>s[key]===0)
const rounded=n=>n.toFixed(3)

function simulation(minutes,framesPerSecond=60){
  const {advance}=createPrecipitationState()
  return (weather,seconds)=>{
    // Sample values after the same amount of elapsed time, independent of frame rate.
    const count=Math.max(1,Math.round(seconds*framesPerSecond))
    let state
    for(let i=0;i<count;i++){
      state=advance(seconds/count,{minutes,weather})
      for(const k of channels){
        assert.ok(state[k]>=0&&state[k]<=1,`${weather} ${minutes} min, ${k} out of range: ${state[k]}`)
      }
      assert.ok(Number.isFinite(state.temperature),'invalid temperature')
    }
    return state
  }
}

function sequence(minutes,fps){
  const run=simulation(minutes,fps)
  const initial=run('clear',0)
  assert.ok(dry(initial)&&dry(run('clear',5)),'clear ground should start and remain dry')

  const damp=run('rain',1),wet=run('rain',1),pool=run('rain',8)
  assert.ok(damp.wetness>.4&&damp.wetness<.8&&damp.puddles===0,'surface should dampen before pooling')
  assert.ok(wet.wetness>damp.wetness&&wet.puddles<.15,'rain did not build a thin reflective film')
  assert.ok(pool.puddles>.9&&pool.wetness>.98&&pool.ice===0,'rain did not accumulate')
  assert.deepEqual(run('snow',0),pool,'paused rain-to-snow transition changed the state')

  const freeze=run('snow',5),packed=run('snow',10)
  assert.ok(freeze.puddles<pool.puddles*.2&&freeze.ice>.5,'standing rainwater did not freeze')
  assert.ok(packed.snowCover>.85&&packed.ice>.75,'sustained snowfall did not produce frozen snow')
  assert.deepEqual(run('clear',0),packed,'paused thaw changed the state')
  const thaw=run('clear',6),meltwater=run('clear',5)
  assert.ok(thaw.ice<packed.ice&&thaw.snowCover<packed.snowCover&&thaw.wetness>packed.wetness,'no meltwater')
  assert.ok(meltwater.puddles>.01&&meltwater.puddles>thaw.puddles,'meltwater did not form pools')
  const residual=run('clear',3)
  assert.ok(!dry(residual),'surface dried before the thaw completed')
  const clear=run('clear',11)
  assert.ok(dry(clear),'ice or moisture remained after 25 seconds of clear weather')
  return {damp,wet,pool,freeze,packed,thaw,meltwater,residual,clear}
}

const snow=new Map()
for(const minutes of [0,360,720,990,1100,1439]){
  const reference=sequence(minutes,60)
  const run=simulation(minutes)
  const flakes=run('snow',1),cover=run('snow',1),fresh=run('snow',3),cold=run('snow',10)
  assert.ok(flakes.snowCover>.05&&cover.snowCover>flakes.snowCover&&cover.snowCover<.35,
    'new snow must accumulate progressively')
  assert.ok(fresh.ice<reference.freeze.ice,'wet ground should freeze faster than dry ground')
  assert.ok(cold.ice>.73&&cold.snowCover>.85&&cold.temperature<0,'no ice after 15 seconds of snow')
  snow.set(minutes,cold)
  const rain=run('rain',10)
  assert.ok(rain.temperature>0&&rain.ice<cold.ice&&rain.puddles>.2,'rain did not thaw accumulated snow')
  // Overnight rain on packed snow can saturate both liquid and frozen stores.
  const runoff=run('clear',25)
  assert.ok(runoff.ice===0&&runoff.snowCover===0&&runoff.puddles<.15,'snow-to-rain runoff did not recede')
  assert.ok(dry(run('clear',7)),'residual water film did not evaporate')

  // A single large step exercises internal substeps. 24/144 Hz also test fractional intervals.
  for(const fps of [0,24,144]){
    const results=sequence(minutes,fps)
    for(const name of Object.keys(reference))for(const key of [...channels,'temperature']){
      const error=Math.abs(reference[name][key]-results[name][key])
      assert.ok(error<.012,`${minutes} min, ${fps} Hz, ${name}.${key}: drift ${error}`)
    }
  }
  console.log(minutes,'min, snow °C',rounded(cold.temperature),'ice',rounded(cold.ice),
    'rain to ice at 5 s',rounded(reference.freeze.ice),'melt pools at 11 s',rounded(reference.meltwater.puddles))
}
assert.ok(snow.get(0).temperature<snow.get(720).temperature&&snow.get(0).ice>snow.get(720).ice,
  'night snow should be colder and freeze faster')

// Pausing holds every quantity even while the weather or time selector changes.
const {advance}=createPrecipitationState()
const held=advance(4,{minutes:990,weather:'rain'})
for(const weather of ['clear','cloud','rain','snow','mist']){
  assert.deepEqual(advance(0,{minutes:0,weather}),held)
}
for(const weather of ['cloud','mist']){
  const run=simulation(720)
  run('rain',10)
  assert.ok(!dry(run(weather,12))&&dry(run(weather,120)),weather+' should allow gradual drying')
}
console.log('通过 · 雨雪切换、昼夜温差、积水结冰、融雪蒸发、暂停及不同步长')
