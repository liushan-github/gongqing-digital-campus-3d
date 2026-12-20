import {useEffect,useRef,useState} from 'react'
import {ChevronDown,Map as MapIcon,MapPin,Maximize2,Minimize2,Navigation} from 'lucide-react'
import {sites,type Site} from './data'
import './minimap.css'

// One map unit is one metre. The SVG origin offset is shared with engine.walk.
// Keep artwork in world coordinates, with the long avenue running along Z.
const origin=[270,290] as const
const roads=[
  [-50,37,148,37,10],[57,-185,57,211,9],[149,-89,149,201,8],
  [4.5,111,57.5,111,6],[-156.5,-44,158.5,-44,9],[-37,-201,-37,-39,8],
  [-45,-148,155,-148,8],[-104.5,181,168.5,181,8],[3,-93.5,3,-46.5,8],
  [0,34,0,218,16]
]
const buildings=[
  [0,-9,101,18],[0,9.5,18,19],[101,120,77,18],[101,64,77,18],
  [105,6,78,18],[75,92,6.2,38],[14,-111,66,24],[13,-97,18,5]
]
const residences=[[-6,-184],[-51,-229],[56,-210],[117,-194],[121,-116],
  [102,-72],[-198,-111],[-199,-157],[182,26],[183,110],[-130,-257]]
const placeLabel:Record<Site['id'],[number,number,string]>={
  field:[-44,-42,'田径场'],dorm:[0,-32,'学生公寓'],library:[65,0,'图书馆'],
  admin:[-65,0,'行政楼'],lab:[65,0,'实验楼'],courts:[-66,-3,'篮球场'],
  hall:[74,0,'教学楼'],gate:[-66,0,'北门']
}
const landmarkOrder=['dorm','field','library','admin','lab','courts','hall','gate'] as const
const landmarks=landmarkOrder.map(id=>sites.find(p=>p.id===id)!)

// Uneven tree crowns at map scale, grouped into three paths to keep the SVG small.
function canopy(seed:number){
  let n=seed
  const rand=(limit:number)=>{
    n=(Math.imul(n,1664525)+1013904223)>>>0
    return Math.floor(n/4294967296*limit)
  }
  return Array.from({length:38},()=>{
    const radius=4+rand(8),x=rand(144),y=radius+rand(144-radius*2)
    const arc='a'+radius+' '+radius+' 0 1 0 '
    return 'M'+x+' '+y+arc+2*radius+' 0'+arc+(-2*radius)+' 0'
  }).join('')
}

function block(x:number,z:number,w:number,d:number,residence=false){
  return <g key={x+','+z} transform={'translate('+(x-w/2)+' '+(z-d/2)+')'}>
    <rect x={2.7} y={4.2} width={w} height={d} fill="#052026" opacity=".76"/>
    <rect width={w} height={d} rx="1.6" fill={residence?'#62867e':'#84aaa0'} stroke="#b7d7c5" strokeWidth="1.3"/>
    {w>24&&<>
      <path d={'M3 4H'+(w-3)+' M3 '+(d-3)+'H'+(w-3)} stroke="#3c6763" strokeWidth="1.9"/>
      <path d={'M5 4h5v'+(d-7)+'h-5Z M'+(w-10)+' 4h5v'+(d-7)+'h-5Z'} fill="#abc4af"/>
    </>}
  </g>
}

