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
  const page=new T.Mesh(new T.PlaneGeometry(.34,.234).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:leaf}))
  const cover=new T.Mesh(new T.BoxGeometry(.354,.022,.246),new T.MeshStandardMaterial({color:0x285455}))
  book.add(cover,page)
  page.position.y=.0115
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
    ctx.fillStyle='#bea788';ctx.fillRect(382,0,4,512)
    for(let i=0;i<2;i++){
      const x=38+i*384
      ctx.fillStyle=b.color;ctx.font='bold 29px serif';ctx.fillText(b.title,x,72)
      ctx.fillStyle='#292b2a';ctx.font='24px serif'
      const half=Math.ceil(content.length/2),part=content.slice(i*half,(i+1)*half)
      for(let n=0;n<part.length;n+=13)ctx.fillText(part.slice(n,n+13),x,131+Math.floor(n/13)*39)
      ctx.fillText(String(2*s.page+i+1),x+140,468)
    }
    ctx.restore();leaf.needsUpdate=true
  }
  return {book,update,dispose:()=>{leaf.dispose();for(const m of [page,cover]){m.geometry.dispose();m.material.dispose()}}}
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
    area=next==='hall'?createClassroom():next==='library'?createLibrary():undefined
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
  function near(p:Desk){
    if(!area){
      for(const [id,x,z] of [['hall',101,130],['library',13,-96]] as const){
        if(Math.abs(p.x-x)<12&&p.z>z-1&&p.z-z<30)return id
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
  return {change,teacher,seat,near,pick,clear,update,dispose}
}
