import {useEffect,useRef,useState} from 'react'
import {BookOpen,BookMarked,Check,ChevronRight,ChevronLeft,Hand,GraduationCap,Armchair,Volume2,Square,X,Trees,CornerUpLeft,HandHeart,ArrowUpFromLine,DoorOpen, Landmark} from 'lucide-react'
import {books,lesson,initialStudy,type Study,type Room} from './lessons'
import light from '../model/lecture/lesson-1.wav?inline'
import highlight from '../model/lecture/lesson-2.wav?inline'
import materials from '../model/lecture/lesson-3.wav?inline'
import './tour.css'
import './study-hud.css'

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
  const context=seated?'stand':near
  const label=seated?'起身':context==='hall'?'进入教室':context==='library'?'进入图书馆':context.startsWith('bench')?'坐下休息':context.startsWith('shelf')?book>=0?'管理借阅':'选书借阅':room==='hall'?'入座听课':book>=0?'坐下阅读':'入座自习'
  return {study,seated,patch,travel,stand,interact,context,label,panel,toggle,setPanel,shelf,setShelf,setNear}
}
type Activities=ReturnType<typeof useActivities>

// Original Mandarin explanations rendered offline with a stock MeloTTS voice.
// Keep audio and the active sentence in the same keyed component as the slide.
const recordings=[light,highlight,materials]
function Explain({slide,turn}:{slide:number,turn:(n:number)=>void}){
  const [cue,setCue]=useState(-1),[error,failed]=useState(false)
  const ref=useRef<HTMLAudioElement>(null)
  const page=lesson[slide]
  useEffect(()=>{
    const audio=ref.current!
    const stop=()=>{audio.pause();setCue(-1)}
    const visibility=()=>{if(document.hidden)stop()}
    document.addEventListener('visibilitychange',visibility)
    return ()=>{document.removeEventListener('visibilitychange',visibility);audio.pause()}
  },[])
  function play(){
    const audio=ref.current!
    if(cue>=0){audio.pause();audio.currentTime=0;setCue(-1);return}
    failed(false);setCue(0)
    audio.play().catch(()=>{if(ref.current===audio){setCue(-1);failed(true)}})
  }
  return <>
    <p>{page.cues.map(({at,text},i)=><span key={at} data-spoken={cue===i}>{text}</span>)}</p>
    <audio ref={ref} src={recordings[slide]} preload="none" onEnded={()=>setCue(-1)}
      onTimeUpdate={e=>{
        const a=e.currentTarget
        if(!a.paused)setCue(page.cues.filter(c=>c.at<=a.currentTime).length-1)
      }}/>
    <footer>
      <button data-listen onClick={play}>{cue>=0?<><Square/>停止讲解</>:<><Volume2/>{error?'重试讲解':'播放讲解'}</>}</button>
      <button data-back aria-label="上一页" disabled={!slide} onClick={()=>turn(slide-1)}><ChevronLeft/></button>
      <button data-next aria-label="下一页" disabled={slide===lesson.length-1} onClick={()=>turn(slide+1)}><ChevronRight/></button>
    </footer>
  </>
}