const artwork=<g transform={'translate('+origin.join(' ')+')'} aria-hidden="true" pointerEvents="none">
  <defs>
    <linearGradient id="campusLake" x1="0" y1="0" x2=".85" y2=".5">
      <stop stopColor="#0a4d69"/><stop offset=".8" stopColor="#116583"/><stop offset="1" stopColor="#267d90"/>
    </linearGradient>
    <pattern id="campusGrove" width="158" height="144" patternUnits="userSpaceOnUse" patternTransform="rotate(17)">
      <path fill="#154b40" d={canopy(3550)}/>
      <path fill="#215e4b" d={canopy(3560)}/>
      <path fill="#195345" d={canopy(3680)}/>
    </pattern>
    <pattern id="campusRipples" width="45" height="33" patternUnits="userSpaceOnUse">
      <path d="M4 8q5-3 10 0t10 0M25 24q4-2.5 8 0t8 0" fill="none" stroke="#65c6d0" opacity=".36" strokeWidth="1.7" strokeLinecap="round"/>
    </pattern>
  </defs>
  <rect x="-270" y="-290" width="540" height="540" fill="#103e36"/>
  <rect x="-270" y="-290" width="540" height="540" fill="url(#campusGrove)" opacity=".65"/>
  <path d="M-47-240H86V-215H158V-153H216V145H160V218H-57V-38H-47Z" fill="#1d5446"/>
  <path d="M-53-133H-22V-39H-53ZM-50-33H51V31H-50ZM10 46H51V175H10ZM64-31H146V-12H64ZM64 44H145V53H64ZM60 77H143V107H60Z" fill="url(#campusGrove)"/>
  <rect x="-255" y="-20.5" width="194" height="173" rx="7" fill="url(#campusLake)" stroke="#488f95" strokeWidth="2"/>
  <rect x="-252" y="-18" width="188" height="167" rx="5" fill="url(#campusRipples)"/>
  <path d="M-58-26V159 M-245-26H-57M-245 158H-57" fill="none" stroke="#8cae9b" strokeWidth="3.6"/>
  <path d="M-54-19V152 M-241-32H-65M-241 165H-65" fill="none" stroke="#418160" strokeWidth="6" strokeDasharray=".5 10" strokeLinecap="round"/>
  <path d="M-37 188H37V226H-37ZM-13 17H13V34H-13ZM-4-95H26V-80H-4Z" fill="#557875"/>
  {[true,false].map(edge=><g key={String(edge)} stroke={edge?'#819c8f':'#526e6c'} fill="none">
    {roads.map(([x,z,endX,endZ,w],i)=><path key={i} d={'M'+x+' '+z+'L'+endX+' '+endZ} strokeWidth={w+(edge?3:0)}/>)}
  </g>)}
  <path d="M-46 37H144 M57-179V200 M149-85V197 M-151-44H159 M-37-202V-47 M-39-148H152 M-103 181H166" stroke="#b4c7bd" opacity=".8" strokeWidth="1.2" strokeDasharray="4 5" fill="none"/>
  <path d="M0 47V172" stroke="#d4b881" strokeWidth="1.8"/>
  <path d="M-8 48V173 M8 48V173" stroke="#b0c8bc" strokeWidth="1.1"/>
  <path d="M-12 51V169 M12 51V105 M12 121V169" stroke="#59a372" strokeWidth="5" strokeLinecap="round" strokeDasharray=".6 8"/>
  <path d="M36 43Q38 55 31 61T33 72Q35 78 22 87T17 108 M9 70Q23 63 31 66M31 78Q43 85 51 84 M35 115Q43 119 35 135T42 155L46 176 M35 137Q39 141 51 137" fill="none" stroke="#91a87e" strokeWidth="2.5"/>
  <path d="M61 161H146 M22 114V177" stroke="#617973" fill="none" strokeWidth="6"/>
  <path d="M69 155H96M16 122V152" stroke="#96ada3" strokeWidth="5" strokeDasharray="1 2" fill="none"/>
  <g transform="translate(-101 -130)">
    <rect x="-48" y="-72" width="96" height="144" rx="45" fill="#ab7058" stroke="#cb9278" strokeWidth="2"/>
    <rect x="-43" y="-67" width="86" height="134" rx="41" stroke="#e3ba92" strokeWidth="1.3" fill="none"/>
    <rect x="-37" y="-61" width="74" height="122" rx="35" fill="#508458"/>
    <path d="M-30-44H30V44H-30ZM-30 0H30 M-16-44V-30H16V-44 M-16 44V30H16V44" fill="none" stroke="#c6d6b2" strokeWidth="1.3"/>
    <path d="M-55-44V44" stroke="#809995" strokeWidth="10"/>
  </g>
  {[60,84,108,132,156].map(z=><g key={z} transform={'translate(-34 '+z+')'}>
    <rect x="-17" y="-10.5" width="34" height="21" rx="1" fill="#8d6957"/>
    <rect x="-15" y="-9" width="30" height="18" fill="#2e806e" stroke="#bfdabf"/>
    <path d="M0-9V9M-15 0H-8M15 0H8" stroke="#bdd6c2" strokeWidth="1.25"/>
    <circle r="3" fill="none" stroke="#bdd6c2"/>
  </g>)}
  {residences.map(([x,z])=>block(x,z,52,15,true))}
  {buildings.map(([x,z,w,d])=>block(x,z,w,d))}
  {[-17,17].map(x=>block(x,211,12,4))}
  <path d="M-6 207H6" stroke="#bbccc3" strokeWidth="4"/>
</g>

const compass=<g className="map-compass" transform="translate(490 51)" aria-hidden="true">
  <circle r="36" fill="#05272c" fillOpacity=".85" stroke="#619f92" strokeWidth="1.5"/>
  <text y="-6" textAnchor="middle" fontFamily="Arial,sans-serif" fontWeight="700" fontSize="22" fill="#ecfff7">N</text>
  <path d="M0-3L-13 22L0 16Z" fill="#dcfff1"/>
  <path d="M0-3L13 22L0 16Z" fill="#6de3c6"/>
</g>

const player=<g className="map-person" pointerEvents="none" aria-hidden="true">
  <defs>
    <radialGradient id="studentSight" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="81">
      <stop stopColor="#ffea97" stopOpacity=".85"/><stop offset="1" stopColor="#ffdf83" stopOpacity=".04"/>
    </radialGradient>
  </defs>
  <path d="M0 0L-56-58A81 81 0 0 1 56-58Z" fill="url(#studentSight)"/>
  <path d="M-56-58L0 0L56-58" fill="none" stroke="#ffe696" strokeOpacity=".68" strokeWidth="1.6"/>
  <g className="map-pointer">
    <circle r="22" fill="#ffe396" fillOpacity=".19" stroke="#fff5b7" strokeOpacity=".86" strokeWidth="1.6"/>
    <path d="M0-17L12 13L0 7L-12 13Z" fill="#ffd26f" stroke="#082b32" strokeWidth="7" strokeLinejoin="round"/>
    <path d="M0-17L12 13L0 7L-12 13Z" fill="#ffda76" stroke="#fff9db" strokeWidth="2.5" strokeLinejoin="round"/>
  </g>
