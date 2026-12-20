// Bundle real offline captures without modifying the campus scene or video.
// node scripts/detail-viewer.mjs [optional reference photo]
import {readFileSync,writeFileSync} from 'node:fs'
const uri=(file,mime)=>'data:'+mime+';base64,'+readFileSync(file).toString('base64')
const mark=uri('public/images/identity/gongqing-campus-wordmark.png','image/png')
const ref=process.argv[2]?uri(process.argv[2],'image/png'):''
const pictures=[
  ['五四主题雕塑','youth'],['金字与圆章','youth-close'],['教学楼西侧','hall-west'],
  ['行政大楼','site-admin'],['第一教学楼','site-hall'],['图书馆外立面','site-library'],['实验楼','site-lab'],
  ['图书馆校徽','library-wall'],['阅读区吊牌','library-sign'],['书架索引','library-index'],
  ['投影幕','class-screen'],['教室门','class-door'],['疏散灯箱','class-exit'],['墙面装裱','class-frame'],
  ['课堂讲解','lesson-voice','png'],['借书阅读','library-live','png'],['模拟数据','dashboard-live','png']
].map(([title,key,ext='jpg'])=>({title,key,src:uri('qa/'+key+'.'+ext,ext==='jpg'?'image/jpeg':'image/png')}))
const videos=[['五四主题雕塑','sculpture'],['阅览室','library'],['湖畔长廊','lake'],['停车区','parking'],['国旗与风力','flag-wind']]
const data=[...pictures,...videos.map(([title,key])=>({title,key,video:true,src:'runs/'+key+'.mp4'}))]
writeFileSync('dist/details.html',`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>南昌大学共青学院 · 实时场景细节</title><style>
*{box-sizing:border-box}body{margin:0;color:#ddf5fa;background:radial-gradient(ellipse at 45% 0,#173845,transparent 67%),#04131e;font:15px system-ui,"PingFang SC",sans-serif}
main{margin:auto;max-width:1700px;width:94vw}header,footer,nav,.links{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
header,footer{padding:17px 0;justify-content:space-between}header img{width:200px}
h1{font-size:20px;font-weight:600;margin:0}small,a{font-size:14px;color:#aadcd9}
button,a{color:inherit;cursor:pointer;background:transparent;text-decoration:none;font:inherit;border:1px solid #27586a;padding:8px 13px;border-radius:4px}
button:hover,a:hover{background:#1b4550;color:white}button[aria-current=true]{background:#85efd3;color:#05242f;border-color:transparent}
nav{gap:6px}nav+nav{margin-top:9px}nav b{font-size:14px;min-width:44px;color:#7acfbf}
nav button{padding:5px 9px;font-size:14px}figure{margin:0 auto 16px;position:relative;text-align:center;background:#061222}
figure img,video{max-width:100%;max-height:66vh;display:block;margin:auto}video{width:100%;aspect-ratio:16/9}
[hidden]{display:none!important}figure.compare{display:grid;grid-template-columns:38% 62%;align-items:center}figure.compare video{display:none}
figure div{min-width:0;position:relative}span{position:absolute;top:12px;left:12px;font-size:13px;background:#04131ee8;padding:5px 10px;color:white;pointer-events:none}
footer{align-items:center;border-top:1px solid #294a56;margin-top:14px}footer small{color:#a5c2c9}
@media(max-width:860px){figure.compare{display:block}header img{width:160px}figure img{max-height:51vh}button,a{font-size:13px}header{padding:8px 0}}
</style></head><body><main><header><img src="${mark}" alt="南昌大学共青学院"><h1 id="title"></h1>
<div class="links"><button id="compare" ${ref?'':'hidden'}>对照原图</button><a href="campus.html#/page/campus">打开大屏 ↗</a></div></header>
<figure><div id="source" hidden><img src="${ref}" alt="用户提供的雕塑实拍"><span>现场照片</span></div>
<div id="still"><img id="shot" alt=""><span>实时渲染</span></div><video controls playsinline preload="metadata" hidden></video></figure>
<nav id="photos" aria-label="实时截图"><b>截图</b></nav><nav id="movies" aria-label="场景视频"><b>录像</b></nav>
<footer><small>方向键切换画面 · 场景按公开资料和参考照片建模 · 运行数据为模拟值</small>
<div class="links"><a href="https://www.ncugqxy.edu.cn/" target="_blank" rel="noreferrer">学院官网 ↗</a>
<a href="https://www.ncugqxy.edu.cn/images/26/03/03/1gtum5cfy7/9.jpg" target="_blank" rel="noreferrer">雕塑照片 ↗</a></div></footer>
</main><script>
const items=${JSON.stringify(data)},get=id=>document.getElementById(id),video=document.querySelector('video'),figure=document.querySelector('figure')
let current=0
function show(n){
 current=(n+items.length)%items.length
 const item=items[current]
 video.pause()
 const moving=!!item.video
 get('title').textContent=item.title
 get('still').hidden=moving;video.hidden=!moving
 if(moving)video.src=item.src
 else{get('shot').src=item.src;get('shot').alt=item.title}
 get('compare').hidden=current>1||${!ref}
 if(current>1)compare(false)
 document.querySelectorAll('nav button').forEach((b,i)=>b.setAttribute('aria-current',String(i===current)))
}
function compare(on){get('source').hidden=!on;figure.classList.toggle('compare',on);get('compare').textContent=on?'只看场景':'对照原图'}
get('compare').onclick=()=>compare(get('source').hidden)
items.forEach((item,i)=>{
 const b=document.createElement('button');b.textContent=item.title;b.onclick=()=>location.hash=item.key
 get(item.video?'movies':'photos').append(b)
})
const route=()=>show(Math.max(0,items.findIndex(x=>x.key===location.hash.slice(1))))
onhashchange=route;route()
onkeydown=e=>{if(e.target===video)return
 if(e.key==='ArrowLeft'||e.key==='ArrowRight')location.hash=items[(current+items.length+(e.key==='ArrowLeft'?-1:1))%items.length].key}
</script></body></html>`)
