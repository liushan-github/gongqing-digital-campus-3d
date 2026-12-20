import {CampusLife,useActivities} from './CampusLife'
import type {Room} from './lessons'
import {Compass,CloudSun,Hand,Keyboard,Snowflake} from 'lucide-react'
import {Minimap} from './Minimap'
import {Atmosphere} from './Atmosphere'
import type {Climate} from './weather'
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
  const [failed,setFailed]=useState(false)
  const [climate,setClimate]=useState<Climate>({weather:'clear',minutes:990})
  const [student,setStudent]=useState<Student>('male')
  const [shown,setShown]=useState<Student>()
  const onShown=(id:Student)=>flushSync(()=>setShown(id))
  const roaming=mode!=='orbit'
  const life=useActivities()
  const {panel,setPanel,toggle,study,seated,travel,interact,context,setNear}=life
  const {room}=study
  const view:View={context,mode,labels,holo,paused,layer,active,focus,student,onShown,climate,study,onNear:setNear,onInteract:interact,onActor:()=>toggle('actions')}
  const state=useRef<View>(view)
  state.current=view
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
    if(next==='orbit')travel(null)
    setPanel('');focus(undefined);setMode(next)
  }
  function go(id:Room|'gallery'){
    if(mode==='orbit'||mode==='fly')changeMode('third')
    focus(undefined);setPanel('')
    if(id==='gallery')actions.current?.teleport('gallery')
    else travel(id)
  }
  useEffect(()=>{
    function key(e:KeyboardEvent){
      if(e.defaultPrevented||e.ctrlKey||e.altKey||e.metaKey||e.repeat||failed)return
      if(e.key==='Escape'&&roaming&&!state.current.active){
        if(panel)setPanel('')
        else if(seated)life.stand()
        else if(room)travel(null)
        else changeMode('orbit')
        return
      }
      if(e.target instanceof HTMLSelectElement||e.target instanceof HTMLInputElement)return
      if(e.code==='KeyE'&&roaming&&mode!=='fly'&&context){e.preventDefault();interact(context);return}
      if(e.code==='Space'&&!seated&&(mode==='third'||mode==='first')){
        if(e.target instanceof HTMLButtonElement&&e.target.matches(':focus-visible'))return
        e.preventDefault();actions.current?.perform('jump');setPanel('')
      }
      if(e.code==='KeyG'&&!seated)actions.current?.perform('wave')
      if(e.code==='KeyP'&&!seated)actions.current?.portrait()
      if(e.code==='KeyC'&&mode==='third')setStudent(x=>x==='male'?'female':'male')
      if(e.code==='KeyH'&&!room)setHolo(v=>!v)
      if(e.code==='KeyV')changeMode(state.current.mode==='third'?'first':'third')
      if(e.code==='KeyF'&&!room&&!seated)changeMode('fly')
      if(e.code==='KeyR'&&!seated)actions.current?.reset()
    }
    window.addEventListener('keydown',key);return ()=>window.removeEventListener('keydown',key)
  },[mode,failed,panel,context,room,seated])
  useEffect(()=>{document.documentElement.classList.toggle('pause',paused)},[paused])
  function switchLayer(l:Layer){focus(undefined);setLayer(l);setLabels(true);actions.current?.reset()}
  function jump(id:string){
    if(!id)return
    setPanel('');actions.current?.teleport(id);focus(undefined)
  }
  const toggler=<button className="mode-toggle" aria-pressed={holo} onClick={()=>setHolo(!holo)} title="切换全息场景 (H)"><ScanLine size={17}/><span className={roaming?'tool-caption':''}>{holo?'写实场景':'全息场景'}</span></button>
  const dirKeys=[['KeyW',ArrowUp,'前进'],['KeyA',ArrowLeft,'左移'],['KeyS',ArrowDown,'后退'],['KeyD',ArrowRight,'右移'],['KeyE',ArrowUpFromLine,'上升'],['KeyQ',ArrowDownToLine,'下降']] as const
  return <section data-panel={panel} onPointerDown={e=>{if(panel&&panel!=='controls'&&(e.target as Element).matches('.world canvas'))setPanel('')}} onClick={e=>{
    // Pointer controls release focus for walking shortcuts. Keyboard users
    // retain native Space/Enter activation on the focused control.
    if(roaming&&e.detail>0&&(e.target as Element).closest('button'))host.current?.querySelector('canvas')?.focus({preventScroll:true})
  }} className={'stage '+(paused?'held ':'')+(roaming?'roaming ':'')+(holo?'hologram':'')} data-tab={layer} aria-label="三维校园">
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
      {!failed&&!seated&&(active.id==='library'||active.id==='hall')&&<button className="primary" onClick={()=>go(active.id as Room)}>{active.id==='hall'?'进入教室':'进入图书馆'}</button>}
      <button aria-label="关闭详情" onClick={()=>focus(undefined)}><X size={21}/></button>
    </div>}
    {!failed&&<Atmosphere value={climate} onChange={setClimate} paused={paused}/>}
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
      </>}
      {layer!=='overview'&&!active&&!failed&&<div className="legend"><i/>{layer==='people'?'人流热力':'用电管网'} <span>{fmt(Math.min(...sites.map(s=>s[layer])))}</span> <b/> {fmt(Math.max(...sites.map(s=>s[layer])))} {layer==='people'?'人':'kWh'}</div>}
      <div className="scene-rail">
        {!failed&&<div className="enter"><button className="mode-toggle" title="人物漫游 (V)" onClick={()=>changeMode('third')}><Footprints/>人物漫游</button></div>}
        <nav className="layers" aria-label="场景图层">{layers.map(([id,name,Icon])=><button key={id} aria-pressed={id===layer} onClick={()=>switchLayer(id)}><Icon/>{name}</button>)}</nav>
        {!failed&&<div className="holo-control">{toggler}</div>}
      </div>
    </>}
    <aside className={'tour'+(room?' indoors':'')+(seated?' sitting':'')} hidden={!roaming||failed}>
      <nav className="tourbar" aria-label="漫游工具栏">
        <button title={room?'返回校园 (Esc)':'退出漫游 (Esc)'} onClick={()=>room?travel(null):changeMode('orbit')}><CornerUpLeft/><span className={room?'':'tool-caption'}>{room?'返回校园':'退出漫游'}</span></button><i/>
        {modes.filter(([id])=>id!=='fly'||!room&&!seated).map(([id,name,Icon])=><button key={id} className="view-mode" title={name+(id==='fly'?' (F)':' (V)')} aria-pressed={id===mode} onClick={()=>changeMode(id)}><Icon/><span className={id===mode?'':'tool-caption'}>{name}</span></button>)}
        {mode==='third'&&<><i/><div className="characters" role="group" aria-label="漫游角色">
          {(['male','female'] as const).map(id=><button key={id} data-student={id} aria-pressed={id===shown} title="切换角色 (C)" onClick={()=>{actions.current?.retry(id);setStudent(id)}}>
            {id==='male'?'男生':'女生'}
          </button>)}
          {!seated&&<button title="查看角色正面或返回跟随 (P)" onClick={()=>actions.current?.portrait()}><Eye/><span className="tool-caption"><span className="face">看正面</span><span className="follow">跟随</span></span></button>}
          <span role="status" className="avatar-loading">正在载入{student==='male'?'男生':'女生'}模型</span>
          <span role="alert" className="avatar-error">模型载入失败，点角色重试</span>
        </div></>}
        {mode!=='fly'&&<button data-tool="actions" title="人物动作 · 点击人物也可展开" aria-label="人物动作" aria-pressed={panel==='actions'} onClick={()=>toggle('actions')}><Hand/></button>}
        <i/>
        {!room&&!seated&&mode!=='fly'&&<button data-tool="visit" title="校园体验" aria-label="校园体验" aria-pressed={panel==='visit'} onClick={()=>toggle('visit')}><Compass/></button>}
        {!room&&<><button data-tool="weather" title="时间和天气" aria-pressed={panel==='weather'} onClick={()=>toggle('weather')}><CloudSun/><span className="tool-caption">天气</span></button>{toggler}</>}
        {!seated&&<button data-tool="controls" title="方向键与操作帮助" aria-label="操作帮助" aria-pressed={panel==='controls'} onClick={()=>toggle('controls')}><Keyboard/></button>}
        <button title={paused?'播放动效':'暂停动效'} aria-label={paused?'播放动效':'暂停动效'} onClick={()=>setPaused(!paused)}>{paused?<Play/>:<Pause/>}</button>
      </nav>
      {roaming&&mode!=='fly'&&<CampusLife life={life} go={go} allowActions={mode==='third'} perform={id=>{actions.current?.perform(id);setPanel('')}}/>}
      <button className="ice-tour" onClick={()=>actions.current?.teleport('ice')} title="冰封时体验模拟滑行，解冻自动返回岸边">
        <Snowflake size={18}/><Footprints size={18}/>
      </button>
      <Minimap onVisit={jump}/>
      <div className="guide"><kbd>W A S D</kbd> 移动　 拖动转向　 <kbd>Shift</kbd> 加速　 {mode==='fly'?<><kbd>Q / E</kbd> 降低 / 升高　</>:<><kbd>V</kbd> 切换人称　</>}<kbd>Esc</kbd> 返回</div>
      <div className="pad">{dirKeys.slice(0,mode==='fly'?6:4).map(([key,Icon,name])=><button key={key} aria-label={name}
        onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);actions.current?.press(key,true)}}
        onLostPointerCapture={()=>actions.current?.press(key,false)}
        onPointerCancel={()=>actions.current?.press(key,false)}
        onPointerUp={()=>actions.current?.press(key,false)}><Icon/></button>)}</div>
    </aside>
  </section>
}
