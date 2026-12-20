import {teach} from './studentAnimation'
import * as T from 'three'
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
  const pos=paper.attributes.position
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=pos.getZ(i),a=Math.abs(x)/.17
    const bow=.011*Math.sin(Math.PI*Math.pow(a,.54))*(1-a*.57)
    const corner=.0029*Math.pow(a,6)*T.MathUtils.smoothstep(-z,.063,.117)
    pos.setY(i,.0118+bow+corner)
  }
  paper.computeVertexNormals()
  leaf.anisotropy=4
  const page=new T.Mesh(paper,new T.MeshStandardMaterial({map:leaf,roughness:.89,emissive:0xfff3df,emissiveMap:leaf,emissiveIntensity:.23}))
  const cover=new T.Mesh(new T.BoxGeometry(.354,.005,.246),new T.MeshStandardMaterial({color:0x285455}))
  cover.position.y=-.008
  const stack=new T.Mesh(new T.BoxGeometry(.340,.017,.234),new T.MeshStandardMaterial({color:0xd9cbb4,roughness:.91}))
  stack.position.y=.00295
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
