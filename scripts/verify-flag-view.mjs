import {inspectFlag} from './flag-camera.mjs'

await inspectFlag('flag',async({frame,key,wait,aim,move,aimAtFlag})=>{
  await frame('front')
  await key('h')
  await wait('[data-holo="1.00"]')
  await frame('hologram')
  await key('h')
  await wait('[data-holo="0.00"]')
  await aim(0,0)
  await move('A',0,-9.4)
  await move('W',2,24.1)
  await move('D',0,-6.42)
  await aimAtFlag()
  await frame('back')
},{roam:true})
