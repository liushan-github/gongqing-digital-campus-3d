import * as T from 'three'
import {retention,rippleField} from './groundwater'
import {snowTracks} from './tracks'
import {createSpray} from './spray'
import type {Effects} from './materials'
import type {buildCampus} from './campus'
import type {loadWalker} from './walker'

type Actor=Awaited<ReturnType<typeof loadWalker>>
type Terrain=ReturnType<typeof buildCampus>['terrain']
const {smoothstep,clamp}=T.MathUtils
const hard=(map:string)=>map==='road'||map==='paving'

// Velocity is independent of the requested movement. Only ice carries
// momentum through release or a reversal. Resolve each axis after collision.
export function traction(){
  const velocity=new T.Vector3()
  const error=new T.Vector3()
  let balance=0,lateral=0
  function advance(wish:T.Vector3,gripLoss:number,dt:number,airborne:boolean){
    const active=wish.lengthSq()>0
    if(gripLoss<.04)velocity.copy(wish)
    else if(!airborne){
      const delta=error.subVectors(wish,velocity)
      const limit=dt*T.MathUtils.lerp(28,active?2.85:1.12,Math.sqrt(gripLoss))
      velocity.add(delta.clampLength(0,limit))
    }
    const speed=velocity.length()
    const mismatch=error.subVectors(velocity,wish).length()
    balance=gripLoss*clamp(.12*speed+.62*mismatch,0,1)
    lateral=clamp((wish.x*velocity.z-wish.z*velocity.x)/Math.max(1,speed*wish.length()),-1,1)
    return {velocity,balance,lateral}
  }
  function reset(){velocity.setScalar(0);balance=lateral=0}
  return {advance,reset,velocity}
}

export function footfalls(world:T.Scene,fx:Effects,terrain:Terrain,host:HTMLElement){
  const {u}=fx,tracks=snowTracks(world),spray=createSpray(world)
  const waves=rippleField()
  u.waveMap.value=waves.map
  u.waveCentre.value=waves.centre
  u.soleMap.value=tracks.map
  u.trackCentre.value=tracks.centre
  let left=false,right=false,airborne=false,wet=0,prints=0,landings=0
  let contactTime=-10
  const data=host.dataset
  function iceAt(x:number,z:number){
    const ice=u.ice.value
    if(ice<.04)return 0
    const {map}=terrain(x,z)
    if(map==='water')return 1
    if(!hard(map))return 0
    const glazed=retention(x,z,map==='road',ice)
    return smoothstep(ice,.15,.82)*(.40+.6*glazed)*(1-.16*u.snowCover.value)
  }
  function press(p:T.Vector3,heading:number,v:T.Vector3,landing:boolean){
    const {map,h}=terrain(p.x,p.z)
    if(map==='shelter')return
    const time=u.clockSec.value
    const speed=v.length()
    const snow=u.snowCover.value,ice=u.ice.value
    const pool=hard(map)?retention(p.x,p.z,map==='road',u.puddles.value):0
    const force=landing?1.67:clamp(.46+speed*.10,.48,1)
    if(pool>.08&&ice<.38&&snow<.32){
      const strength=force*(.46+.54*pool)
      spray.burst('water',p.x,h+.008,p.z,v.x,v.z,strength)
      waves.add(p.x,p.z,time,strength)
      u.lastImpact.value=time
      data.splashes=String(++wet)
      data.impact=landing?'water-landing':'water-step'
    }else if(snow>.04){
      const onLake=map==='water'
      const strength=force*Math.sqrt(snow)*(onLake?.53:1)
      tracks.stamp(p.x,h,p.z,heading,time,landing?1.3:1)
      if(strength>.12)spray.burst('snow',p.x,h+.01,p.z,v.x,v.z,strength)
      data.footsteps=String(++prints)
      data.impact=landing?'snow-landing':'snow-step'
    }else return
    contactTime=time
    data.contact=[p.x,h,p.z].map(n=>n.toFixed(3)).join(',')
  }
  function step(actor:Actor,heading:number,velocity:T.Vector3,moving:boolean,paused:boolean){
    const up=actor.lift()>.001
    const landing=airborne&&!up
    airborne=up
    if(up){left=right=true;return}
    if(paused||!moving&&!landing||u.snowCover.value<.04&&u.puddles.value<.001)return
    if(!landing&&actor.phase().action==='jump')return
    actor.body.updateMatrixWorld(true)
    const soles=actor.soles()
    const level=actor.body.position.y
    function test(p:T.Vector3,raised:boolean){
      const gap=p.y-level
      if(landing||raised&&gap<.012){
        press(p,heading,velocity,landing)
        return false
      }
      return gap>.025||raised
    }
    left=test(soles.left,left)
    right=test(soles.right,right)
    if(landing)data.landings=String(++landings)
  }
  function reset(){left=right=airborne=false}
  function update(dt:number){
    spray.update(dt,u.daylight.value)
    waves.update(u.clockSec.value)
    tracks.update(u.clockSec.value,u.snowCover.value)
    const age=u.clockSec.value-contactTime
    if(age<2)data.impactAge=age.toFixed(3)
    else if(data.impact){delete data.impact;delete data.impactAge}
  }
  function dispose(){spray.dispose();tracks.dispose();waves.map.dispose();u.gradeMap.value.dispose()}
  return {iceAt,step,update,reset,dispose}
}
