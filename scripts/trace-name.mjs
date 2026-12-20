// Derive closed paths for the four individual rooftop letters from the
// college's own calligraphy. Build-time only, no runtime font dependency.
import sharp from 'sharp'
import {writeFileSync} from 'node:fs'
const file='public/images/identity/gongqing-campus-wordmark.png'
const {data,info}=await sharp(file).ensureAlpha().raw().toBuffer({resolveWithObject:true})
if(info.width!==800||info.height!==200)throw Error('校名原图尺寸有变化，请重新核对字框')
const paths=[]
for(const [left,right] of [[209,272],[295,336],[357,420],[435,491]]){
  const inside=(x,y)=>x>=left&&x<right&&y>=27&&y<126&&data[4*(800*y+x)+3]>=122
  const map=new Map()
  function line(a,b){
    if(!map.has(a))map.set(a,[])
    map.get(a).push(b)
  }
  for(let y=27;y<126;y++)for(let x=left;x<right;x++){
    const i=1000*y+x
    if(!inside(x,y))continue
    if(!inside(x,y-1))line(i,i+1)
    if(!inside(x+1,y))line(i+1,i+1001)
    if(!inside(x,y+1))line(i+1001,i+1000)
    if(!inside(x-1,y))line(i+1000,i)
  }
  while(map.size){
    const start=map.keys().next().value,points=[]
    let a=start
    do{
      const ends=map.get(a)
      points.push([a%1000,-Math.floor(a/1000)])
      const b=ends.pop()
      if(!ends.length)map.delete(a)
      a=b
    }while(a!==start)
    if(points.length<7)continue
    const mid=points.map(([x,y],i)=>{
      const next=points[(i+1)%points.length],prev=points[(i+points.length-1)%points.length]
      return [2*x+prev[0]+next[0]-4*350,2*y+prev[1]+next[1]+4*81]
    })
    const simple=mid.filter(([x,y],i)=>{
      const next=mid[(i+1)%mid.length],prev=mid[(i+mid.length-1)%mid.length]
      return (next[0]-x)*(y-prev[1])!==(next[1]-y)*(x-prev[0])
    })
    paths.push(simple.flat())
  }
}
writeFileSync('src/roofPaths.ts','// Derived by scripts/trace-name.mjs from the official school wordmark.\nexport const roofPaths=[\n'+paths.map(p=>'  '+JSON.stringify(p)).join(',\n')+'\n]\n')
