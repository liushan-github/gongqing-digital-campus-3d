import {flushSync} from 'react-dom'
import {useEffect,useRef,useState} from 'react'
import {MapPinned,UsersRound,Zap,Plus,Minus,RotateCw,LocateFixed,X,Pause,Play,Tags,ChevronRight,ScanLine,Footprints,Eye,Plane,UserRound,ArrowUp,ArrowLeft,ArrowRight,ArrowDown,ArrowUpFromLine,ArrowDownToLine,CornerUpLeft} from 'lucide-react'
import {fmt,sites,type Site,type Layer,type Mode,total,power} from './data'
import {createWorld,type View} from './engine'
import type {Student} from './walker'
import {textureURL} from './resources'
const layers=[['overview','校园总览',MapPinned],['people','场所人流',UsersRound],['energy','楼宇用电',Zap]] as const
const modes=[['first','第一人称',Eye],['third','第三人称',UserRound],['fly','自由飞行',Plane]] as const
const params=new URLSearchParams(location.search)
const photo=textureURL('campus-poster')
const metrics={
 overview:[[8462,'当前在校','人'],[126,'今日课程','门'],[8316,'一卡通消费','笔']],
 people:[[total(sites.map(s=>s.people)),'重点场所人数','人'],[sites.length,'监测场所','处'],[Math.max(...sites.map(s=>s.people)),'单处最高','人']],
 energy:[[total(power[0]),'全校今日用电','kWh'],[total(sites.map(s=>s.energy)),'重点场所用电','kWh'],[Math.max(...power[0]),'单时最高','kWh']]
}
type Props={active?:Site,focus:(s?:Site)=>void,layer:Layer,setLayer:(l:Layer)=>void}
export function Scene({active,layer,focus,setLayer}:Props){
  const host=useRef<HTMLDivElement>(null),actions=useRef<ReturnType<typeof createWorld>|null>(null)
  const [mode,setMode]=useState<Mode>('orbit'),[labels,setLabels]=useState(true),[holo,setHolo]=useState(false)
  const [paused,setPaused]=useState(matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [failed,setFailed]=useState(false),[warp,setWarp]=useState('')
  const [student,setStudent]=useState<Student>('male')
  const [shown,setShown]=useState<Student>()
  const onShown=(id:Student)=>flushSync(()=>setShown(id))
  const roaming=mode!=='orbit'
  const state=useRef<View>({mode,labels,holo,paused,layer,active,focus,student,onShown})
  state.current={mode,labels,holo,paused,layer,active,focus,student,onShown}
  useEffect(()=>{
    if(params.has('fallback')){setFailed(true);return}
    let disposed=false
    try{
      const impl=createWorld(host.current!,()=>state.current,()=>{if(!disposed)setFailed(true)})
      actions.current=impl
      return ()=>{disposed=true;impl.destroy();actions.current=null}
    }catch(e){console.error(e);setFailed(true)}
  },[])
  function changeMode(next:Mode){
    if(next==='orbit'||mode==='orbit')setWarp('')
    focus(undefined);setMode(next)
  }
  useEffect(()=>{
    function key(e:KeyboardEvent){
      if(e.key==='Escape'&&state.current.mode!=='orbit'&&!state.current.active)changeMode('orbit')
      if(e.ctrlKey||e.altKey||e.metaKey||e.repeat||e.target instanceof HTMLSelectElement||failed)return
      if(e.code==='KeyP')actions.current?.portrait()
      if(e.code==='KeyC'&&mode==='third')setStudent(x=>x==='male'?'female':'male')
      if(e.code==='KeyH')setHolo(v=>!v)
      if(e.code==='KeyV')changeMode(state.current.mode==='third'?'first':'third')
      if(e.code==='KeyF')changeMode('fly')
      if(e.code==='KeyR')actions.current?.reset()
    }
    window.addEventListener('keydown',key);return ()=>window.removeEventListener('keydown',key)
  },[mode,failed])
  useEffect(()=>{document.documentElement.classList.toggle('pause',paused)},[paused])
  function switchLayer(l:Layer){focus(undefined);setLayer(l);setLabels(true);actions.current?.reset()}
  function jump(id:string){
    if(!id)return
    actions.current?.teleport(id);setWarp(id);focus(undefined)
  }
  const toggler=<button className="mode-toggle" aria-pressed={holo} onClick={()=>setHolo(!holo)} title="切换全息场景 (H)"><ScanLine size={21}/>{holo?'写实场景':'全息场景'}</button>
  const dirKeys=[['KeyW',ArrowUp,'前进'],['KeyA',ArrowLeft,'左移'],['KeyS',ArrowDown,'后退'],['KeyD',ArrowRight,'右移'],['KeyE',ArrowUpFromLine,'上升'],['KeyQ',ArrowDownToLine,'下降']] as const
  return <section className={'stage '+(paused?'held ':'')+(roaming?'roaming ':'')+(holo?'hologram':'')} data-tab={layer} aria-label="三维校园">
    <div className="world" ref={host} hidden={failed}/>
    {!failed&&<div className="scene-loading" role="status">正在载入三维校园</div>}
    {failed&&<><img className="poster" src={photo} alt="方案一校园鸟瞰"/><div className="offline"><h2>校园场所一览</h2><p>三维视图暂不可用，可选择场所查看数据</p>
      {sites.map(s=><button key={s.id} onClick={()=>focus(s)}>{s.name}<ChevronRight size={17}/></button>)}<button onClick={()=>location.assign(location.pathname+location.hash)}>重试加载</button>
    </div></>}
    <div className="vignette"/>
    <div className="headline">
      {metrics[layer].map(([n,label,unit])=><div key={label}><span>{label}</span><strong>{fmt(+n)}</strong><small>{unit}</small></div>)}
    </div>
    {!failed&&sites.map(s=><button key={s.id} onClick={()=>actions.current?.select(s)} aria-pressed={active===s} data-place={s.id} className={'pin '+layer}>
      {layer==='overview'&&!active?s.label:s.name}{layer!=='overview'&&<b>{fmt(s[layer])} {layer==='people'?'人':'kWh'}</b>}
    </button>)}
    {active&&<div className="detail" role="region" aria-label="场所详情">
      <div><strong>{active.name}</strong><span>{active.use}</span><p>{active.note}</p></div>
      <div><span>当前人数</span><b>{fmt(active.people)} <small>人</small></b></div>
      <div><span>今日用电</span><b>{fmt(active.energy)} <small>kWh</small></b></div>
      <button aria-label="关闭详情" onClick={()=>focus(undefined)}><X size={21}/></button>
    </div>}
    {!roaming&&<>
      {!failed&&<>
        <div className="instruments">
          <button title="放大" onClick={()=>actions.current?.zoom(1.2)}><Plus/></button>
          <button title="缩小" onClick={()=>actions.current?.zoom(1/1.2)}><Minus/></button>
          <button title="旋转视角" onClick={()=>actions.current?.turn()}><RotateCw/></button>
          <button title="复位视角" onClick={()=>actions.current?.reset()}><LocateFixed/></button>
          <button title={labels?'隐藏标注':'显示标注'} aria-pressed={labels} onClick={()=>setLabels(!labels)}><Tags/></button>
          <button title={paused?'播放动效':'暂停动效'} onClick={()=>setPaused(!paused)}>{paused?<Play/>:<Pause/>}</button>
        </div>
        <div className="enter"><button className="mode-toggle" title="人物漫游 (V)" onClick={()=>changeMode('third')}><Footprints size={21}/>人物漫游</button></div>
        <div className="holo-control">{toggler}</div>
      </>}
      {layer!=='overview'&&!active&&!failed&&<div className="legend"><i/>{layer==='people'?'场所人数':'今日用电'}　低 <b/> 高</div>}
      <nav className="layers" aria-label="场景图层">{layers.map(([id,name,Icon])=><button key={id} aria-pressed={id===layer} onClick={()=>switchLayer(id)}><Icon size={21}/>{name}</button>)}</nav>
    </>}
    <aside className="tour" hidden={!roaming||failed}>
      <nav className="tourbar">
        <button onClick={()=>changeMode('orbit')}><CornerUpLeft/>退出漫游</button><i/>
        {modes.map(([id,name,Icon])=><button key={id} aria-pressed={id===mode} onClick={()=>changeMode(id)}><Icon/>{name}</button>)}<i/>
        {toggler}
      </nav>
      {mode==='third'&&<div className="characters" role="group" aria-label="漫游角色">
        {(['male','female'] as const).map(id=><button key={id} data-student={id} aria-pressed={id===shown} title="切换角色 (C)" onClick={()=>{actions.current?.retry(id);setStudent(id)}}>
          <i/>{id==='male'?'男生':'女生'}
        </button>)}
        <button title="查看角色正面或返回跟随 (P)" onClick={()=>actions.current?.portrait()}><Eye size={20}/><span className="face">看正面</span><span className="follow">跟随</span></button>
        <span role="status" className="avatar-loading">正在载入{student==='male'?'男生':'女生'}模型</span>
        <span role="alert" className="avatar-error">模型载入失败，点角色重试</span>
      </div>}
      <div className="mini">
        <div className="minimap">
          <svg viewBox="0 0 164 170"><rect width="164" height="170" fill="#0d353c"/>
            <path d="M0 79H62V134H0Z" fill="#247190"/>
            <path d="M82 100V152 M26 97H147 M100 27V144 M21 71H139 M27 144H147 M51 36H144 M88 120H100" stroke="#709a9b" strokeWidth="2.2" fill="none"/>
            <rect x="36" y="21" width="28" height="44" rx="13" fill="#376852" stroke="#db937e" strokeWidth="3"/>
            {sites.map(s=><g key={s.id} onClick={()=>jump(s.id)}>
              <rect x={82+s.x*.32-s.radius*.32} y={85+s.z*.32-3} width={s.radius*.64} height={6} fill={warp===s.id?'#ffc567':'#67c1b2'}/>
              <title>{s.name}</title></g>)}
            <path d="M103 105h24 M103 113h24 M102 114h3 M71 102v32" stroke="#80b0aa" strokeWidth="4"/>
          </svg><b className="map-person"/>
        </div>
        <select aria-label="漫游地点" value={warp} onChange={e=>{jump(e.target.value);e.currentTarget.blur()}}>
          <option value="" disabled>快速到达</option>{sites.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </div>
      <div className="guide"><kbd>W A S D</kbd> 移动　 拖动转向　 <kbd>Shift</kbd> 加速　 {mode==='fly'?<><kbd>Q / E</kbd> 降低 / 升高　</>:<><kbd>V</kbd> 切换人称　</>}<kbd>Esc</kbd> 返回</div>
      <div className="pad">{dirKeys.slice(0,mode==='fly'?6:4).map(([key,Icon,name])=><button key={key} aria-label={name}
        onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);actions.current?.press(key,true)}}
        onLostPointerCapture={()=>actions.current?.press(key,false)}
        onPointerCancel={()=>actions.current?.press(key,false)}
        onPointerUp={()=>actions.current?.press(key,false)}><Icon/></button>)}</div>
    </aside>
  </section>
}
