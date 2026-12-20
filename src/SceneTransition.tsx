import {useLayoutEffect,useRef,useState,type RefObject} from 'react'
import {Building2,BookOpen,Footprints,GraduationCap,Plane,Trees,MapPinned,Snowflake} from 'lucide-react'
import {sites,type Mode} from './data'
import type {Room} from './lessons'

type Props={host:RefObject<HTMLDivElement|null>,mode:Mode,room:Room|null,trip?:{id:string}}
type Phase='cover'|'reveal'|'idle'

function destination(id:string):[string,typeof Building2]{
  switch(id){
    case 'boot':return ['数字校园',Building2]
    case 'orbit':return ['校园总览',Building2]
    case 'roam':return ['人物漫游',Footprints]
    case 'fly':return ['自由飞行',Plane]
    case 'hall':return ['第一教学楼 · 教室',GraduationCap]
    case 'library':return ['图书馆 · 阅览室',BookOpen]
    case 'youth':return ['五四主题雕塑 · 不负青春',MapPinned]
    case 'gallery':return ['湖畔长廊',Trees]
    case 'outside':return ['返回校园',Trees]
    case 'ice':return ['湖面滑行',Snowflake]
    case 'shore':return ['湖岸步道',Trees]
    default:return [sites.find(site=>'site-'+site.id===id)?.name??'校园漫游',MapPinned]
  }
}

// The overlay is a sibling of the world. Never re-mount WebGL during a visit.
export function SceneTransition({host,mode,room,trip}:Props){
  const family=mode==='first'||mode==='third'?'roam':mode
  const previous=useRef<{family:string,room:Room|null,trip?:Props['trip']}|undefined>(undefined)
  const [target,setTarget]=useState('boot')
  const [phase,setPhase]=useState<Phase>('cover')
  useLayoutEffect(()=>{
    const world=host.current!
    const prev=previous.current
    const id=!prev?'boot':prev.trip!==trip&&trip?trip.id:room??(family==='roam'&&prev.room?'outside':family)
    previous.current={family,room,trip}
    setTarget(id)
    setPhase('cover')
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
    const start=performance.now(),before=world.dataset.metrics
    const cover=prev&&!reduced?115:0
    const minimum=reduced?0:id==='boot'?240:id.startsWith('site-')?320:620
    // Let the compositor paint over the departing scene before Three.js
    // creates the interior geometry and compiles its materials.
    if(cover)world.dataset.cover='true'
    let frame=0,timer=0,drawn=false
    const advance=()=>{
      const elapsed=performance.now()-start
      if(elapsed>=cover)delete world.dataset.cover
      const s=world.dataset
      const view=s.mode==='first'||s.mode==='third'?'roam':s.mode
      const ready=s.ready==='true'&&view===family&&s.room===(room??'outside')&&s.metrics!==before&&s.walker!=='loading'
      if((ready&&drawn&&elapsed>=minimum)||elapsed>12000){
        setPhase(reduced?'idle':'reveal')
        if(!reduced)timer=window.setTimeout(()=>setPhase('idle'),240)
        return
      }
      drawn=ready
      frame=requestAnimationFrame(advance)
    }
    frame=requestAnimationFrame(advance)
    return ()=>{cancelAnimationFrame(frame);clearTimeout(timer);delete world.dataset.cover}
  },[host,family,room,trip])
  const [name,Icon]=destination(target)
  return <div className="scene-transition" aria-live="polite" role="status" data-active={phase!=='idle'} data-phase={phase}
      data-target={target} hidden={phase==='idle'}>
    {phase!=='idle'&&<div className="transfer-core">
      <div className="transfer-glyph" aria-hidden="true"><i/><i/><i/><Icon strokeWidth={1.6}/></div>
      <strong>{name}</strong>
      <span>{target==='boot'?'正在载入三维校园':'正在切换场景'}</span>
      <div className="transfer-track" aria-hidden="true"/>
    </div>}
  </div>
}
