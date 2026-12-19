import {useEffect,useRef,useState} from 'react'
import {BookOpen,BookMarked,Check,ChevronRight,ChevronLeft,Hand,GraduationCap,Armchair,Volume2,Square,X,Trees,CornerUpLeft,HandHeart} from 'lucide-react'
import {books,lesson,initialStudy,type Study,type Room} from './lessons'
import './tour.css'

const loanKey='gq.campus.local-loan.v1'
export function loadStudy():Study{
  try{
    const {book,page}=JSON.parse(localStorage.getItem(loanKey)||'{}')
    if(Number.isInteger(book)&&books[book]&&Number.isInteger(page)&&books[book].pages[page])
      return {...initialStudy,book,page}
  }catch{/* Embedded or private browsers can disable storage. */}
  return initialStudy
}
export function useActivities(){
  const [study,setStudy]=useState(loadStudy)
  const [panel,setPanel]=useState('')
  const [near,setNear]=useState('')
  const [shelf,setShelf]=useState(0)
  const {seat,room,clap,book,page}=study
  const seated=seat>=0
  const toggle=(name:string)=>setPanel(p=>p===name?'':name)
  const patch=(values:Partial<Study>)=>setStudy(s=>({...s,...values}))
  useEffect(()=>{
    try{
      if(book<0)localStorage.removeItem(loanKey)
      else localStorage.setItem(loanKey,JSON.stringify({book,page}))
    }catch{/* The in-memory loan is still valid for this visit. */}
  },[book,page])
  useEffect(()=>{
    if(!clap)return
    const timer=setTimeout(()=>patch({clap:false}),2900)
    return ()=>clearTimeout(timer)
  },[clap])
  function travel(next:Room|null){
    setPanel('');setNear('');patch({room:next,seat:-1,outdoorReading:false,slide:0,clap:false})
  }
  function stand(){setPanel('');patch({seat:-1,clap:false,outdoorReading:false})}
  function interact(zone:string){
    if(seated)return stand()
    if(zone==='hall'||zone==='library')return travel(zone)
    if(zone==='exit')return travel(null)
    if(zone.startsWith('shelf')){
      setShelf(book>=0?book:Number(zone.slice(5)))
      setPanel('books')
    }else if(/^(seat|bench)\d+$/.test(zone)){
      patch({seat:Number(zone.replace(/^\D+/,'')),clap:false})
      setPanel('')
    }
  }
  const context=seated?'stand':near||(room==='hall'?'seat16':room==='library'?(book<0?'shelf0':'seat0'):'')
  const label=seated?'起身':context==='hall'?'进入教室':context==='library'?'进入图书馆':context.startsWith('bench')?'坐下休息':context.startsWith('shelf')?book>=0?'管理借阅':'选书借阅':room==='hall'?'入座听课':book>=0?'坐下阅读':'入座自习'
  return {study,seated,patch,travel,stand,interact,context,label,panel,toggle,setPanel,shelf,setShelf,setNear}
}
type Activities=ReturnType<typeof useActivities>

function Narrate({text}:{text:string}){
  const [status,set]=useState<'idle'|'playing'|'unavailable'>('idle')
  const active=useRef<SpeechSynthesisUtterance|null>(null)
  function stop(){
    if(active.current){
      active.current.onend=active.current.onerror=null
      active.current=null
      window.speechSynthesis.cancel()
    }
  }
  useEffect(()=>{window.speechSynthesis?.getVoices();return stop},[])
  function play(){
    if(active.current){stop();set('idle');return}
    const synth=window.speechSynthesis
    const voice=synth?.getVoices().find(v=>v.localService&&/^zh[-_]CN/i.test(v.lang))
    if(!voice){set('unavailable');return}
    const line=new SpeechSynthesisUtterance(text)
    active.current=line;line.voice=voice;line.lang=voice.lang;line.rate=.94
    line.onend=()=>{active.current=null;set('idle')}
    line.onerror=()=>{active.current=null;set('unavailable')}
    set('playing');synth.speak(line)
  }
  return <button data-listen onClick={play}>{status==='playing'?<><Square/>停止讲解</>:status==='unavailable'?'未找到本机普通话语音，重试':<><Volume2/>播放讲解</>}</button>
}

