import {showSchoolMark} from './schoolMark'
import {textureURL} from './resources'
import {createContext,useContext,useEffect,useState} from 'react'
import {DvHeaderFrame,DvChartFrame,DvThemeProvider} from '@aether-dv/ui'
import type {ComponentProps,ReactNode} from 'react'
import {GraduationCap,BookOpen,Wifi,Landmark,School,MapPin,Maximize,Minimize,Library,Activity,Pause,Globe,ChevronRight,CalendarDays} from 'lucide-react'
import lock from '../design/containers.lock.json'
import {fmt,classes,college,sites,power,total,seats,services,type Site,type Layer} from './data'
import {Simulation,useFeed} from './simulation'
import {Scene} from './Scene'

type View={active?:Site,focus:(next?:Site)=>void,layer:Layer,setLayer:(next:Layer)=>void}
const State=createContext<View>(null!)
export function Provider({children}:{children:ReactNode}){
  const [active,focus]=useState<Site>(),[layer,setLayer]=useState<Layer>('overview')
  useEffect(()=>{
    const key=(e:KeyboardEvent)=>{if(e.key==='Escape')focus(undefined)}
    window.addEventListener('keydown',key)
    return ()=>window.removeEventListener('keydown',key)
  },[])
  return <State.Provider value={{active,focus,layer,setLayer}}><DvThemeProvider theme={lock.theme.id}><Simulation>{children}</Simulation></DvThemeProvider></State.Provider>
}
export function World(){return <Scene {...useContext(State)}/>}
function Clock(){
  const {current,live,toggle}=useFeed()
  const mm=String(Math.floor(current.step/12)).padStart(2,'0'),ss=String(current.step%12*5).padStart(2,'0')
  const [full,setFull]=useState(!!document.fullscreenElement),[issue,setIssue]=useState(false)
  async function toggleFullscreen(){
    try{
      setIssue(false)
      if(document.fullscreenElement)await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    }catch{setIssue(true)}
  }
  useEffect(()=>{if(issue){const timer=setTimeout(()=>setIssue(false),4000);return ()=>clearTimeout(timer)}},[issue])
  useEffect(()=>{
    const update=()=>setFull(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange',update)
    return ()=>{document.removeEventListener('fullscreenchange',update)}
  },[])
  return <div className="clock"><button className="demo-badge" aria-pressed={live} onClick={toggle}
    title={live?'教学日模拟数据，每 5 秒更新，点击暂停':'继续模拟数据更新'} aria-label={live?'暂停模拟数据':'继续模拟数据'}>
    {live?<Activity/>:<Pause/>}数据模拟</button><CalendarDays size={17}/>2026-12-18<strong>18:{mm}:{ss}</strong>
    {document.fullscreenEnabled&&<button aria-label={full?'退出全屏':'全屏显示'} onClick={toggleFullscreen}>{full?<Minimize/>:<Maximize/>}</button>}{issue&&<span role="status">请使用浏览器菜单切换全屏</span>}</div>
}
function Profile(){
  const facts=[[School,'创办年份',college.since,'年'],[MapPin,'占地面积',fmt(college.acres),'亩'],[GraduationCap,'在籍学生',college.enrollment,'人'],[Landmark,'教学单位',college.departments,'个']] as const
  return <div className="facts">{facts.map(([Icon,label,n,u])=><div key={label}><Icon/><div>{label}<strong>{n}<small>{u}</small></strong></div></div>)}</div>
}
function Teaching({period}:{period:number}){
  const {open}=useFeed().current
  const used=total(open.map(o=>o[period])), count=total(classes.map(c=>c.total))
  return <div className="teach">
    <div className="major"><strong>{(100*used/count).toFixed(1)}<small>%</small></strong><span>教室使用率</span><em>使用中 {used} / {count} 间</em></div>
    {classes.map((c,i)=><div className="course" key={c.name}>
      <div>{c.name}<b>{open[i][period]} <span>/ {c.total} 间</span></b></div>
      <div className="rail"><i style={{width:100*open[i][period]/c.total+'%'}}/></div>
    </div>)}
  </div>
}
function Flow({page}:{page:number}){
  const {active,focus,layer}=useContext(State)
  const {values}=useFeed().current
  const field=layer==='energy'?'energy':'people'
  const bySite=[...sites].sort((a,b)=>values(b)[field]-values(a)[field])
  const cap=values(bySite[0])[field],size=layer==='overview'?5:4,offset=size*page
  return <div className={'flow '+field}>{bySite.slice(offset,offset+size).map((s,i)=>
    <button onClick={()=>focus(s)} key={s.id} aria-pressed={s===active}><i>0{offset+i+1}</i><span>{s.name}</span>
      <b><em style={{width:100*values(s)[field]/cap+'%'}}/></b>
      <strong>{fmt(values(s)[field])}</strong><ChevronRight size={15}/></button>)}</div>
}
function Power(){
  const [hour,setHour]=useState<number>()
  const {today,step}=useFeed().current
  const yesterday=power[1],cursor=hour??(step+18)%19
  const coords=(i:number,n:number)=>[36+i*17.35,117-n/16]
  const line=(values:number[])=>values.map((n,i)=>(i?'L':'M')+coords(i,n).join(' ')).join(' ')
  return <div className="power">
    <div className="major"><strong>{fmt(total(today))}<small>kWh</small></strong><em>较昨日同期 <b>+{((total(today)/total(yesterday)-1)*100).toFixed(1)}%</b></em></div>
    <div className="key"><span>逐时用电量</span><i/>今日<i/>昨日</div>
    <svg viewBox="0 0 356 145" role="img" aria-label="今日与昨日 0 时到 18 时逐时用电量对比" onPointerLeave={()=>setHour(undefined)} onPointerMove={e=>{
      const box=e.currentTarget.getBoundingClientRect(); setHour(Math.max(0,Math.min(18,Math.round(((e.clientX-box.left)/box.width*356-36)/17.35))))
    }}>
      <defs><linearGradient id="fillPower" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#36f9bd" stopOpacity=".37"/><stop offset="1" stopColor="#36f9bd" stopOpacity="0"/></linearGradient></defs>
      {[0,500,1000,1500].map(n=><g key={n}><path d={'M36 '+coords(0,n)[1]+'h314'} stroke="#6aafbe" strokeOpacity=".25" strokeDasharray="3 4"/><text x={31} y={coords(0,n)[1]+4} textAnchor="end">{n}</text></g>)}
      {['00','03','06','09','12','15','18'].map((s,i)=><text key={s} x={coords(i*3,0)[0]-4} y={138} textAnchor="middle">{s}时</text>)}
      <path d={line(today)+' L348 117 H36Z'} fill="url(#fillPower)"/>
      <path d={line(yesterday)} stroke="#50aaff" strokeWidth="2" strokeDasharray="5 3" fill="none"/>
      <path d={line(today)} stroke="#68f4c2" strokeWidth="2.8" strokeLinejoin="round" fill="none"/>
      <path d={'M'+coords(cursor,today[cursor]).join(' ')+'V117'} stroke="#8ff4d7" strokeDasharray="3 4" opacity=".6"/>
      <circle className="meter-pulse" cx={coords(cursor,today[cursor])[0]} cy={coords(cursor,today[cursor])[1]} r={8} fill="#77ffd9"/>
      {today.map((n,i)=>(i%3===0||cursor===i)&&<circle key={i} r={cursor===i?4.2:2.8} cx={coords(i,n)[0]} cy={coords(i,n)[1]} fill="#dfffee" stroke="#30dda3"/>)}
    </svg>
    {hour!==undefined&&<div className="tip">{hour}时 · 今日 {today[hour]} / 昨日 {yesterday[hour]} kWh</div>}
  </div>
}
function Seats(){
  const {seated}=useFeed().current
  const used=total(seated),cap=total(seats.map(s=>s[2]))
  return <div className="library">
    <div className="seatbody"><div className="dial" style={{background:'conic-gradient(#69f8c5 0 '+100*used/cap+'%,#1c536b 0)'}}><div><strong>{+(100*used/cap).toFixed(1)}%</strong>入座率</div></div>
    <div className="seats">{seats.map(([name,,cap],i)=><div key={name}>{name}<b>{seated[i]}<span> / {cap}</span></b></div>)}</div></div>
    <div className="seatfoot"><span>剩余座席 <b>{cap-used}</b> 席</span><span>开放至 <b>22:00</b></span></div>
  </div>
}
function Services(){
  const {serviceCounts}=useFeed().current
  return <div className="services">{services.map(([label,,unit],i)=>{
    const Icon=[Wifi,Library,Globe,BookOpen][i]
    return <div key={label}><Icon size={23}/>{label}<span>{unit}</span><strong>{fmt(serviceCounts[i])}</strong></div>
  })}</div>
}
type Slot=typeof lock.slots[number]
export function Container({slot}:{slot:Slot}){
  const [period,setPeriod]=useState(0),{focus,layer}=useContext(State)
  const [page,setPage]=useState(0)
  useEffect(()=>{setPage(0)},[layer])
  const {id,componentId,variant,config}=slot
  const bare=new URLSearchParams(location.search).has('frames')
  const header=slot.component==='DvHeaderFrame'
  const content:Record<string,ReactNode>={profile:<Profile/>,teaching:<Teaching period={period}/>,flow:<Flow page={layer==='overview'?0:page}/>,energy:<Power/>,library:<Seats/>,services:<Services/>}
  const extra:Record<string,ReactNode>={
    profile:<span>共青城</span>,teaching:<div className="switch">{['本节','下节'].map((n,i)=><button key={n} aria-pressed={period===i} onClick={()=>setPeriod(i)}>{n}</button>)}</div>,
    flow:layer==='overview'?<span>当前人数 · 人</span>:<div className="ranking-switch">{layer==='energy'?'kWh':'人'}<div className="switch">{[0,1].map(i=><button key={i} aria-pressed={page===i} onClick={()=>setPage(i)}>{i?'5–8':'1–4'}</button>)}</div></div>,energy:<span>今日累计</span>,library:<button className="locate" onClick={()=>focus(sites[1])}><MapPin size={15}/>定位</button>,services:<span>今日</span>
  }
  return <div className="dv-slot" data-slot={id} data-id={componentId} data-variant={variant}>
    {header?<DvHeaderFrame variant={variant as ComponentProps<typeof DvHeaderFrame>['variant']} config={bare?{...config,title:'',subtitle:''}:config}
      leftSlot={bare?null:<div className="city">{showSchoolMark&&<span className="campus-seal"><img src={textureURL('school-mark')} alt="南昌大学共青学院校徽" width="800" height="200"/></span>}江西 · 共青城 <i/> 南湖大道 465 号</div>}
      rightSlot={bare?null:<Clock/>}/>:
    <DvChartFrame variant={variant as ComponentProps<typeof DvChartFrame>['variant']} style={{width:'100%',height:'100%'}} config={bare?{...config,title:'',subtitle:''}:id==='flow'&&layer==='energy'?{...config,title:'楼宇用电'}:config} headingHeight={52}
      headerExtra={!bare&&<div className="extra">{extra[id]}</div>}>{!bare&&content[id]}</DvChartFrame>}
  </div>
}
