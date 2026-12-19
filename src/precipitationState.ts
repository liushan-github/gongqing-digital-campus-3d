import type {Climate} from './weather'

// Accelerated surface-water model for the campus demonstration. All three
// stores use the same water-equivalent unit. Display coverage is normalized
// separately, so melting and freezing transfer water without creating it.
const snowCapacity=.84, iceCapacity=.62
const clamp01=(n:number)=>Math.max(0,Math.min(1,n))
const smooth=(n:number)=>{const t=clamp01(n);return t*t*(3-2*t)}

// Illustrative overnight and midday air temperatures (°C).
const temperatures:Record<Climate['weather'],[number,number]>={
  clear:[10,25],cloud:[9,18],mist:[6,12],rain:[4,12],snow:[-9,-3]
}

export function createPrecipitationState(){
  let liquid=0,snow=0,frozen=0,temperature=14
  function snapshot(){
    return {
      wetness:1-(1-liquid)**7,
      snowCover:clamp01(snow/snowCapacity),
      ice:clamp01(frozen/iceCapacity),
      puddles:smooth((liquid-.14)/.82),
      temperature
    }
  }
  function advance(dt:number,{minutes,weather}:Climate){
    if(!(dt>0)||!Number.isFinite(dt))return snapshot()
    const sun=.5-.5*Math.cos(minutes*Math.PI/720)
    const [night,noon]=temperatures[weather]
    const target=night+(noon-night)*sun
    const raining=weather==='rain',snowing=weather==='snow'
    // Substep long frames. Even a fully saturated surface equilibrates
    // within five simulated minutes under the slowest drying conditions.
    const elapsed=Math.min(dt,300)
    const steps=Math.ceil(elapsed*60),h=elapsed/steps
    const response=-Math.expm1(-h/(snowing ? .57 : 1.35))
    const evaporation=raining||snowing ? 0 :
      weather==='clear' ? .059+.007*sun : weather==='mist' ? .018 : .039
    for(let i=0;i<steps;i++){
      temperature+=(target-temperature)*response
      const cold=clamp01(-temperature/4)
      const warmth=clamp01(temperature/11)
      if(raining)liquid+=.112*h
      if(snowing){
        // Fresh snowfall contains both loose flakes and a small wet fraction.
        snow+=.095*h
        liquid+=.019*(1-frozen/iceCapacity)*h
      }
      if(cold>0){
        // Standing water freezes before compaction adds ice from packed snow.
        const freeze=Math.min(liquid,iceCapacity-frozen,cold*h*(.093+.13*liquid))
        liquid-=freeze
        frozen+=freeze
        const compact=Math.min(snow,iceCapacity-frozen,cold*h*.043*snow/snowCapacity)
        frozen+=compact
        snow-=compact
      }else{
        const meltRate=warmth*(snowing ? .18 : 1)
        const thaw=Math.min(frozen,meltRate*h*(.048+.021*sun))
        const melt=Math.min(snow,meltRate*h*(.068+.028*sun))
        frozen-=thaw
        snow-=melt
        // A fraction of meltwater drains directly into gutters.
        liquid+=(thaw+melt)*.77
      }
      // Unretained snow is cleared from the surface. Excess liquid drains,
      // while thin films persist after visible pools have disappeared.
      snow=Math.min(snow,snowCapacity)
      const drainage=snowing ? .28*liquid : 0
      liquid=clamp01(liquid-h*(warmth*evaporation+drainage))
    }
    return snapshot()
  }
  return {advance}
}
