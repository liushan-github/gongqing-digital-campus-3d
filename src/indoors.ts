import {teach} from './studentAnimation'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
import {createClassroom} from './classroom'
import {createLibrary} from './library'
import {paint} from './surfaces'
import {books,benches,type Study,type Room} from './lessons'

type Desk={x:number,z:number}
type Space=ReturnType<typeof createClassroom>|ReturnType<typeof createLibrary>
function nearest(points:Desk[],p:Desk,limit:number){
  let id=-1
  for(const [i,q] of points.entries()){
    const d=Math.hypot(p.x-q.x,p.z-q.z)
    if(d<limit){id=i;limit=d}
  }
  return id
}

function openBook(){
  const book=new T.Group()
  const leaf=paint(768,512,()=>{})
  const ctx=(leaf.image as HTMLCanvasElement).getContext('2d')!
  // Bound pages curve outward from the stitched gutter. Keep the surface
  // fixed at the fore-edge where the reading pose grips the two covers.
  const paper=new T.PlaneGeometry(.34,.234,64,8).rotateX(-Math.PI/2)
  const contour=(x:number,z:number)=>{
    const a=Math.abs(x)/.17
    const bow=.011*Math.sin(Math.PI*Math.pow(a,.54))*(1-a*.57)
    return bow+.0029*Math.pow(a,6)*T.MathUtils.smoothstep(-z,.063,.117)
  }
  const pos=paper.attributes.position
  for(let i=0;i<pos.count;i++)pos.setY(i,.0118+contour(pos.getX(i),pos.getZ(i)))
  paper.computeVertexNormals()
  leaf.anisotropy=4
  const page=new T.Mesh(paper,new T.MeshStandardMaterial({map:leaf,roughness:.89,emissive:0xfff3df,emissiveMap:leaf,emissiveIntensity:.23}))
  const cover=new T.Mesh(new RoundedBoxGeometry(.354,.005,.246,1,.0021),new T.MeshStandardMaterial({color:0x285455}))
  cover.position.y=-.008
  // Each folded signature follows the same spine contour as the printed
  // leaf. The cut edges of the book close the gap beneath the curled paper.
  const block=new T.BoxGeometry(.34,.017,.234,64,14,8)
  const edge=block.attributes.position,tone=[]
  for(let i=0;i<edge.count;i++){
    const x=edge.getX(i),z=edge.getZ(i),level=edge.getY(i)/.017+.5
    edge.setY(i,edge.getY(i)+level*contour(x,z))
    const light=Math.round(level*14)%2?.74:1
    tone.push(light,light,light)
  }
  block.setAttribute('color',new T.Float32BufferAttribute(tone,3))
  block.computeVertexNormals()
  const stack=new T.Mesh(block,new T.MeshStandardMaterial({color:0xe2d5bb,roughness:.91,vertexColors:true}))
  stack.position.y=.0031
  book.add(cover,stack,page)
  book.rotation.order='YXZ'
  let cache=''
  function update(s:Study,p:T.Vector3){
    if(s.book<0)return
    const angle=s.room?Math.PI:benches[s.seat].angle
    book.position.set(p.x+.419*Math.sin(angle),p.y+.925,p.z+.419*Math.cos(angle))
    book.rotation.set(-.62,angle,0,'YXZ')
    const k=s.book+'.'+s.page
    if(cache===k)return
    cache=k
    const b=books[s.book],content=b.pages[s.page]
    // Canvas top points toward the spine's far end when facing -Z.
    ctx.save();ctx.translate(768,512);ctx.rotate(Math.PI)
    ctx.fillStyle='#fff5df';ctx.fillRect(0,0,768,512)
    const seam=ctx.createLinearGradient(337,0,431,0)
    for(const [at,color] of [[0,'#fff5df'],[.39,'#ebd9bd'],[.5,'#a0876b'],[.59,'#ede1cd'],[1,'#fff5df']] as const)seam.addColorStop(at,color)
    ctx.fillStyle=seam;ctx.fillRect(337,0,94,512)
    // Uneven paper sizing, slightly rubbed corners and a warm page edge.
    const edges=ctx.createLinearGradient(0,0,768,0)
    for(const [at,c] of [[0,'#8051225e'],[.025,'#ac8c6131'],[.17,'#ac8c6100'],[.83,'#ac8c6100'],[.975,'#ac8c6131'],[1,'#8051225e']] as const)
      edges.addColorStop(at,c)
    ctx.fillStyle=edges;ctx.fillRect(0,0,768,512)
    let seed=1785+s.book*19+s.page
    const next=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
    ctx.fillStyle='#72563216'
    for(let i=0;i<12400;i++)ctx.fillRect(768*next(),512*next(),.7+1.8*next(),.8)
    cover.material.color.set(b.color)
    const breaks=Array.from(content.matchAll(/[，。？！]/g),v=>v.index!+1).filter(j=>j<content.length)
    const half=breaks.sort((a,b)=>Math.abs(a-content.length/2)-Math.abs(b-content.length/2))[0]??Math.ceil(content.length/2)
    for(let i=0;i<2;i++){
      const x=38+i*384
      ctx.fillStyle=b.color;ctx.font='bold 28px serif';ctx.fillText(i?b.category:b.title,x,72)
      ctx.fillRect(x,91,301,1.3)
      ctx.fillStyle='#292b2a';ctx.font='24px serif'
      const part=i?content.slice(half):content.slice(0,half)
      let row=0
      for(let n=0;n<part.length;){
        let end=n+12
        if(/[，。？！]/.test(part.charAt(end)))end++
        ctx.fillText(part.slice(n,end),x,141+row++*41)
        n=end
      }
      // Small letterpress illustration below the text. The chapter selects
      // the subject and the page selects the profile and ink density.
      ctx.save();ctx.translate(x,328)
      ctx.strokeStyle=b.color;ctx.fillStyle=b.color
      ctx.lineWidth=1.35;ctx.globalAlpha=.65
      if(i===0&&row<5){
        if(s.book===1){
          for(let n=0;n<3;n++){
            const u=76+74*n
            const sphere=ctx.createRadialGradient(u-11+n*3,28,1,u,44,28)
            sphere.addColorStop(0,'#fcf6e2');sphere.addColorStop(.38+n*.08,'#a3b8c0')
            sphere.addColorStop(.9,b.color);sphere.addColorStop(1,'#597385')
            ctx.fillStyle=sphere;ctx.beginPath();ctx.arc(u,44,27,0,Math.PI*2);ctx.fill()
          }
        }else{
          for(let n=0;n<4;n++){
            ctx.beginPath()
            for(let j=0;j<=240;j++){
              const u=j/240
              const h=42+n*9-25*Math.sin(Math.PI*u)*Math.abs(Math.sin(9*u+n+.4*s.page))+(next()-.5)*2
              if(j)ctx.lineTo(j+30,h)
              else ctx.moveTo(30,h)
            }
            ctx.stroke()
          }
        }
      }
      ctx.globalAlpha=.35;ctx.fillStyle=b.color
      ctx.fillRect(0,104,301,1.4)
      ctx.restore()
      ctx.fillText(String(2*s.page+i+1),x+140,468)
    }
    ctx.restore();leaf.needsUpdate=true
  }
  return {book,update,dispose:()=>{leaf.dispose();for(const m of [page,cover,stack]){m.geometry.dispose();m.material.dispose()}}}
}

