import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Color} from 'three'
import ts from 'typescript'

// Record the production drawing commands in flag-grid units, without a browser.
const source=readFileSync(new URL('../src/nationalFlag.ts',import.meta.url),'utf8')
const {outputText}=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}})
const {field,drawNationalFlag}=await import('data:text/javascript;base64,'+Buffer.from(outputText).toString('base64'))
const canvas={width:960,height:640},stars=[]
const rgb=style=>new Color(style).getHexString().match(/../g).map(c=>parseInt(c,16))
let sx=1,sy=1,red=false,path
drawNationalFlag({
  canvas,
  scale(x,y){sx*=x;sy*=y},
  fillRect(x,y,w,h){
    assert.deepEqual([x*sx,y*sy,w*sx,h*sy],[0,0,canvas.width,canvas.height])
    const [r,g,b]=rgb(this.fillStyle)
    assert.ok(r>170&&g<95&&b<95,'Expected red field')
    assert.equal(stars.length,0,'Background must precede stars')
    red=true
  },
  beginPath(){path=[]},
  moveTo(x,y){this.lineTo(x,y)},
  lineTo(x,y){path.push([x*sx/32,y*sy/32])},
  closePath(){},
  fill(){
    const [r,g,b]=rgb(this.fillStyle)
    assert.ok(red&&r>190&&g>160&&b<120,'Expected yellow stars over red')
    assert.equal(path.length,10)
    stars.push(path)
  }
})

// Derive the inner radius independently using the sine rule.
const inner=Math.sin(Math.PI/10)/Math.sin(3*Math.PI/10),epsilon=1e-5
assert.ok(Math.abs(field.width/field.height-1.5)<epsilon,'Expected a 3:2 flag')
assert.equal(stars.length,5)
for(const [cx,cy,r] of [[5,5,3],[10,2,1],[12,4,1],[12,7,1],[10,9,1]]){
  const direction=r===3?-Math.PI/2:Math.atan2(5-cy,5-cx)
  const tip=([x,y])=>Math.hypot(x-cx-r*Math.cos(direction),y-cy-r*Math.sin(direction))<epsilon
  const points=stars.find(path=>path.some(tip))
  assert.ok(points,'Missing or misaligned tip at ('+cx+','+cy+')')
  // Accept either winding and any initial vertex, but require the full contour.
  const start=points.findIndex(tip)
  const match=[1,-1].some(sign=>points.every(([x,y],i)=>{
    const angle=direction+sign*(i-start)*Math.PI/5
    const radius=(i-start)%2?r*inner:r
    return Math.hypot(x-cx-radius*Math.cos(angle),y-cy-radius*Math.sin(angle))<epsilon
  }))
  assert.ok(match,'Wrong position or shape at ('+cx+','+cy+')')
}
console.log('通过 · 国旗红黄配色、30×20 网格、五颗星的位置、内外半径和朝向')
