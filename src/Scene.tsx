import {SceneTransition} from './SceneTransition'
import {SceneHint} from './SceneHint'
import {CampusLife,useActivities} from './CampusLife'
import type {Room} from './lessons'
import {Compass,CloudSun,Hand,Keyboard,Mouse,SlidersHorizontal,Snowflake} from 'lucide-react'
import {Minimap} from './Minimap'
import {Atmosphere,WeatherButton} from './Atmosphere'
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
  const [trip,setTrip]=useState<{id:string}>()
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
    if(id==='gallery')jump('gallery')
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
  useEffect(()=>{
    if(roaming||failed||(panel!=='scene'&&panel!=='weather'))return
    const stage=host.current!.parentElement!
    const trigger=stage.querySelector<HTMLButtonElement>('.scene-rail [data-tool="'+panel+'"]')!
    const popover=stage.querySelector('#'+trigger.getAttribute('aria-controls'))!
    function outside(e:Event){
      const node=e.target as Node
      if(!trigger.contains(node)&&!popover.contains(node))setPanel('')
    }
    function dismiss(e:KeyboardEvent){
      // The weather controls live outside the rail so roaming can reuse them.
      if(e.key==='Tab'&&panel==='weather'){
        const first=popover.querySelector<HTMLElement>('button:not(:disabled)')!
        if(e.target===trigger&&!e.shiftKey){e.preventDefault();first.focus();return}
        if(e.target===first&&e.shiftKey){e.preventDefault();trigger.focus();return}
      }
      if(e.key!=='Escape')return
      // Close only the top layer, keeping an open building detail in place.
      e.preventDefault()
      e.stopPropagation()
      setPanel('')
      trigger.focus({preventScroll:true})
    }
    document.addEventListener('pointerdown',outside,true)
    document.addEventListener('focusin',outside,true)
    document.addEventListener('keydown',dismiss,true)
    return ()=>{
      document.removeEventListener('pointerdown',outside,true)
      document.removeEventListener('focusin',outside,true)
      document.removeEventListener('keydown',dismiss,true)
    }
  },[roaming,failed,panel,setPanel])
  function switchLayer(l:Layer){setPanel('');focus(undefined);setLayer(l);setLabels(true);actions.current?.reset()}
  function jump(id:string){
    if(!id)return
    const place=id==='ice'?(host.current?.dataset.surface==='water'?'shore':'ice'):id==='gallery'?id:'site-'+id
    setTrip({id:place})
    setPanel('');actions.current?.teleport(id);focus(undefined)
  }
  const toggler=<button className="mode-toggle" aria-pressed={holo} onClick={()=>setHolo(!holo)} data-tip={holo?'切回写实场景':'切换全息场景'} aria-keyshortcuts="H"><ScanLine size={17}/><span className={roaming?'tool-caption':''}>{holo?'写实场景':'全息场景'}</span></button>
  const dirKeys=[['KeyW',ArrowUp,'前进'],['KeyA',ArrowLeft,'左移'],['KeyS',ArrowDown,'后退'],['KeyD',ArrowRight,'右移'],['KeyE',ArrowUpFromLine,'上升'],['KeyQ',ArrowDownToLine,'下降']] as const
  return <section data-panel={panel} onPointerDown={e=>{if(panel&&panel!=='controls'&&(e.target as Element).matches('.world canvas'))setPanel('')}} onClick={e=>{
    // Pointer controls release focus for walking shortcuts. Keyboard users
    // retain native Space/Enter activation on the focused control.
    if(roaming&&e.detail>0&&(e.target as Element).closest('button'))host.current?.querySelector('canvas')?.focus({preventScroll:true})
  }} className={'stage '+(paused?'held ':'')+(roaming?'roaming ':'')+(holo?'hologram':'')} data-tab={layer} aria-label="三维校园">
    <div className="world" ref={host} hidden={failed}/>
    {!failed&&<SceneTransition host={host} mode={mode} room={room} trip={trip}/>}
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
    {!roaming&&<>
      {layer!=='overview'&&!active&&!failed&&<div className="legend"><i/>{layer==='people'?'人流热力':'用电管网'} <span>{fmt(Math.min(...sites.map(s=>s[layer])))}</span> <b/> {fmt(Math.max(...sites.map(s=>s[layer])))} {layer==='people'?'人':'kWh'}</div>}
      <div className="scene-rail">
        {!failed&&<div className="enter"><button className="mode-toggle" data-tip="进入人物漫游" aria-keyshortcuts="V" onClick={()=>changeMode('third')}><Footprints/>人物漫游</button></div>}
        <nav className="layers" aria-label="场景图层">{layers.map(([id,name,Icon])=><button key={id} data-tip={id==='overview'?'查看校园总览':id==='people'?'查看场所人流热力图':'查看楼宇用电管网'} aria-pressed={id===layer} onClick={()=>switchLayer(id)}><Icon/>{name}</button>)}</nav>
        {!failed&&<>
          <WeatherButton value={climate} open={panel==='weather'} onToggle={()=>toggle('weather')}/>
          <button className="scene-tools" data-tool="scene" data-tip={panel==='scene'?'收起场景工具':'场景工具 · 全息、视角与动效'} aria-label="场景工具"
              aria-expanded={panel==='scene'} aria-controls="scene-tools" data-adjusted={holo||!labels||paused} onClick={()=>toggle('scene')}>
            <SlidersHorizontal/>
          </button>
          <div id="scene-tools" className="instruments" role="group" aria-label="场景工具" hidden={panel!=='scene'}>
            <div className="holo-control">{toggler}</div>
            <i/>
            <button aria-label="放大" data-tip="放大视角" onClick={()=>actions.current?.zoom(1.2)}><Plus/></button>
            <button aria-label="缩小" data-tip="缩小视角" onClick={()=>actions.current?.zoom(1/1.2)}><Minus/></button>
            <button aria-label="旋转视角" onClick={()=>actions.current?.turn()}><RotateCw/></button>
            <button aria-label="复位视角" aria-keyshortcuts="R" onClick={()=>actions.current?.reset()}><LocateFixed/></button>
            <i/>
            <button aria-label={labels?'隐藏标注':'显示标注'} aria-pressed={labels} onClick={()=>setLabels(!labels)}><Tags/></button>
            <button aria-label={paused?'播放动效':'暂停动效'} onClick={()=>setPaused(!paused)}>{paused?<Play/>:<Pause/>}</button>
          </div>
        </>}
      </div>
    </>}
    {!failed&&<Atmosphere value={climate} onChange={setClimate} paused={paused} open={panel==='weather'}/>}
    <aside className={'tour'+(room?' indoors':'')+(seated?' sitting':'')} hidden={!roaming||failed}>
      <nav className="tourbar" aria-label="漫游工具栏">
        <button data-tip={room?'返回校园':'退出漫游'} aria-keyshortcuts="Escape" onClick={()=>room?travel(null):changeMode('orbit')}><CornerUpLeft/><span className={room?'':'tool-caption'}>{room?'返回校园':'退出漫游'}</span></button><i/>
        {modes.filter(([id])=>id!=='fly'||!room&&!seated).map(([id,name,Icon])=><button key={id} className="view-mode" data-tip={name} aria-keyshortcuts={id==='fly'?'F':'V'} aria-pressed={id===mode} onClick={()=>changeMode(id)}><Icon/><span className={id===mode?'':'tool-caption'}>{name}</span></button>)}
        {mode==='third'&&<><i/><div className="characters" role="group" aria-label="漫游角色">
          {(['male','female'] as const).map(id=><button key={id} data-student={id} aria-pressed={id===shown} data-tip={id==='male'?'切换到男生':'切换到女生'} aria-keyshortcuts="C" onClick={()=>{actions.current?.retry(id);setStudent(id)}}>
            {id==='male'?'男生':'女生'}
          </button>)}
          {!seated&&<button data-tip="切换正面与跟随视角" aria-keyshortcuts="P" onClick={()=>actions.current?.portrait()}><Eye/><span className="tool-caption"><span className="face">看正面</span><span className="follow">跟随</span></span></button>}
          <span role="status" className="avatar-loading">正在载入{student==='male'?'男生':'女生'}模型</span>
          <span role="alert" className="avatar-error">模型载入失败，点角色重试</span>
        </div></>}
        {mode!=='fly'&&<button data-tool="actions" data-tip="人物动作 · 也可以点击人物" aria-label="人物动作" aria-pressed={panel==='actions'} onClick={()=>toggle('actions')}><Hand/></button>}
        <i/>
        {!room&&!seated&&mode!=='fly'&&<button data-tool="visit" data-tip="校园体验 · 听课、借书、游览长廊" aria-label="校园体验" aria-pressed={panel==='visit'} onClick={()=>toggle('visit')}><Compass/></button>}
        {roaming&&!room&&<><button data-tool="weather" aria-label="时间和天气" aria-controls="scene-weather" aria-expanded={panel==='weather'} aria-pressed={panel==='weather'} onClick={()=>toggle('weather')}><CloudSun/><span className="tool-caption">天气</span></button>{toggler}</>}
        {!seated&&<button data-tool="controls" data-tip="方向键与操作帮助" aria-label="操作帮助" aria-pressed={panel==='controls'} onClick={()=>toggle('controls')}><Keyboard/></button>}
        <button aria-label={paused?'播放动效':'暂停动效'} onClick={()=>setPaused(!paused)}>{paused?<Play/>:<Pause/>}</button>
      </nav>
      {roaming&&mode!=='fly'&&<CampusLife life={life} go={go} allowActions={mode==='third'} perform={id=>{actions.current?.perform(id);setPanel('')}}/>}
      <button className="ice-tour" onClick={()=>jump('ice')} aria-label="切换冰面滑行与岸边漫游">
        <Snowflake size={18}/><Footprints size={18}/>
      </button>
      <Minimap onVisit={jump}/>
      <div className="guide" role="group" aria-label="操作说明">
        <span><span className="guide-keys">{[...'WASD'].map(k=><kbd key={k}>{k}</kbd>)}</span>移动</span>
        <span><Mouse size={17}/>拖动转向</span>
        <span><kbd>Shift</kbd>加速</span>
        {mode==='fly'?<><span><kbd>Q</kbd>下降</span><span><kbd>E</kbd>上升</span></>:<>
          <span><kbd>V</kbd>切换人称</span><span><kbd>空格</kbd>跳跃</span></>}
        <span><kbd>Esc</kbd>收起</span>
      </div>
      <div className="pad" role="group" aria-label="方向控制">{dirKeys.slice(0,mode==='fly'?6:4).map(([key,Icon,name])=><button key={key} aria-label={name} aria-keyshortcuts={key.slice(3)}
        onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);actions.current?.press(key,true)}}
        onLostPointerCapture={()=>actions.current?.press(key,false)}
        onPointerCancel={()=>actions.current?.press(key,false)}
        onPointerUp={()=>actions.current?.press(key,false)}><Icon/><kbd aria-hidden="true">{key.slice(3)}</kbd></button>)}</div>
    </aside>
    <SceneHint mode={mode} panel={panel}/>
  </section>
}
