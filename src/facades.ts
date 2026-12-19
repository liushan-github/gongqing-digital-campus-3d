import {paint,random} from './surfaces'

// One panel represents one bay. The back wall, ceiling, furnishings, blinds
// and reflected sky occupy different depth planes behind the outside frame.
function glazing(index:number){
  const lit=index>=3,door=index===6
  const r=random(7003+index)
  return paint(512,288,c=>{
    const rect=(color:string|CanvasGradient,x:number,y:number,w:number,h:number)=>{
      c.fillStyle=color
      c.fillRect(x,y,w,h)
    }
    const quad=(color:string,...points:number[])=>{
      c.beginPath()
      for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
      c.closePath()
      c.fillStyle=color
      c.fill()
    }
    const fade=(top:string,bottom:string,y0=0,y1=288)=>{
      const g=c.createLinearGradient(0,y0,0,y1)
      g.addColorStop(0,top)
      g.addColorStop(1,bottom)
      return g
    }
    rect(fade(lit?'#eeac65':'#41556b',lit?'#8e573a':'#112636'),0,0,512,288)
    rect(fade(lit?'#ffdc93':'#586579',lit?'#d48c53':'#25334a',75,212),80,72,352,156)
    quad(lit?'#bc7541':'#1b2b3c',0,0,84,72,84,224,0,288)
    quad(lit?'#845037':'#192639',512,0,428,72,428,224,512,288)
    quad(lit?'#b18a69':'#41475a',0,0,512,0,428,72,84,72)
    quad(lit?'#a3704f':'#202f3c',0,288,84,224,428,224,512,288)
    for(let i=0;i<5;i++){
      const x=48+i*104
      quad('#0e233834',x,0,x+2,0,x*.65+92,72,x*.65+91,72)
    }
    for(const i of [0,1]){
      for(const y of [22,51]){
        const x=58+i*229+y*.6
        if(lit){
          c.shadowColor='#ffcf72';c.shadowBlur=17
        }
        rect(lit?'#fffada':'#647383',x,y,144-y*.85,5)
        c.shadowBlur=0
      }
    }
    if(door){
      rect('#7b5238',121,88,271,137)
      rect('#302f32',132,97,249,128)
      for(let i=0;i<6;i++)rect(fade('#f8c672','#91623c',102,218),136+i*41,102,37,120)
      for(let i=0;i<9;i++){
        const x=i*80-64
        quad('#ffcf822d',x,288,x+3,288,x*.45+151,225,x*.45+149,225)
      }
      rect(fade('#ffd68965','#ffffff18',226,260),45,226,422,56)
    }else{
      rect(lit?'#9b734f':'#373b41',118,107,176,75)
      rect(lit?'#75664c':'#192636',122,111,168,67)
      rect(lit?'#cda776':'#48565b',337,115,58,48)
      for(let i=0;i<4;i++)rect(lit?'#efd9a9':'#777771',342+i*13,120,10,30)
      for(let row=0;row<3;row++){
        for(let i=0;i<5;i++){
          const x=44+i*102+r()*21,y=183+row*27
          rect(lit?'#724632':'#171e2a',x+14,y-12,42,25)
          rect(lit?'#744b30':'#161c28',x,y,80,11)
          rect(lit?'#c69662':'#333e4a',x-1,y,82,4)
          for(const delta of [4,74])rect('#12161b9a',x+delta,y+10,3,31)
        }
      }
    }
    // Thin textile folds and venetian slats interrupt the reflected sky.
    if(index===2||index===4){
      for(const side of [-1,1]){
        const limit=side<0?(lit?122:173):64
        for(let x=0;x<limit;x+=13){
          const a=side<0?x:512-x-13
          const g=c.createLinearGradient(a,0,a+13,0)
          g.addColorStop(0,lit?'#906643':'#34495b')
          g.addColorStop(.54,lit?'#fed092':'#698790')
          g.addColorStop(1,lit?'#a36b45':'#3f5562')
          rect(g,a,2,14,275-r()*5)
        }
      }
    }
    if(index===1||index===5){
      const limit=lit?105:157
      for(let y=0;y<limit;y+=8){
        rect(lit?'#f4c58cc7':'#526878d6',0,y,512,6)
        rect(lit?'#ffe1a6':'#7d96a4',0,y,512,1)
      }
      for(const x of [58,454])rect('#0e273744',x,0,2,limit)
    }
    rect(fade(lit?'#e4f6ff1a':'#97c1da64','#142f4438'),0,0,512,288)
    quad('#cbeaff0d',51,0,158,0,54,288,0,288,0,137)
    quad('#b9e2ff0a',405,0,447,0,337,288,295,288)
    rect(fade('#051420a1','#11202d00',0,38),0,0,512,38)
    for(let i=0;i<1600;i++)rect('#d1f1ff0a',r()*512,r()*288,1,1)
    const count=door?4:6
    for(let i=0;i<=count;i++){
      const x=i*512/count
      rect('#0f2330b0',x-6,0,11,288)
      rect(door?'#6b5946':'#91a1a6',x-3,2,5,284)
      rect(door?'#ddb884':'#d5dedb',x-3,2,1.6,284)
    }
    for(const y of [1,door?68:73,286]){
      rect('#172836c2',0,y-5,512,11)
      rect(door?'#a37d54':'#82949a',0,y-3,512,5)
      rect('#d6d8d1',0,y-3,512,1.5)
    }
  })
}

