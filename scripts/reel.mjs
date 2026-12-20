// Run after capturing successive builds with scripts/capture-film.mjs.
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync,copyFileSync,mkdirSync,existsSync} from 'node:fs'
import {join} from 'node:path'
const [dir,...takes]=process.argv.slice(2)
if(!dir||!takes.length)throw Error('node scripts/reel.mjs dist/footage take1 take2 ...')
mkdirSync(dir,{recursive:true})
const review=new Map()
if(existsSync('qa/film.json')){
  const data=JSON.parse(readFileSync('qa/film.json','utf8'))
  for(const take of data.rounds)for(const clip of take.shots)review.set(clip.sha256,{decision:clip.decision,reason:clip.reason})
}
const playlist=takes.map((folder,i)=>{
  const entries=JSON.parse(readFileSync(join(folder,'index.json'),'utf8'))
  return entries.map(shot=>{
    const file='v'+(i+1)+'-'+shot.file
    copyFileSync(join(folder,shot.file),join(dir,file))
    const digest=createHash('sha256').update(readFileSync(join(dir,file))).digest('hex')
    return {...shot,file,review:review.get(digest)}
  })
})
writeFileSync(join(dir,'index.html'),`<!doctype html><html lang="zh-CN">
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>共青学院 · 实时漫游回放</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#07151a;color:#ecfaf7;font:15px system-ui,sans-serif;display:grid;min-height:100dvh;place-items:center}
main{width:min(94vw,calc((100dvh - 195px)*1.778),1580px);min-width:min(94vw,600px)}
header,nav,footer{display:flex;align-items:center;flex-wrap:wrap;gap:8px}
header,footer{justify-content:space-between;margin:20px 0}
h1{font-size:22px;margin:0;font-weight:560;letter-spacing:.04em}
h1 span{color:#94b8b6;font-size:14px;font-weight:400;margin-left:12px}
button{padding:8px 15px;border:1px solid #365350;background:transparent;border-radius:5px;font:inherit;color:#b5cecc;cursor:pointer}
button[aria-pressed=true]{color:#08231e;background:#85e3c7;border-color:transparent}
button:hover{border-color:#bdfbe9}
video{display:block;aspect-ratio:16/9;background:#040b0f;width:100%;border-radius:6px}
footer{font-size:14px;color:#a0baba}
strong{font-weight:500;color:#8ce7ce}
details{margin:6px 0 16px;color:#b0c9c8;font-size:14px}
summary{color:#89dec7;cursor:pointer;width:max-content}details p{max-width:62em;line-height:1.7}
@media(max-width:640px){button{font-size:13px;padding:6px 9px}nav{gap:5px}}
</style>
<main>
<header><h1>共青学院<span>实时漫游回放</span></h1>
<nav id="views" aria-label="场景"><button>校园主路</button><button>教学楼</button><button>图书馆</button></nav></header>
<video muted autoplay controls playsinline loop aria-label="实时场景录屏"></video>
<footer><nav id="rounds" aria-label="录制轮次">${playlist.map((_,i)=>'<button>第 '+(i+1)+' 轮</button>').join('')}</nav><span id="detail"></span><strong>实时 3D 录屏 · 模拟校园</strong></footer>
<details><summary>查看本段盲评意见</summary><p></p></details>
</main>
<script>
const clips=${JSON.stringify(playlist)}
const video=document.querySelector('video'),detail=document.querySelector('#detail')
let view=0,round=clips.length-1
function select(){
 for(const [element,key] of [['#views',view],['#rounds',round]]){
  document.querySelectorAll(element+' button').forEach((b,i)=>{
   b.setAttribute('aria-pressed',String(i===key))
   b.onclick=()=>{if(element==='#views')view=i;else round=i;select()}
  })
 }
 const clip=clips[round][view]
 const panel=document.querySelector('details')
 panel.hidden=!clip.review
 if(clip.review)panel.querySelector('p').textContent='判定为 '+clip.review.decision+'。'+clip.review.reason+' 评审依据本段录屏的 5 张解码帧，取样时间为 '+clip.sampleTimes.map(t=>t.toFixed(2)).join('、')+' 秒。'
 detail.textContent='1920 × 1080　·　'+clip.frames+' 帧　·　'+(clip.from&&clip.to!==clip.from?'行走跟拍':'横移环视')
 video.src=clip.file
 video.play().catch(()=>{})
}
select()
</script></html>`)
