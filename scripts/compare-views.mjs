import {execFileSync,spawnSync} from 'node:child_process'
import sharp from 'sharp'
import {readFileSync,writeFileSync} from 'node:fs'
const old='fed4dee4856b78008c04fd38fbee5e4075a4e952'
const scenes=[
  ['路面积水','third','weather-rain','晴天','降雨积水'],
  ['雨转雪','weather-rain','weather-snow','雨中倒影','积雪结冰'],
  ['落地反馈','water-landing','snow-landing','水花与涟漪','雪花与脚印'],
  ['湖面消融','frozen-lake','thaw','冰封湖面','晴后消融'],
  ['昼夜','third','night','下午','夜间亮灯']
]
// Weather comparisons are also available in a source archive without Git history.
if(spawnSync('git',['cat-file','-e',old+':qa/overview.png']).status===0){
  for(const [name,key] of [['总览','overview'],['长廊','gallery'],['人物','female-front'],['阅读','reading'],['图书馆','library-room'],['听课','lesson'],['教室','classroom'],['漫游','third']])
    scenes.unshift([name,'old-'+key,({overview:'dashboard-live',reading:'library-live','library-room':'library-entry',lesson:'lesson-voice'})[key]??key,'历史画面','实时场景'])
}
const sources={}
for(const id of new Set(scenes.flatMap(s=>s.slice(1,3)))){
  const bytes=id.startsWith('old-')?execFileSync('git',['show',old+':qa/'+id.slice(4)+'.png'],{maxBuffer:8e6}):readFileSync('qa/'+id+'.png')
  const data=await sharp(bytes).jpeg({quality:94,chromaSubsampling:'4:4:4'}).toBuffer()
  sources[id]='data:image/jpeg;base64,'+data.toString('base64')
}
writeFileSync('dist/compare.html',`<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>共青学院 · 三维校园场景对比</title>
<style>
*{box-sizing:border-box}body{margin:0;min-height:100dvh;display:grid;place-items:center;background:#031520;color:#e5f2f3;font:15px system-ui,sans-serif}
main{width:min(95%,calc((100dvh - 168px)*1.778),1800px)}header,nav,footer{display:flex;align-items:center;flex-wrap:wrap;gap:8px}
header,footer{justify-content:space-between;margin:17px auto}h1{font-size:clamp(16px,1.7vw,25px);letter-spacing:.03em;margin:0}
button{background:#0d303e;color:inherit;padding:9px 12px;border:0;font:inherit;cursor:pointer;border-radius:6px}
button[aria-pressed=true]{color:#012328;background:#81e0c7}figure{margin:0;position:relative;aspect-ratio:16/9;overflow:hidden;border-radius:8px;--split:47%}
img,input{width:100%;height:100%;position:absolute;inset:0;user-select:none}img{pointer-events:none}
#before{clip-path:inset(0 calc(100% - var(--split)) 0 0)}
input{margin:0;opacity:0;cursor:ew-resize;touch-action:pan-y}
figure:focus-within{outline:2px solid #79e6c1}i{position:absolute;top:0;bottom:0;left:var(--split);width:2px;background:white;pointer-events:none;box-shadow:0 0 10px #0009}
i:before{content:'‹ ›';display:grid;place-items:center;font:700 19px system-ui;position:absolute;top:50%;left:1px;transform:translate(-50%,-50%);width:36px;height:36px;background:white;color:#073547;border-radius:50%;box-shadow:0 0 8px #0007}
footer,p{font-size:14px;color:#a3bcc8}footer strong{color:#79e6c1}p{margin:0}
@media(max-width:800px){main{width:96vw}button{font-size:13px;padding:7px 11px}footer p{order:3;width:100%}}
</style>
<main><header><h1>共青学院 · 三维校园</h1><nav>${scenes.map(([label])=>'<button>'+label+'</button>').join('')}</nav></header>
<figure><img id="after" alt="新版"><img id="before" alt="旧版"><i></i><input aria-label="左侧画面显示比例" type="range" min="0" value="47" max="100"></figure>
<footer><span>左侧 · 上一版</span><p></p><strong>右侧 · 新版实时场景</strong></footer></main>
<script>
const scenes=${JSON.stringify(scenes)},files=${JSON.stringify(sources)},q=s=>document.querySelector(s),buttons=[...document.querySelectorAll('button')]
q('input').oninput=e=>q('figure').style.setProperty('--split',e.target.value+'%')
buttons.forEach((b,i)=>b.onclick=()=>{
 buttons.forEach(t=>t.setAttribute('aria-pressed',String(b===t)))
 const [,left,right,a,bLabel]=scenes[i]
 q('#before').src=files[left];q('#after').src=files[right]
 q('#before').alt=a;q('#after').alt=bLabel
 q('footer span').textContent='左侧 · '+a
 q('footer strong').textContent='右侧 · '+bLabel
 q('p').textContent='实时场景截图 · 左右拖动分界线查看细节'
})
buttons[0].click()
</script></html>`)

