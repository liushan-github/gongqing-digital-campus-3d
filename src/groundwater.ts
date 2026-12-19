import * as T from 'three'

// Shared microtopography. Ground shaders and both soles address the same
// texel lattice in metres, including on the negative side of the map.
const grid=new Uint8Array(256*256)
let seed=43
for(let i=0;i<grid.length;i++){
  seed=(Math.imul(1664525,seed)+1013904223)>>>0
  grid[i]=seed>>>24
}
const smooth=(v:number)=>v<=0?0:v>=1?1:v*v*(3-2*v)
function relief(x:number,z:number,scale:number){
  const u=x*scale,v=z*scale,i=Math.floor(u),j=Math.floor(v)
  const a=smooth(u-i),b=smooth(v-j)
  const cell=(i:number,j:number)=>grid[(i&255)+256*(j&255)]
  return ((cell(i,j)*(1-a)+cell(i+1,j)*a)*(1-b)+(cell(i,j+1)*(1-a)+cell(i+1,j+1)*a)*b)/255-.5
}
function grade(x:number,z:number,road:boolean){
  const uneven=relief(x,z,.53)+.46*relief(x,z,2.7)
  const crown=road&&Math.abs(x)<8&&z>36?.096-.27*(Math.abs(x)/8)**3:0
  return .56*smooth((uneven+.24)/.50)+.20+.34*relief(x,z,.25)+crown
}

export function retention(x:number,z:number,road:boolean,amount:number){
  const edge=.12+.51*amount
  return (1-smooth((grade(x,z,road)-edge+.025)/.05))*smooth(amount/.26)
}
export function terrainTexture(){
  const tex=new T.DataTexture(grid,256,256,T.RedFormat)
  tex.minFilter=tex.magFilter=T.LinearFilter
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.needsUpdate=true
  return tex
}
export const waterField=/* glsl */`
#if defined(ROAD) || defined(PAVING)
  uniform sampler2D gradeMap;
  uniform sampler2D waveMap;
  uniform vec2 waveCentre;
  uniform float lastImpact;
  float relief(vec2 p){
    vec2 f=fract(p);
    return texture2D(gradeMap,(floor(p)+f*f*(3.-2.*f)+.5)/256.).r-.5;
  }
  float pavingLevel(vec2 p){
    return smoothstep(-.24,.26,relief(p*.53)+.46*relief(p*2.7));
  }
  vec4 surfaceWaves(vec2 p,float grain){
    vec2 uv=(p-waveCentre)*.125+.5;
    if(max(abs(uv.x-.5),abs(uv.y-.5))>.498)return vec4(0.);
    vec4 wave=texture2D(waveMap,uv+grain*.0015);
    return vec4((wave.xyz-vec3(128./255.))*2.,wave.w*1.5);
  }
#endif
`

// Draw a local signed slope and highlight texture once per frame. Shading
// eight analytic sources per pixel inside the PBR shader was very costly on
// Metal. With this representation all wet surfaces share a single sample.
export function rippleField(){
  const width=384,scale=width/8
  const pixels=new Uint8Array(width*width*4)
  const map=new T.DataTexture(pixels,width,width)
  map.minFilter=map.magFilter=T.LinearFilter
  const centre=new T.Vector2()
  const sources:{x:number,z:number,t:number,strength:number}[]=[]
  const slope=new Float32Array(192),shine=new Float32Array(192)
  for(let i=0;i<slope.length;i++){
    const q=i/48-.65
    slope[i]=Math.sin(q*Math.PI*2)*smooth((q+.52)/.52)*(1-smooth(q/2.68))
    shine[i]=Math.exp(-22*q*q)+.53*Math.exp(-16*(q-1)**2)+.21*Math.exp(-13*(q-2)**2)
  }
  function add(x:number,z:number,t:number,strength:number){
    centre.set(x,z)
    sources.push({x,z,t,strength})
    if(sources.length>8)sources.shift()
  }
  let last=-1
  function update(now:number){
    if(!sources.length||now===last)return
    last=now
    while(sources.length&&now-sources[0].t>1.65)sources.shift()
    if(!sources.length)return
    for(let i=0;i<pixels.length;i+=4){
      pixels[i]=pixels[i+1]=pixels[i+2]=128
      pixels[i+3]=0
    }
    for(const s of sources){
      const t=now-s.t,a=s.strength
      const r=(.063+(1.44+.48*a)*t/(1+.51*t))*scale
      const amp=(1-smooth((t-.01)/(1.11+.24*a)))*Math.min(1.6,.36+.7*a)
      if(amp<.005)continue
      const x=(s.x-centre.x)*scale+width/2-.5,z=(s.z-centre.y)*scale+width/2-.5
      const w=(.15+.031*a+.068*t)*scale,d=r+w
      const x0=Math.max(0,Math.floor(x-d)),x1=Math.min(width,Math.ceil(x+d))
      const z0=Math.max(0,Math.floor(z-d)),z1=Math.min(width,Math.ceil(z+d))
      for(let j=z0;j<z1;j++)for(let i=x0;i<x1;i++){
        const dx=i-x,dz=j-z,len=Math.sqrt(dx*dx+dz*dz)
        const q=Math.floor(((r-len)/w+.65)*48)
        if(q<0||q>=192)continue
        const gain=amp/(1+len/scale),v=124*slope[q]*gain
        const k=(j*width+i)*4
        pixels[k]=T.MathUtils.clamp(Math.round(pixels[k]+v*dx/(len+1.9)),0,255)
        pixels[k+1]=T.MathUtils.clamp(Math.round(pixels[k+1]+v*dz/(len+1.9)),0,255)
        pixels[k+2]=T.MathUtils.clamp(Math.round(pixels[k+2]+v),0,255)
        pixels[k+3]=Math.min(255,pixels[k+3]+gain*shine[q]*170)
      }
    }
    map.needsUpdate=true
  }
  return {map,centre,add,update}
}
