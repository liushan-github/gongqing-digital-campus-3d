import * as T from 'three'
import {paint,random} from './surfaces'

// A small travelling texture avoids evaluating every boot imprint in every
// pixel shader. Repaint only on new footsteps or when tracks fade.
export function snowTracks(){
  const centre=new T.Vector2()
  const map=paint(768,768,()=>{})
  map.colorSpace=T.NoColorSpace
  map.anisotropy=2
  const ctx=(map.image as HTMLCanvasElement).getContext('2d')!
  const steps:T.Vector4[]=[]
  let last=-1
  function stamp(x:number,z:number,angle:number,now:number){
    steps.push(new T.Vector4(x,z,angle,now))
    if(steps.length>24)steps.shift()
    centre.set(x,z)
    last=-1
  }
  function update(t:number,coverage:number){
    if(!steps.length||last===Math.floor(t*3))return
    last=Math.floor(t*3)
    while(steps.length&&(coverage<.01||t-steps[0].w>21))steps.shift()
    ctx.clearRect(0,0,768,768)
    ctx.fillStyle='white'
    for(const {x,y:z,z:angle,w:created} of steps){
      ctx.save()
      ctx.translate(384+(x-centre.x)*48,384+(z-centre.y)*48)
      ctx.rotate(-angle)
      ctx.globalAlpha=1-T.MathUtils.smoothstep(t-created,9,21)
      ctx.beginPath()
      ctx.ellipse(0,2.32,2.91,4.07,0,0,Math.PI*2)
      ctx.ellipse(0,-4.2,2.52,2.36,0,0,Math.PI*2)
      ctx.fill()
      ctx.restore()
    }
    map.needsUpdate=true
  }
  return {map,centre,stamp,update}
}

// A tile of irregular lake ice fractures. The shader bends and scales these
// in world units using the noise field that controls the freezing front.
export function fractureMap(){
  const r=random(714)
  const texture=paint(768,768,c=>{
    c.fillStyle='#000';c.fillRect(0,0,768,768)
    function split(x:number,y:number,angle:number,n:number,width:number){
      c.beginPath();c.moveTo(x,y);c.lineWidth=width;c.strokeStyle='rgba(255,255,255,.74)'
      const branches:number[][]=[]
      for(let i=0;i<n;i++){
        angle+=r()*.52-.26
        const d=3+11*r()
        x+=Math.sin(angle)*d;y+=Math.cos(angle)*d
        c.lineTo(x,y)
        if(width>.63&&r()<.15)branches.push([x,y,angle+(r()<.5?1:-1)*(.36+r())])
      }
      c.stroke()
      for(const [x,y,a] of branches)split(x,y,a,Math.floor(4+r()*n*.53),width*.61)
    }
    for(let i=0;i<36;i++)split(768*r(),768*r(),r()*Math.PI*2,11+r()*47,.41+r()*1.37)
  })
  texture.colorSpace=T.NoColorSpace
  texture.wrapS=texture.wrapT=T.MirroredRepeatWrapping
  return texture
}