export function CampusLife({life,go,allowActions,perform}:{life:Activities,go:(id:Room|'gallery')=>void,allowActions:boolean,perform:(id:'jump'|'wave')=>void}){
  const {study,seated,patch,panel,setPanel,toggle,shelf,setShelf,interact,context,label,stand}=life
  const {room,book,page,slide,clap}=study
  const hall=room==='hall',lib=room==='library'
  const borrowed=books[book],selected=books[shelf],current=lesson[slide]
  const reading=(lib||study.outdoorReading)&&seated&&borrowed
  const stop=()=>setPanel('')
  const browse=()=>{setShelf(book>=0?book:0);toggle('books')}
  const applaud=()=>{patch({clap:!clap});stop()}
  const chair=()=>interact(context.startsWith('seat')?context:'seat0')
  const leaf=hall?slide:page
  const count=hall?lesson.length:borrowed?.pages.length??0
  const turn=(n:number)=>patch(hall?{slide:n}:{page:n})
  return <>
    {panel==='visit'&&<div className="destinations" aria-label="校园体验">
      {([['hall','第一教学楼','选座听课',GraduationCap],['library','图书馆','借书阅读',BookOpen],['gallery','湖畔长廊','坐看湖景',Trees]] as const).map(([id,title,text,Icon])=>
        <button data-go={id} onClick={()=>go(id)} key={id}><Icon/><span>{title}<small>{text}</small></span><ChevronRight/></button>)}
    </div>}
    {panel==='actions'&&<div className={'gestures '+(allowActions?'attached':'')} role="group" aria-label="人物动作">
      {seated?<><button data-action="stand" onClick={stand}><CornerUpLeft/>起身</button>
        {!reading&&<button data-action="clap" onClick={applaud}><HandHeart/>{clap?'停止':'鼓掌'}</button>}</>:<>
        <button data-action="jump" onClick={()=>perform('jump')}><kbd>空格</kbd>跳跃</button>
        {allowActions&&<button data-action="wave" onClick={()=>perform('wave')}><Hand/>挥手</button>}
        {context&&<button onClick={()=>interact(context)}><Armchair/>{label}</button>}</>}
    </div>}
    {panel==='books'&&lib?<section className="loan study-card">
      <header><BookMarked/><strong>自助借阅</strong><button aria-label="关闭书架" onClick={stop}><X/></button></header>
      <p>{borrowed?'已借阅 1 本 · 还书后可再借':'馆藏选读 · 每次可借 1 本'}</p>
      {books.map((b,i)=><button className="volume" data-book={i} key={i} aria-pressed={shelf===i} onClick={()=>setShelf(i)}>
        <i style={{background:b.color}}/><span>{b.title}<small>{b.category}</small></span>{book===i?<em>已借</em>:shelf===i?<Check/>:<ChevronRight/>}
      </button>)}
      <p>{selected.pages[0].slice(0,33)}…</p>
      <footer>{borrowed?<><button data-return onClick={()=>patch({book:-1,page:0,clap:false})}>归还《{borrowed.title}》</button>
        <button className="primary" data-read onClick={seated?stop:chair}>{seated?'继续阅读':'坐下阅读'}</button></>:
        <button className="primary" data-borrow onClick={()=>{patch({book:shelf,page:0,clap:false});if(seated)stop()}}>借阅《{selected.title}》</button>}</footer>
    </section>:seated&&(hall||reading)?<section className={'study-card '+(hall?'lecture':'reader')}>
      <header>{hall?<GraduationCap/>:<BookOpen/>}<strong>{hall?'计算机图形学':borrowed.category}</strong><span>0{leaf+1} / 0{count}</span></header>
      <h3>{hall?current.title:borrowed.title}</h3>
      <p aria-live="polite">{hall?current.text:borrowed.pages[page]}</p>
      {hall&&<Narrate key={slide} text={current.text}/>}
      <footer><button data-back disabled={!leaf} onClick={()=>turn(leaf-1)}><ChevronLeft/>上一页</button>
        <button data-next disabled={leaf===count-1} onClick={()=>turn(leaf+1)}>下一页<ChevronRight/></button></footer>
    </section>:null}
    {context&&panel!=='books'&&panel!=='actions'&&panel!=='visit'&&<div className="context-bar">
      {room&&!seated&&<span>{hall?'第一教学楼 · 点击座椅选座':'图书馆 · 点击书架或座椅'}</span>}
      {!room&&seated&&<span>{study.seat<4?'湖畔长廊':'校园长椅'} · 拖动环顾</span>}
      <button className="primary" data-interact onClick={()=>interact(context)}><kbd>E</kbd>{label}</button>
      {lib&&(!context.startsWith('shelf')||seated)&&<button data-books onClick={browse}><BookOpen/>{borrowed?'我的借阅':'挑选书籍'}</button>}
      {lib&&!seated&&context.startsWith('shelf')&&<button data-chair onClick={chair}><Armchair/>{borrowed?'坐下阅读':'入座自习'}</button>}
      {!room&&seated&&borrowed&&<button data-outdoor-read onClick={()=>patch({outdoorReading:!reading,clap:false})}><BookOpen/>{reading?'合上书':'打开借来的书'}</button>}
      {seated&&!reading&&<button data-applaud aria-pressed={clap} onClick={applaud}><HandHeart/>{clap?'停止鼓掌':'鼓掌'}</button>}
    </div>}
  </>
}
