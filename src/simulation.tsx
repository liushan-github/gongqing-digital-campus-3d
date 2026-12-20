import {createContext,useContext,useEffect,useMemo,useState,type ReactNode} from 'react'
import {classes,power,seats,services,sites,total,type Site} from './data'

// One illustrative teaching-hour loop. Gauges can fall, while visit counts
// and metered energy can only increase within the hour. All views read the
// same sample; changing a layer or picking a building never restarts it.
export function sample(step:number){
  const wave=(n:number,period:number)=>Math.round(n*Math.sin(step/period))
  const arrivals=Math.floor(step*.74)
  const serviceCounts=[services[0][1]+wave(32,2.7)+wave(13,1.4),services[1][1]+arrivals,
    services[2][1]+step+Math.floor(step*.32),services[3][1]+Math.floor(step*.22)]
  const seated=seats.map(([,n],i)=>n+wave(5+i,1.7+i*.62))
  const open=classes.map((c,i)=>c.open.map(n=>n+wave(2,1.25+i*1.12)))
  const places=sites.map((s,i)=>({
    people:s.people+wave(9+i,2.7+i*.48)+wave(3,1.5+.08*i),
    energy:s.energy+Math.floor(step*s.energy/80000)
  }))
  const today=[...power[0]]
  today[today.length-1]+=Math.floor(step*.24)
  const values=(s:Site)=>places[sites.indexOf(s)]
  const people=places.map(p=>p.people),energy=places.map(p=>p.energy)
  const metrics={
    overview:[[8462+wave(8,3.1), '当前在校','人'],[126,'今日课程','门'],[serviceCounts[1],'今日到馆','人次']],
    people:[[total(people),'重点场所人数','人'],[sites.length,'监测场所','处'],[Math.max(...people),'单处最高','人']],
    energy:[[total(today),'全校今日用电','kWh'],[total(energy),'重点场所用电','kWh'],[Math.max(...today),'单时最高','kWh']]
  } as const
  return {step,places,values,metrics,serviceCounts,open,seated,today}
}
export type Sample=ReturnType<typeof sample>
const Feed=createContext({current:sample(0),live:false,toggle:()=>{}})
export const useFeed=()=>useContext(Feed)
export function Simulation({children}:{children:ReactNode}){
  const [step,next]=useState(0)
  const [live,run]=useState(()=>!new URLSearchParams(location.search).has('snapshot')&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(()=>{
    if(!live)return
    const id=setInterval(()=>{
      if(!document.hidden&&!document.documentElement.classList.contains('pause'))next(v=>(v+1)%720)
    },5000)
    return ()=>clearInterval(id)
  },[live])
  const current=useMemo(()=>sample(step),[step])
  return <Feed.Provider value={{current,live,toggle:()=>run(on=>!on)}}>{children}</Feed.Provider>
}
