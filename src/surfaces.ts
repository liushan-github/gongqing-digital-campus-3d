import * as T from 'three'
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
    c.font='bold 186px "Kaiti SC","STKaiti","PingFang SC",sans-serif'
    c.fillStyle=color;c.textAlign='center';c.textBaseline='middle'
    Array.from(label).forEach((l,i)=>c.fillText(l,(i+.5)*1024/label.length,110))
  })
}
export function surface(kind:'paving'|'road'|'lawn',tiles:number){
  const r=random(88)
  const tex=paint(512,512,c=>{
    c.fillStyle=kind==='paving'?'#bdbab2':kind==='road'?'#494d55':'#476138'
    c.fillRect(0,0,512,512)
    if(kind==='paving'){
      for(let i=0;i<512;i+=48){
        c.fillStyle='#696967'
        c.fillRect(i,0,1,512);c.fillRect(0,i,512,1)
      }
    }
    for(let i=0;i<40000;i++){
      c.fillStyle=r()>.5?'rgba(255,255,238,.092)':'rgba(0,14,8,.13)'
      const w=kind==='lawn'?1+4*r():1
      c.fillRect(r()*512,r()*512,w,w)
    }
  })
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.repeat.set(tiles,tiles)
  return tex
}
export function windows(seed:number,brick:boolean){
  const r=random(seed)
  return paint(2048,512,c=>{
    for(let floor=0;floor<5;floor++){
      const y=floor*102.4
      c.fillStyle=brick?'#aa664e':'#e4e3d9';c.fillRect(0,y,2048,104)
      const shade=c.createLinearGradient(0,y,0,y+25)
      shade.addColorStop(0,'#20394e63');shade.addColorStop(1,'#16242e00')
      c.fillStyle=shade;c.fillRect(0,y,2048,26)
      for(let col=0;col<20;col++){
        const x=col*102.4,lit=r()<.32
        c.fillStyle='#263848';c.fillRect(x+6,y+21,90,58)
        const g=c.createLinearGradient(x,y+23,x+18,y+76)
        g.addColorStop(0,lit?'#fff3ae':'#628199');g.addColorStop(1,lit?'#f7b764':'#172c40')
        c.fillStyle=g;c.fillRect(x+9,y+24,84,51)
        if(lit){c.fillStyle='#fffddc';c.fillRect(x+26,y+27,46,3)}
        if(r()<.45){c.fillStyle=lit?'#d5874a8f':'#2a415699';c.fillRect(x+8,y+23,83,12+r()*34)}
        c.fillStyle='#d2d4cf'
        for(let i=1;i<=4;i++)c.fillRect(x+8+i*17,y+22,2.4,55)
        c.fillRect(x+7,y+36,87,2.6)
        c.fillStyle='#595d64';c.fillRect(x+4,y+78,94,3)
        c.fillStyle='#f2f1e6';c.fillRect(x+4,y+77,94,1.5)
      }
    }
  })
}
export function sportCourt(football:boolean){
  return paint(1024,football?1536:640,c=>{
    const h=c.canvas.height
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