export function facadeMaps(){
  const wall=(brick:boolean,band=false)=>paint(band?2048:1024,band?40:512,c=>{
    const {width,height}=c.canvas
    const r=random(brick?601:602)
    c.fillStyle=brick?'#b8ac9b':'#d1d3d4'
    c.fillRect(0,0,width,height)
    const w=brick?10:32,h=brick?4:20
    for(let y=0;y<height;y+=h)for(let x=brick&&y%(2*h)?-w/2:0;x<width;x+=w){
      const l=brick?212+r()*43:242+r()*13
      c.fillStyle='rgb('+l+','+l+','+l+')'
      c.fillRect(x+.42,y+.54,w-.48,h-.6)
    }
    for(let i=0;i<width*height/60;i++){
      c.fillStyle=r()<.45?'#42515f0a':'#ffebdc11'
      c.fillRect(r()*width,r()*height,1,2+r()*5)
    }
  })
  const roofDeck=paint(1024,256,c=>{
    const r=random(801)
    c.fillStyle='#363e47';c.fillRect(0,0,1024,256)
    for(let x=0;x<1024;x+=32)for(let y=0;y<256;y+=32){
      const a=71+r()*13
      c.fillStyle='rgb('+a+','+(a+8)+','+(a+14)+')'
      c.fillRect(x,y,31,31)
    }
    for(let i=0;i<16000;i++){
      c.fillStyle=r()<.5?'#29303422':'#adb0b51f'
      c.fillRect(r()*1024,r()*256,1+r()*4,1)
    }
  })
  const grille=paint(128,256,c=>{
    c.fillStyle='#26323b';c.fillRect(0,0,128,256)
    for(let y=5;y<250;y+=7){
      c.fillStyle='#627078';c.fillRect(6,y,116,4)
      c.fillStyle='#bec6c5';c.fillRect(6,y,116,1.35)
    }
    c.strokeStyle='#9da5a4';c.lineWidth=4;c.strokeRect(2,2,124,252)
  })
  return {
    glass0:glazing(0),glass1:glazing(1),glass2:glazing(2),glass3:glazing(3),
    glass4:glazing(4),glass5:glazing(5),glassDoor:glazing(6),
    masonry:wall(false),masonryBrick:wall(true),masonryBand:wall(false,true),
    masonryBrickBand:wall(true,true),roofDeck,grille
  }
}
