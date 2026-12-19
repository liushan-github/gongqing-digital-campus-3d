import * as T from 'three'
import {textureURL} from './resources'
export function random(seed:number) {
  let n=seed>>>0
  return ()=>{ n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296 }
}
export function paint(w:number,h:number,draw:(ctx:CanvasRenderingContext2D)=>void){
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  const ctx=canvas.getContext('2d')!
  draw(ctx)
  const t=new T.CanvasTexture(canvas)
  t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
  return t
}
export function textMap(label:string,color='#a32618'){
  return paint(1024,224,c=>{
    c.font='bold '+Math.min(186,Math.floor(930/label.length))+'px "Kaiti SC","STKaiti","PingFang SC",sans-serif'
    c.fillStyle=color;c.textAlign='center';c.textBaseline='middle'
    Array.from(label).forEach((l,i)=>c.fillText(l,(i+.5)*1024/label.length,110))
  })
}
type Ground='paving'|'road'|'lawn'
type SurfaceImage=`${Ground|'wall'|'brick'}-normal`|`${Ground|'wall'|'brick'}-diffuse`|`${'wall'|'brick'|'road'}-roughness`

function surfaceImage(loader:T.TextureLoader,id:SurfaceImage){
  const tex=loader.load(textureURL(id))
  tex.name=id
  tex.colorSpace=id.endsWith('-diffuse')?T.SRGBColorSpace:T.NoColorSpace
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.anisotropy=8
  return tex
}

// Each scene owns one set. UV scale is applied in metres by the material shader.
export function surfaceMaps(){
  const loader=new T.TextureLoader()
  const ground=(kind:Ground)=>({
    map:surfaceImage(loader,`${kind}-diffuse`),
    normalMap:surfaceImage(loader,`${kind}-normal`)
  })
  const facade=(part:'wall'|'brick')=>({
    map:surfaceImage(loader,`${part}-diffuse`),
    normalMap:surfaceImage(loader,`${part}-normal`),
    roughnessMap:surfaceImage(loader,`${part}-roughness`)
  })
  return {road:{...ground('road'),roughnessMap:surfaceImage(loader,'road-roughness')},
    paving:ground('paving'),lawn:ground('lawn'),wall:facade('wall'),brick:facade('brick')}
}

export function surface(kind:Ground,tiles:number){
  const tex=surfaceImage(new T.TextureLoader(),`${kind}-diffuse`)
  tex.repeat.set(tiles,tiles)
  return tex
}
export function sportCourt(football:boolean){
  return paint(2048,football?3072:1280,c=>{
    c.scale(2,2)
    const h=c.canvas.height/2
    c.fillStyle=football?'#853f3b':'#9a4c4d';c.fillRect(0,0,1024,h)
    c.strokeStyle='#efe6d3'; c.lineWidth=football?2:5
    function circle(x:number,y:number,r:number,a=0,b=Math.PI*2){
      c.beginPath();c.arc(x,y,r,a,b);c.stroke()
    }
    if(football){
      c.fillStyle='#4a6836';c.fillRect(0,0,1024,h)
      for(let i=0;i<9;i++){
        c.fillStyle=i===8?'#385d30':'#ac4d42'
        c.beginPath();c.roundRect(15+12*i,15+12*i,994-24*i,h-30-24*i,500);c.fill();c.stroke()
      }
      for(let i=0;i<16;i++){
        c.fillStyle=i%2?'#44723b':'#508047';c.fillRect(197,274+i*61.75,630,62)
      }
      c.lineWidth=4;c.strokeRect(197,274,630,988);circle(512,h/2,83)
      c.fillStyle='#fff';c.fillRect(197,h/2-2,630,4)
      for(const sign of [1,-1]){
        const y=sign===1?274:h-274
        c.strokeRect(331,y,362,143*sign);c.strokeRect(423,y,178,54*sign)
        circle(512,y+sign*93,81,sign===1?.69:Math.PI+.69,sign===1?Math.PI-.69:Math.PI*2-.69)
      }
    }else{
      c.fillStyle='#278065';c.fillRect(56,55,912,530);c.strokeRect(56,55,912,530)
      c.fillStyle='#efe6d3';c.fillRect(510,55,4,530);circle(512,320,59)
      for(const sign of [1,-1]){
        const x=sign===1?56:968
        c.fillStyle='#ab5650';c.fillRect(x,241,sign*180,158);c.strokeRect(x,241,sign*180,158)
        circle(x+sign*180,320,59);circle(x+sign*20,320,217,sign===1?-Math.PI/2:Math.PI/2,sign===1?Math.PI/2:3*Math.PI/2)
      }
    }
  })
}
export function glow(){
  return paint(128,128,c=>{
    const g=c.createRadialGradient(64,64,0,64,64,64)
    g.addColorStop(0,'white');g.addColorStop(.1,'#fff4cdcc');g.addColorStop(.32,'#ffd78a55');g.addColorStop(1,'#ffb55200')
    c.fillStyle=g;c.fillRect(0,0,128,128)
  })
}
