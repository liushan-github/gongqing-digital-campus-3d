import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync} from 'node:fs'
const old='4a2872d53d08e951427f111318a96980ff3577fb'
const scenes=['fly','third','overview']
const png=data=>'data:image/png;base64,'+data.toString('base64')
const sources=scenes.map(key=>[png(execFileSync('git',['show',old+':qa/'+key+'.png'],{maxBuffer:8e6})),png(readFileSync('qa/'+key+'.png'))])
writeFileSync('dist/compare.html',`<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>共青学院 · 三维校园版本对比</title>
<style>
*{box-sizing:border-box}body{margin:0;min-height:100dvh;display:grid;place-items:center;background:#031520;color:#e5f2f3;font:15px system-ui,sans-serif}
main{width:min(95%,calc((100dvh - 168px)*1.778),1800px)}header,nav,footer{display:flex;align-items:center;flex-wrap:wrap;gap:8px}
header,footer{justify-content:space-between;margin:17px auto}h1{font-size:clamp(16px,1.7vw,25px);letter-spacing:.03em;margin:0}
button{background:#0d303e;color:inherit;padding:9px 15px;border:0;font:inherit;cursor:pointer;border-radius:6px}
button[aria-pressed=true]{color:#012328;background:#81e0c7}figure{margin:0;position:relative;aspect-ratio:16/9;overflow:hidden;border-radius:8px;--split:47%}
img,input{width:100%;height:100%;position:absolute;inset:0;user-select:none}img{pointer-events:none}
#before{clip-path:inset(0 calc(100% - var(--split)) 0 0)}
input{margin:0;opacity:0;cursor:ew-resize;touch-action:pan-y}
figure:focus-within{outline:2px solid #79e6c1}i{position:absolute;top:0;bottom:0;left:var(--split);width:2px;background:white;pointer-events:none;box-shadow:0 0 10px #0009}
i:before{content:'‹ ›';display:grid;place-items:center;font:700 19px system-ui;position:absolute;top:50%;left:1px;transform:translate(-50%,-50%);width:36px;height:36px;background:white;color:#073547;border-radius:50%;box-shadow:0 0 8px #0007}
footer,p{font-size:14px;color:#a3bcc8}footer strong{color:#79e6c1}p{margin:0}
@media(max-width:800px){main{width:96vw}button{font-size:13px;padding:7px 11px}footer p{order:3;width:100%}}
</style>
<main><header><h1>共青学院 · 三维校园</h1><nav><button>自由飞行</button><button>人物漫游</button><button>校园总览</button></nav></header>
<figure><img id="after" alt="新版"><img id="before" alt="旧版"><i></i><input aria-label="旧版显示比例" type="range" min="0" value="47" max="100"></figure>
<footer><span>左侧 · 旧版</span><p></p><strong>右侧 · Blender 建模版</strong></footer></main>
<script>
const files=${JSON.stringify(sources)},q=s=>document.querySelector(s),buttons=[...document.querySelectorAll('button')]
q('input').oninput=e=>q('figure').style.setProperty('--split',e.target.value+'%')
buttons.forEach((b,i)=>b.onclick=()=>{
 buttons.forEach(t=>t.setAttribute('aria-pressed',String(b===t)))
 q('#before').src=files[i][0];q('#after').src=files[i][1]
 q('p').textContent=i===2?'旧版首页使用鸟瞰图投影，新版直接渲染三维模型。':'同机位网页截图 · 左右拖动分界线查看细节'
})
buttons[0].click()
</script></html>`)

