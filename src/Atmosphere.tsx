import {CloudFog,CloudRain,CloudSun,MoonStar,Pause,Play,RotateCcw,Snowflake,Sun,Sunrise,Sunset} from 'lucide-react'
import {useEffect,useState} from 'react'
import type {Climate} from './weather'

const skies=[['clear','晴天',Sun],['cloud','多云',CloudSun],['rain','下雨',CloudRain],['snow','下雪',Snowflake],['mist','雾天',CloudFog]] as const
const two=(n:number)=>String(n).padStart(2,'0')
export function Atmosphere({value,onChange,paused}:{value:Climate,onChange:(v:Climate)=>void,paused:boolean}){
  const [playing,play]=useState(false)
  const {minutes,weather}=value, hour=minutes/60
  const label=two(Math.floor(hour))+':'+two(minutes%60)
  const Period=hour<5.5||hour>19?MoonStar:hour<7.5?Sunrise:hour>16.5?Sunset:Sun
  useEffect(()=>{
    if(!playing||paused)return
    const id=window.setTimeout(()=>onChange({...value,minutes:(minutes+5)%1440}),160)
    return ()=>clearTimeout(id)
  },[playing,paused,value,minutes,onChange])
  function seek(n:number){play(false);onChange({...value,minutes:n})}
  return <section className="atmosphere" aria-label="场景时间与天气">
    <div className="surface-state" title="场景模拟温度与地表状态，百分比为演示强度" />
    <button className="time-play" title={playing?'停止时间推演':'播放一昼夜'} aria-label={playing?'停止时间推演':'播放一昼夜'} disabled={paused} onClick={()=>play(!playing)}>
      {playing&&!paused?<Pause size={16} fill="currentColor"/>:<Play size={16} fill="currentColor"/>}
    </button>
    <span className="time-value" title="调节光照和模拟温度，教学日快照保持不变"><Period size={21}/><output>{label}</output></span>
    <div className="timeline">
      <input type="range" aria-label="场景时间" aria-valuetext={label} min="0" max="1439" step="1" value={minutes} onChange={e=>seek(+e.target.value)} onPointerUp={e=>e.currentTarget.blur()}/>
      <div>{[0,6,12,18,24].map(h=><button key={h} onClick={()=>seek(h===24?1439:h*60)} title={h===24?'23:59':two(h)+':00'}>{two(h)}</button>)}</div>
    </div>
    <div className="weather-options" role="group" aria-label="天气">
      {skies.map(([id,name,Icon])=><button key={id} title={name} aria-label={name} data-weather={id} aria-pressed={weather===id} onClick={()=>onChange({...value,weather:id})}>
        <Icon size={21}/><span>{name}</span>
      </button>)}
    </div>
    <button title="恢复默认光照和天气" aria-label="恢复默认光照和天气" onClick={()=>{play(false);onChange({minutes:990,weather:'clear'})}}><RotateCcw size={18}/></button>
  </section>
}
