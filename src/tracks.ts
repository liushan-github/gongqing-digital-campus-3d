import * as T from 'three'
import {paint,random} from './surfaces'

// A real displaced snow collar around a compressed sole. The colour and
// compaction layer below stays registered in metres as the footprint ages.
export function snowTracks(world:T.Scene){
  const centre=new T.Vector2()
  const map=paint(768,768,()=>{})
  map.colorSpace=T.NoColorSpace
  map.anisotropy=2
  const ctx=(map.image as HTMLCanvasElement).getContext('2d')!
  const geo=new T.PlaneGeometry(.27,.45,24,36).rotateX(-Math.PI/2)
  const pos=geo.getAttribute('position'),colors:number[]=[]
  const rng=random(789)
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=pos.getZ(i)
    const width=.066+.006*Math.sin(z*19)-.011*Math.exp(-((z+.041)**2)/.00044)
    const radius=Math.hypot(x/width,Math.max(0,Math.abs(z)-.082)/.066)
    const grain=rng()
    const lip=Math.exp(-((radius-1.12)**2)/.094)
    const outside=T.MathUtils.smoothstep(radius,1.1,1.68)
    const sole=1-T.MathUtils.smoothstep(radius,.74,1.)
    const tread=Math.sin(z*287+Math.abs(x)*42)
    pos.setY(i,.006+lip*(.024+.011*grain)-outside*.025+sole*(.0018*tread-.002))
    const value=.35+.16*grain+.43*lip+sole*(.09*tread-.1)
    colors.push(.79*value,.92*value,value)
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.computeVertexNormals()
  const m=new T.MeshLambertMaterial({vertexColors:true})
  const rim=new T.InstancedMesh(geo,m,36)
  rim.name='weather:snow-imprints';rim.frustumCulled=false
  rim.receiveShadow=true;rim.visible=false
  world.add(rim)
  const steps:{x:number,y:number,z:number,angle:number,time:number,pressure:number}[]=[]
  const tx=new T.Object3D()
  let last=-1
  function stamp(x:number,y:number,z:number,angle:number,time:number,pressure:number){
    steps.push({x,y,z,angle,time,pressure})
    if(steps.length>36)steps.shift()
    centre.set(x,z)
    last=-1
  }
  function update(t:number,coverage:number){
    if(!steps.length||last===Math.floor(t*5))return
    last=Math.floor(t*5)
    while(steps.length&&(coverage<.01||t-steps[0].time>23))steps.shift()
    ctx.clearRect(0,0,768,768)
    ctx.fillStyle='white'
    let count=0
    for(const {x,y,z,angle,time,pressure} of steps){
      const fade=1-T.MathUtils.smoothstep(t-time,9,23)
      const depth=Math.min(1,coverage*1.4)*fade
      tx.position.set(x,y-.04*(1-depth),z)
      tx.scale.set(1,depth*pressure,1)
      tx.rotation.y=angle
      tx.updateMatrix()
      rim.setMatrixAt(count++,tx.matrix)
      ctx.save()
      ctx.translate(384+(x-centre.x)*48,384+(z-centre.y)*48)
      ctx.rotate(-angle)
      ctx.globalAlpha=fade
      ctx.beginPath()
      ctx.ellipse(0,2.32,3.2,4.47,0,0,Math.PI*2)
      ctx.ellipse(0,-4.2,2.75,2.73,0,0,Math.PI*2)
      ctx.fill()
      ctx.restore()
    }
    rim.count=count
    rim.visible=count>0
    rim.instanceMatrix.needsUpdate=true
    map.needsUpdate=true
  }
  function dispose(){world.remove(rim);geo.dispose();m.dispose();rim.dispose();map.dispose()}
  return {map,centre,stamp,update,dispose}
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