export function studySpaces(socket:T.Group,shade:T.Mesh,outdoor:T.Scene){
  let room:Room|null=null,area:Space|undefined
  let instructor:T.Object3D|undefined
  const reading=openBook(),tints:T.Material[]=[]
  reading.book.visible=false
  outdoor.add(reading.book)
  function teacher(body:T.Group){
    if(instructor)return
    // Independent bone matrices, shared high-resolution model and textures.
    instructor=clone(body)
    instructor.position.set(-3.31,0,-6.64)
    instructor.traverse(o=>{
      if(o instanceof T.SkinnedMesh){
        o.castShadow=true
        o.material=o.material.clone()
        o.material.color.multiply(new T.Color(0xd2e0e4))
        tints.push(o.material)
      }
    })
    if(room==='hall')area?.scene.add(instructor)
  }
  function change(next:Room|null){
    if(next===room)return false
    instructor?.removeFromParent()
    reading.book.removeFromParent()
    socket.removeFromParent();shade.removeFromParent()
    area?.dispose()
    room=next
    area=next==='hall'?createClassroom(outdoor):next==='library'?createLibrary(outdoor):undefined
    const stage=area?.scene??outdoor
    stage.add(socket,shade)
    stage.add(reading.book)
    if(room==='hall'&&instructor)stage.add(instructor)
    return true
  }
  function seat(id:number){
    if(!area)return benches[id]
    const p=area.seats[id]
    return p?{...p,y:0,angle:Math.PI}:undefined
  }
  // Points are on the edge facing the aisle. Use the same object indices
  // as the ray-pick and seating code so an icon cannot select another seat.
  function anchor(zone:string,out:T.Vector3){
    if(zone==='hall')return out.set(102.46,2.18,129.33)
    if(zone==='library')return out.set(14.56,2.14,-94.29)
    if(zone.startsWith('shelf')){
      if(!area||!('shelves' in area))return
      const p=area.shelves[Number(zone.slice(5))]
      if(p)return out.set(Math.sign(p.x)*1.91,1.58,p.z+.85)
      return
    }
    const p=seat(Number(zone.replace(/^\D+/,'')))
    if(!p)return
    return area?out.set(p.x-Math.sign(p.x)*.21,.89,p.z+.18):
      out.set(p.x+.26*Math.sin(p.angle),p.y+.71,p.z+.46)
  }
  function near(p:Desk){
    if(!area){
      for(const [id,x,z] of [['hall',101,129],['library',13,-94.5]] as const){
        if(Math.abs(p.x-x)<4.8&&p.z>z&&p.z-z<7.7)return id
      }
      const b=nearest(benches,p,2.7)
      return b>=0?'bench'+b:''
    }
    if('shelves' in area){
      const shelf=nearest(area.shelves,p,2.08)
      if(shelf!==-1)return 'shelf'+shelf
    }
    // Choose the left aisle seat for an unobstructed view down the centre.
    if(room==='hall'&&Math.abs(p.x)<.20&&p.z>=6)return 'seat36'
    const chair=nearest(area.seats,p,2.6)
    return chair!==-1?'seat'+chair:''
  }
  function pick(ray:T.Ray){
    const point=new T.Vector3()
    const floor=ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-.48),point)
    const n=floor?nearest(area?.seats??benches,point,area?.seats ? .59 : .95):-1
    let distance=area?13:17,zone=''
    if(n>=0&&point.distanceTo(ray.origin)<distance){
      distance=point.distanceTo(ray.origin)
      zone=(area?'seat':'bench')+n
    }
    if(area&&'shelves'in area){
      // Hit the nearest visible side, even when looking up at a top shelf.
      for(const [i,q] of area.shelves.entries()){
        const x=Math.sign(q.x)*2.27
        const bounds=new T.Box3(new T.Vector3(x-.34,.055,q.z-1.08),new T.Vector3(x+.34,2.22,q.z+1.08))
        if(ray.intersectBox(bounds,point)&&point.distanceTo(ray.origin)<distance){
          distance=point.distanceTo(ray.origin);zone='shelf'+i
        }
      }
    }
    return zone
  }
  function clear(x:number,z:number,y?:number){
    if(!area)return true
    const r=y===undefined?.31:.16
    if(Math.abs(x)>6-r||Math.abs(z)>8-r||y!==undefined&&(y<.24||y>3.58))return false
    if(room==='hall'&&Math.hypot(x+3.31,z+6.64)<.66)return false
    return !area.obstacles.some(o=>(y===undefined||y<o.h+.16)&&Math.abs(o.x-x)<o.w/2+r&&Math.abs(o.z-z)<o.d/2+r)
  }
  function update(t:number,s:Study,p:T.Vector3){
    reading.book.visible=(room==='library'||s.outdoorReading)&&s.seat>=0&&s.book>=0
    if(reading.book.visible)reading.update(s,p)
    if(!area)return
    area.update(t,room==='hall'?s.slide:T.MathUtils.smoothstep(p.z,5.65,6.9)*T.MathUtils.smoothstep(2.1-Math.abs(p.x),0,1))
    if(instructor&&room==='hall'){
      teach(instructor,t)
    }
    return area.scene
  }
  function dispose(){
    change(null)
    reading.book.removeFromParent();reading.dispose()
    instructor?.traverse(o=>{if(o instanceof T.SkinnedMesh)o.skeleton.dispose()})
    tints.forEach(m=>m.dispose())
  }
  return {change,teacher,seat,anchor,near,pick,clear,update,dispose}
}