export function CampusLife({life,go,allowActions,perform}:{life:Activities,go:(id:Room|'gallery'|'youth')=>void,allowActions:boolean,perform:(id:'jump'|'wave')=>void}){
  const {study,seated,patch,panel,setPanel,toggle,shelf,setShelf,interact,context,label,stand}=life
  const {room,book,page,slide,clap}=study
  const hall=room==='hall',lib=room==='library'
  const borrowed=books[book],selected=books[shelf],current=lesson[slide]
  const reading=(lib||study.outdoorReading)&&seated&&borrowed
  const stop=()=>setPanel('')
  const browse=()=>{setShelf(book>=0?book:0);toggle('books')}
  const applaud=()=>{patch({clap:!clap});stop()}
  const chair=()=>interact(context.startsWith('seat')?context:'seat0')
  const ActionIcon=seated?CornerUpLeft:context.startsWith('shelf')?BookOpen:
    context==='hall'||context==='library'?DoorOpen:hall?GraduationCap:Armchair
  const leaf=hall?slide:page
  const count=hall?lesson.length:borrowed?.pages.length??0
  const turn=(n:number)=>patch(hall?{slide:n}:{page:n})
  return <>
    {panel==='visit'&&<div className="destinations" aria-label="校园体验">
      {([['hall','第一教学楼','选座听课',GraduationCap],['library','图书馆','借书阅读',BookOpen],['gallery','湖畔长廊','坐看湖景',Trees],['youth','五四主题雕塑','不负青春',Landmark]] as const).map(([id,title,text,Icon])=>
        <button data-go={id} onClick={()=>go(id)} key={id}><Icon/><span>{title}<small>{text}</small></span><ChevronRight/></button>)}
    </div>}
    {panel==='actions'&&<div className={'gestures '+(allowActions?'attached':'')} role="group" aria-label="人物动作">
      {seated?<><button data-action="stand" onClick={stand} aria-keyshortcuts="E" aria-label="起身"><CornerUpLeft/></button>
        {!reading&&<button data-action="clap" onClick={applaud} aria-label={clap?'停止鼓掌':'鼓掌'}><HandHeart/></button>}</>:<>
        <button data-action="jump" aria-keyshortcuts="Space" aria-label="跳跃" onClick={()=>perform('jump')}><ArrowUpFromLine/></button>
        {allowActions&&<button data-action="wave" aria-keyshortcuts="G" aria-label="挥手" onClick={()=>perform('wave')}><Hand/></button>}
        {context&&<button onClick={()=>interact(context)} aria-keyshortcuts="E" aria-label={label}><ActionIcon/></button>}</>}
    </div>}
    {panel==='books'&&lib?<section className="loan study-card" aria-label="自助借阅">
      <header><BookMarked/><strong>自助借阅</strong><button aria-label="关闭书架" onClick={stop}><X/></button></header>
      <p className="loan-limit">{borrowed?'已借阅 1 本 · 还书后可再借':'馆藏选读 · 每次可借 1 本'}</p>
      {books.map((b,i)=><button className="volume" data-book={i} key={i} aria-pressed={shelf===i} onClick={()=>setShelf(i)}>
        <i style={{backgroundColor:b.color}}/><span>{b.title}</span><small>{b.category}</small>{book===i?<em>已借</em>:shelf===i?<Check/>:<ChevronRight/>}
      </button>)}
      <p className="excerpt" aria-live="polite">{selected.pages[0].slice(0,33)}…</p>
      <footer>{borrowed?<><button data-return onClick={()=>patch({book:-1,page:0,clap:false})}><CornerUpLeft/>归还《{borrowed.title}》</button>
        <button className="primary" data-read onClick={seated?stop:chair} data-tip={'阅读《'+borrowed.title+'》'}><BookOpen/>{seated?'继续阅读':'坐下阅读'}</button></>:
        <button className="primary" data-borrow onClick={()=>{patch({book:shelf,page:0,clap:false});if(seated)stop()}}><BookMarked/>借阅《{selected.title}》</button>}</footer>
    </section>:seated&&(hall||reading)?<section className={'study-card '+(hall?'lecture':'reader')} aria-label={hall?'课堂讲义':'图书阅读'}>
      <header>{hall?<GraduationCap/>:<BookOpen/>}<strong>{hall?'计算机图形学':borrowed.category}</strong>
        <span className="leaf-count"><b>{String(leaf+1).padStart(2,'0')}</b> / {String(count).padStart(2,'0')}</span>
      </header>
      <div className="leaf-track" aria-hidden="true">{Array.from({length:count},(_,i)=><i key={i} data-filled={i<=leaf}/>)}</div>
      <h3>{hall?current.title:borrowed.title}</h3>
      {hall?<Explain key={slide} slide={slide} turn={turn}/>:<>
      <p aria-live="polite">{borrowed.pages[page]}</p>
      <footer>
        <button data-back aria-label="上一页" disabled={!leaf} onClick={()=>turn(leaf-1)}><ChevronLeft/></button>
        <button data-next aria-label="下一页" disabled={leaf===count-1} onClick={()=>turn(leaf+1)}><ChevronRight/></button>
      </footer></>}
    </section>:null}
    {context&&!panel&&<div className="context-bar" role="group" data-anchor={context} aria-label={label}>
      <button className="primary" data-interact data-tip={label} aria-label={label+' (E)'} aria-keyshortcuts="E" onClick={()=>interact(context)}>
        <ActionIcon/><kbd>E</kbd>
      </button>
      {lib&&(!context.startsWith('shelf')||seated)&&<button data-books aria-label={borrowed?'我的借阅':'挑选书籍'} onClick={browse}><BookMarked/></button>}
      {lib&&!seated&&context.startsWith('shelf')&&<button data-chair aria-label={borrowed?'坐下阅读':'入座自习'} onClick={chair}><Armchair/></button>}
      {!room&&seated&&borrowed&&<button data-outdoor-read aria-label={reading?'合上书':'打开借来的书'} onClick={()=>patch({outdoorReading:!reading,clap:false})}><BookOpen/></button>}
      {seated&&!reading&&<button data-applaud aria-label={clap?'停止鼓掌':'鼓掌'} aria-pressed={clap} onClick={applaud}><HandHeart/></button>}
    </div>}
  </>
}