</g>

export function Minimap({onVisit}:{onVisit:(id:string)=>void}){
  const container=useRef<HTMLDivElement>(null)
  const [expanded,setExpanded]=useState(false)
  const [selected,setSelected]=useState('')
  const [preview,setPreview]=useState('')
  const Resize=expanded?Minimize2:Maximize2
  const change=expanded?'收起地图':'展开全图'
  function visit(id:string){
    setSelected(id)
    onVisit(id)
  }
  useEffect(()=>{
    const tour=container.current?.closest<HTMLElement>('.tour')
    if(!tour)return
    const visibility=new MutationObserver(()=>{
      if(tour.hidden){
        setSelected('')
        setExpanded(false)
        setPreview('')
      }
    })
    visibility.observe(tour,{attributes:true,attributeFilter:['hidden']})
    return ()=>visibility.disconnect()
  },[])
  useEffect(()=>{
    function key(e:KeyboardEvent){
      if(!container.current?.closest('.tour:not([hidden]):not(.indoors):not(.sitting)')||e.ctrlKey||e.altKey||e.metaKey||e.repeat)return
      if(e.target instanceof HTMLElement&&(e.target.matches('input,select,textarea')||e.target.isContentEditable))return
      if(e.code==='KeyR')setSelected('')
      if(e.code==='KeyM'||(expanded&&e.key==='Escape')){
        e.preventDefault()
        e.stopImmediatePropagation()
        setExpanded(!expanded)
      }
    }
    window.addEventListener('keydown',key,true)
    return ()=>window.removeEventListener('keydown',key,true)
  },[expanded])

  return <div className="mini" ref={container} data-expanded={expanded} role="region" aria-label="校园地图">
    <div className="mini-heading">
      {preview?<><MapPin size={18}/><span>{preview}</span></>:<><MapIcon size={18}/><span>校园地图</span></>}
      <button type="button" aria-keyshortcuts="M" aria-label={change} aria-expanded={expanded}
        onClick={()=>setExpanded(!expanded)}>
        <kbd>M</kbd><Resize size={17}/>
      </button>
    </div>
    <div className="minimap">
      <svg viewBox="0 0 540 540" role="group" aria-label="选择地点快速到达">
        {artwork}
        {landmarks.map((s,index)=>{
          const [dx,dy,short]=placeLabel[s.id]
          const x=s.id==='gate'?-17:s.x,z=s.id==='gate'?211:s.z
          return <g key={s.id} className="map-point" role="button" aria-label={'前往'+s.name} tabIndex={0}
            transform={'translate('+(origin[0]+x)+' '+(origin[1]+z)+')'}
            aria-pressed={s.id===selected}
            onPointerEnter={()=>setPreview(s.name)} onPointerLeave={()=>setPreview('')}
            onFocus={()=>setPreview(s.name)} onBlur={()=>setPreview('')}
            onClick={()=>visit(s.id)}
            onKeyDown={e=>{
              if(e.key==='Enter'||e.key===' '){
                e.preventDefault()
                if(!e.repeat)visit(s.id)
              }
              if(e.key.startsWith('Arrow')){
                e.preventDefault()
                e.stopPropagation()
                const points=container.current?.querySelectorAll<SVGGElement>('.map-point')
                const delta=e.key==='ArrowLeft'||e.key==='ArrowUp'?-1:1
                points?.[(index+delta+landmarks.length)%landmarks.length].focus({preventScroll:true})
              }
            }}>
            <title>{'前往'+s.name}</title>
            <rect x="-27" y="-27" width="54" height="54" fill="transparent"/>
            <circle className="map-halo" r="17"/>
            <circle className="map-dot" r={expanded?6.7:8.3}/>
            <text x={dx} y={dy} dy=".36em" textAnchor="middle">{expanded?s.name:short}</text>
          </g>
        })}
        {player}
        {compass}
        <g className="map-scale" transform="translate(30 511)" aria-hidden="true">
          <path d="M0-7V0H50V-7M25 0V-4"/>
          <text x="25" y="-14" textAnchor="middle">50 m</text>
        </g>
      </svg>
    </div>
    <div className="mini-travel">
      <Navigation size={17}/>
      <select aria-label="漫游地点" value={selected} onKeyDown={e=>e.stopPropagation()}
        onChange={e=>{visit(e.currentTarget.value);e.currentTarget.blur()}}>
        <option value="" disabled>快速到达</option>
        {sites.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}
        <option value="youth">五四主题雕塑</option>
      </select>
      <ChevronDown size={18}/>
    </div>
  </div>
}
