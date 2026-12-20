import {atMemorial} from './memorialSite'
import * as T from 'three'
import {random,surface} from './surfaces'
import type {Effects} from './materials'

type Point=[x:number,z:number]
type Station={x:number,z:number,nx:number,nz:number,t:number}
type Section=[offset:number,height:number,tint?:number][]
const {sin,cos,PI}=Math

// Equal arc-length samples give the two garden loops continuous paving joints
// and let a single height query serve the visible trail and the avatar.
function sample(points:Point[],step=.4):Station[]{
  const curve=new T.CatmullRomCurve3(points.map(([x,z])=>new T.Vector3(x,0,z)))
  const n=Math.ceil(curve.getLength()/step)
  return Array.from({length:n+1},(_,i)=>{
    const t=i/n,{x,z}=curve.getPointAt(t),v=curve.getTangentAt(t)
    return {x,z,nx:v.z,nz:-v.x,t}
  })
}

class Batch{
  positions:number[]=[]
  colors:number[]=[]
  indices:number[]=[]
  color=new T.Color()
  vertex(x:number,y:number,z:number,color:number,gain=1){
    const index=this.positions.length/3,c=this.color.setHex(color)
    this.positions.push(x,y,z);this.colors.push(c.r*gain,c.g*gain,c.b*gain)
    return index
  }
  sweep(path:Station[],color:number,profile:(s:Station)=>Section){
    path.forEach((s,i)=>{
      const row=profile(s)
      row.forEach(([offset,y,gain],j)=>{
        const a=this.vertex(s.x+s.nx*offset,y,s.z+s.nz*offset,color,gain)
        if(i&&j){
          const b=a-row.length
          this.indices.push(b-1,a-1,a,b-1,a,b)
        }
      })
    })
  }
  mesh(material:T.MeshLambertMaterial,name:string,shade:boolean){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.positions,3))
    // Retain HDR highlights on petals while halving colour bandwidth.
    g.setAttribute('color',new T.Float16BufferAttribute(this.colors.map(v=>T.DataUtils.toHalfFloat(v)),3))
    if(material.map){
      const uv=[]
      for(let i=0;i<this.positions.length;i+=3)uv.push(this.positions[i]/3,this.positions[i+2]/3)
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    }
    g.setIndex(this.indices);g.computeVertexNormals()
    const normals=Int16Array.from(g.attributes.normal.array,n=>Math.round(32767*n))
    g.setAttribute('normal',new T.Int16BufferAttribute(normals,3,true))
    const mesh=new T.Mesh(g,material)
    mesh.receiveShadow=true;mesh.castShadow=shade;mesh.name=name
    return mesh
  }
}

export function buildGarden(world:T.Scene,fx:Effects,tree:(x:number,z:number,size?:number)=>void,
  lamp:(x:number,z:number,h?:number)=>void,solid:(x:number,z:number,w:number,d:number,h:number,id?:string)=>void){
  const stone=new Batch(),leaves=new Batch(),r=random(901)
  const paths:{points:Station[],w:number,h:number}[]=[]
  function walk(line:Point[],width:number,h:number){
    const points=sample(line),w=width/2
    paths.push({points,w,h})
    // Recess the granite edge below the tread so forks join without steps.
    stone.sweep(points,0xe4d9c3,()=>[
      [-w-.14,-.11,.32],[-w-.14,.029,.76],[-w,.029,.88],[-w,h,.95],
      [w,h,.95],[w,.029,.88],[w+.14,.029,.76],[w+.14,-.11,.32]
    ])
  }
  walk([[36,43.48],[36,45.5],[37,49],[36,54],[31,61],[31,66],[33,72],[31,78],[26,84],[19,90],[15.5,97],[16.6,104],[16.6,106.5]],3,.062)
  walk([[31,66],[25,64],[18,66],[14,70],[11.5,70.4],[9.47,70.4]],2.07,.048)
  walk([[31,78],[36,79],[43,84],[50.91,84]],2.1,.048)
  walk([[35.5,115.42],[35.5,117.2],[39,121],[38,127],[34,137],[36,146],[41,151],[42,160],[41,168],[46,173.4],[46,175.55]],2.78,.062)
  walk([[34,137],[40,140],[45,139],[48.9,137],[50.94,137]],1.96,.048)

  // Stop at the square ends where each strip meets the public sidewalk.
  function clearance(x:number,z:number){
    let gap=Infinity,height=-.10
    for(const {points,w,h} of paths){
      const start=points[0],end=points[points.length-1]
      if((x-start.x)*start.nz-(z-start.z)*start.nx>.001 ||
         (x-end.x)*end.nz-(z-end.z)*end.nx<-.001)continue
      for(let i=1;i<points.length;i++){
        const a=points[i-1],b=points[i],dx=b.x-a.x,dz=b.z-a.z
        const u=T.MathUtils.clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz),0,1)
        const d=Math.sqrt((x-a.x-u*dx)**2+(z-a.z-u*dz)**2)-w
        gap=Math.min(gap,d)
        if(d<=.14)height=Math.max(height,d<=0?h:.029)
      }
    }
    return {gap,height}
  }
  function ground(x:number,z:number){
    return x<9||x>52||z<43||z>176?-.10:clearance(x,z).height
  }

  // Keep the planting detail independent of the path and collision seeds.
  const sprig=random(4481),flora=random(7839),petal=random(9011),shoot=random(872)
  const leafPalette=[0x638139,0x7a8f46,0x4e713e,0x9d9e62,0x47663c,0x808c4c]
  const pickGreen=()=>leafPalette[Math.floor(sprig()*leafPalette.length)]
  // Narrow arching leaves grow from staggered basal rosettes. A taller
  // blade continues a little past the bend, while older ones droop.
  function spray(x:number,y:number,z:number,size:number,base:number,thick:boolean){
    const angle=2*PI*shoot(),shade=.71+shoot()*.32+.16*sin(x*2.3-z)
    const spread=(.47+.49*shoot())*size,stature=(.78+.37*shoot())*(y+.097+size*.41)
    const color=shoot()<.34?base:pickGreen()
    const count=thick?7:3
    for(let k=0;k<count;k++){
      const a=angle+k*2.39996+shoot()*.63,dx=sin(a),dz=cos(a)
      const travel=spread*(.18+.8*shoot()),w=(.007+.013*shoot())*(.75+.4*size)
      const high=stature*(.56+.44*shoot()),lift=high*(.38+.62*shoot())
      const bx=x+(shoot()-.5)*.132,bz=z+(shoot()-.5)*.132
      const tone=shoot()<.63?color:pickGreen()
      const n=leaves.vertex(bx-dz*w,-.108,bz+dx*w,base,.34)
      leaves.vertex(bx+dz*w,-.108,bz-dx*w,base,.48)
      const bend=.13+.35*shoot(),x1=bx+dx*travel*bend,z1=bz+dz*travel*bend
      leaves.vertex(x1-dz*w*.58,-.089+high*.78,z1+dx*w*.58,tone,shade*.87)
      leaves.vertex(x1+dz*w*.58,-.089+high*.76,z1-dx*w*.58,tone,shade*1.12)
      leaves.vertex(bx+dx*travel,-.089+lift,bz+dz*travel,tone,shade*1.43)
      leaves.indices.push(n,n+1,n+2,n+1,n+3,n+2,n+2,n+3,n+4)
    }
  }
  // Connect each cluster to the mound and each bloom to a common receptacle.
  // Petals share their notched rim so there are no detached flower triangles.
  function bloom(x:number,y:number,z:number,tone:number){
    const radius=.074+r()*.065,phase=2*PI*flora()
    const stem=leaves.vertex(x-.009,-.11,z,0x355426,.54)
    leaves.vertex(x+.009,-.11,z+.003,0x507333,.78)
    leaves.vertex(x+.013,y,z,0x729142,1.05)
    leaves.vertex(x-.013,y,z,0x507733,.94)
    leaves.indices.push(stem,stem+1,stem+2,stem,stem+2,stem+3)
    const count=1+Math.floor(1.36*flora())
    for(let k=0;k<count;k++){
      const a=k*2.4+phase,d=radius*Math.sqrt(k/count)
      const xx=x+sin(a)*d,yy=y+radius*.49-d*.34,zz=z+cos(a)*d
      const scale=radius*(.42+flora()*.22)
      const n=leaves.vertex(xx,yy+scale*.13,zz,0xfac947,1.65)
      leaves.indices.push(stem+2,n,stem+3)
      const tilt=flora()*.48-.24
      // A small ochre disc and five flared lobes. Their cupped edges share
      // a crease with the next lobe and never float above the receptacle.
      const ring:number[]=[]
      for(let i=0;i<5;i++){
        const u=i*PI*.4+a
        ring.push(leaves.vertex(xx+cos(u)*scale*.24,yy,zz+sin(u)*scale*.24,0xe59c32,1.29))
      }
      for(let i=0;i<5;i++){
        const u=(i+.5)*PI*.4+a,dx=cos(u)*scale,dz=sin(u)*scale
        const h=scale*(.12+.17*flora())+dx*tilt
        const reach=.80+.17*flora()
        const spread=.36+.09*flora()
        const left=ring[i],right=ring[(i+1)%5]
        const edge=leaves.vertex(xx+dx*reach+dz*spread,yy+h,zz+dz*reach-dx*spread,tone,1.15+.27*petal())
        leaves.vertex(xx+dx*(reach+.17),yy+h+scale*.075,zz+dz*(reach+.17),tone,1.51+.17*petal())
        leaves.vertex(xx+dx*reach-dz*spread,yy+h+scale*.05,zz+dz*reach+dx*spread,tone,1.25)
        leaves.vertex(xx+dx*.53,yy+h*.21,zz+dz*.53,tone,.86)
        leaves.indices.push(n,right,left,left,right,edge+3,left,edge+3,edge,edge,edge+3,edge+1,
          edge+1,edge+3,edge+2,edge+2,edge+3,right)
      }
    }
  }
  // Meandering planted ribbons, tapered clear of path intersections. The
  // outer canopy varies at three scales, from whole shrubs down to leaves.
  function border(line:Point[],width:number,height:number,color:number,flowers=0){
    const path=sample(line,.34),phase=2*PI*r()
    let run=0
    const profile=new Map<Station,Section>()
    for(const p of path){
      const {x,z,nx,nz,t}=p
      const taper=Math.min(1,.2+Math.sin(t*PI)*5)
      const available=clearance(x,z).gap-.31
      const w=Math.max(.025,Math.min(available,width*.5*taper*(.96+.12*cos(phase+t*15))))
      const h=height*taper*(.92+.09*sin(phase+t*11)+.07*cos(t*35)+.08*r())*Math.min(1,w/.26)
      // Keep all generated detail inside the planting strip, including the
      // cantilever of the crown. The collision and walkway samples stay fixed.
      const first=leaves.positions.length
      const row:Section=[[-w*.73,-.118,.53]]
      for(let j=-3;j<=3;j++){
        const a=j/3,edge=Math.sqrt(1-a*a*.91)
        const top=h*(.2+.8*edge)+.053*r()-.04
        const off=w*a*(.92+.15*r())
        const mound=top*(.67+.11*sin(t*76+j*1.8)+.14*sprig())
        // The core is a low, shaded litter bed. Only blades form the skyline.
        row.push([off*.74,mound*.29-.06,(.44+.44*edge)*(.73+r()*.56)])
        if(h<.075)continue
        const along=(sprig()-.5)*.18,dx=off*.76
        const xx=x+nx*dx+nz*along,zz=z+nz*dx-nx*along
        const size=Math.min(w*.47,.49,h*.66)*(.77+.45*sprig())
        // Preserve the path seed independent of blade geometry.
        const heightGain=.88+.21*r(),reach=.74+.49*r(),density=.63+.56*r()
        spray(xx,mound*heightGain,zz,size*reach,color,j%2===0&&h*density>.11)
        if(flowers&&Math.abs(j)<3&&sin(phase+t*33)>.07&&r()<.31){
          const y=mound+(j%2===0?size*.51:.044)
          bloom(xx,y,zz,flowers)
          r() // preserve the following station and collision sequence
        }
      }
      const reach=Math.max(.032,Math.min(w*1.08+.078,available+.085))
      for(let k=first;k<leaves.positions.length;k+=3){
        const dx=leaves.positions[k]-x,dz=leaves.positions[k+2]-z
        if(dx*dx+dz*dz<=reach*reach)continue
        const gain=reach/Math.sqrt(dx*dx+dz*dz)
        leaves.positions[k]=x+dx*gain
        leaves.positions[k+2]=z+dz*gain
      }
      row.push([w*.73,-.118,.53])
      profile.set(p,row)
      if(h>.39&&run++%4===0)solid(x,z,w*1.56,w*1.56,h+.07)
    }
    leaves.sweep(path,color,p=>profile.get(p)!)
  }
  // North parterre and sculpture court.
  border([[30,46],[33,51],[30,56],[27,60],[27,62]],2.1,1.13,0x355634)
  border([[33.1,45],[34.5,50],[33.7,53],[30,58]],1.15,.52,0x83914b,0xdf886a)
  border([[40,47],[41,53],[37,60],[35,64],[37,72],[35,76]],2.45,1.02,0x425d31,0xa84b65)
  border([[47,51],[45,56],[39,62],[39,67]],1.12,.56,0x777e3b)
  border([[15,65],[20,62],[24,61],[25,56],[22,53]],1.62,.68,0x536633,0xf6ceb2)
  border([[14,81],[19,77],[22,71],[26,67]],1.8,1.05,0x33543a)
  border([[30,75],[26,80],[19,86],[14,91]],1.9,1.12,0x365732)
  border([[28,75],[23,81],[17,84]],1.04,.47,0x7d803b,0xd96666)
  border([[19,98],[23,92],[30,86],[33,82],[40,86],[48,87]],1.93,.84,0x485e2d,0xa6515e)
  border([[24,95],[31,89],[37,88],[43,90],[45,96]],1.04,.54,0x798740,0xf2c492)
  border([[48,66],[45,72],[40,76],[44,80],[49,81]],1.63,.76,0x475e33)
  border([[31,104],[35,100],[41,99],[49,102]],1.96,.88,0x324a2c)
  // South shade garden bends around the car park.
  border([[31,118],[35,124],[31,132],[29,135]],2.02,.91,0x40542a)
  border([[28,122],[30,126],[29,131]],1.27,.46,0x799149,0xd87684)
  border([[42,119],[44,126],[41,131],[38,135]],1.92,1.18,0x3b5934)
  border([[49,121],[47,128],[43,134],[45,136]],1.36,.61,0x8b934a,0xeca084)
  border([[30,141],[31,146],[35,151],[37,157],[35,165],[29,172]],2.08,1.09,0x355432)
  border([[28,145],[30,150],[34,155],[33,162],[29,166]],1.27,.52,0x78883a,0xce6666)
  border([[39,144],[44,149],[48,149],[50,145]],1.58,.74,0x4d693b)
  border([[49,155],[46,160],[45,167],[49,172]],1.43,.88,0x47522a,0xd2837b)

  // Short curved benches sit in stone bays flush with the footway.
  function seat(x:number,z:number,side:number){
    walk([[x+side*2.7,z],[x-side*.85,z]],2.54,.04)
    const arc=sample([[x,z-1.12],[x-side*.18,z],[x,z+1.12]],.12)
    for(let i=-2;i<=2;i++){
      const a=i*.12
      leaves.sweep(arc,i%2?0xad7248:0x95633e,()=>[[a-.05,.425,.68],[a-.05,.49],[a+.05,.49],[a+.05,.425,.68]])
    }
    for(const s of [-1,1]){
      const foot=sample([[x-.33,z+s*.78],[x+.14,z+s*.78]])
      leaves.sweep(foot,0x34444a,()=>[[-.081,.034],[-.081,.432],[.081,.432],[.081,.034]])
    }
    solid(x,z,.81,2.27,.49)
  }
  seat(29.9,71.7,1)
  seat(30.9,137.9,1)
  // A low bed of yellow coreopsis below the sculpture, clear of the path.
  const seed=random(31267)
  // Broader waxy leaves on a burgundy hedge. A shaded inner mass fills the
  // gaps between shoots without requiring a second transparent leaf layer.
  const hedge=random(311)
  const path=sample([atMemorial(-7,-1.9),atMemorial(-3,-1.93),atMemorial(3,-2.14),atMemorial(6,-2.46)],.19)
  leaves.sweep(path,0x541f32,p=>{
    const h=.72+.05*sin(26*p.t)+.04*hedge()
    return [[-.51,-.1,.36],[-.56,h*.68,.67],[-.41,h*.93,.93],[0,h,1],[.43,h*.91,.77],[.54,h*.68,.46],[.49,-.11,.25]]
  })
  for(const [i,p] of path.entries()){
    if(i%4===0)solid(p.x,p.z,1.41,1.41,1.03)
    for(let j=0;j<56;j++){
      const t=hedge()*PI,a=hedge()*PI*2,w=.017+hedge()*.023
      const b=.54+.125*hedge(),d=cos(t)*b
      const x=p.x+p.nx*d+(hedge()-.5)*.24,z=p.z+p.nz*d+(hedge()-.5)*.24
      const y=.43+.44*sin(t)+hedge()*.124+.05*sin(26*p.t)
      const tone=[0x781f36,0x862f4c,0x431d31,0x64172f,0xa4393c][Math.floor(hedge()*5)]
      const dx=cos(a)*w,dz=sin(a)*w
      const n=leaves.vertex(x-dx,y-.05,z-dz,tone,.46)
      leaves.vertex(x-dz,y-.012,z+dx,tone,.89)
      leaves.vertex(x+dz,y+.009,z-dx,tone,1.04)
      leaves.vertex(x+dx*1.89,y+.038,z+dz*1.89,tone,1.3)
      leaves.indices.push(n,n+1,n+2,n+1,n+3,n+2)
    }
  }
  // Arching leaves taper and twist. Short runners cross the edge of the bed
  // and blend the shadow at the root into the surrounding lawn.
  for(let i=0;i<1180;i++){
    const u=-5.07+seed()*10.14
    const t=seed(),depth=.706+t*(1.61+.26*sin(u*2.53)+.39*cos(u*.81)+.69*seed())
    const [x,z]=atMemorial(u,depth)
    const density=Math.min(1,(5.27-Math.abs(u))*1.56,1.53-t)
    const patch=.71+.27*cos(4*x+7*z)+.18*seed(),size=patch*density
    const color=[0x3e6b22,0x578623,0x466526,0x6b8822,0x839037][i%5]
    const phi=seed()*PI*2
    for(let j=0;j<6;j++){
      const a=phi+2.399*j,dx=cos(a),dz=sin(a),h=.04+(.21+seed()*.49)*size
      const reach=.039+seed()*.31*size,w=.004+seed()*.010,bend=.11+.71*seed()
      const n=leaves.positions.length/3
      for(let k=0;k<=3;k++){
        const u=k/3,r=.018*u+reach*u*u
        const y=-.105+h*(1.85*u-(.53+bend)*u*u),twist=a+u*(.2+sin(phi)*.73)
        for(const side of [-1,1]){
          const b=w*side*(.99-u*u*.958)
          leaves.vertex(x+dx*r-sin(twist)*b,y,z+dz*r+cos(twist)*b,color,(.22+1.08*u)*(.97+side*.14))
        }
        if(k){const q=n+2*k;leaves.indices.push(q-2,q-1,q,q,q-1,q+1)}
      }
    }
    if(seed()<.16&&density>.65)bloom(x,.13+.35*size+seed()*.13,z,seed()<.61?0xffa705:0xffd71a)
  }
  // A chain of overlapping proxies follows the angled footprint and leaves
  // the path at the ends open for both the walker and the follow camera.
  for(let i=-10;i<=10;i++){
    const [x,z]=atMemorial(.465*i,0)
    solid(x,z,1.42,1.27,4.86)
  }

  for(const [x,z,h] of [[18,48,6],[29,51,5],[46,47,5.5],[19,58,4.5],[42,64,6.2],[16,74,5],
      [41,71,5],[47,94,7],[29,96,6],[31,99,4.3],[29,119,5.4],[47,117,6],
      [41,135,4.6],[48,153,6],[29,158,5.8],[34,170,6],[47.8,164,4.3]]){
    tree(x,z,h)
  }
  for(const [x,z] of [[39.3,49],[28,62],[35.3,70],[26,87.5],[13.3,96],[30,102],
      [41.3,123],[31.5,142],[44.9,153],[38.5,167]]){
    lamp(x,z,3.3)
  }
  const paving=fx.prepare(new T.MeshLambertMaterial({map:surface('paving',1),vertexColors:true,side:T.DoubleSide}))
  const foliage=fx.prepare(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:0x19250e}),0,'hedge')
  // Break up the broad facets of shrubs at walking distance. Use the existing
  // noise function and mask by pigment to leave timber seats and petals intact.
  const compile=foliage.onBeforeCompile.bind(foliage),key=foliage.customProgramCacheKey()
  foliage.customProgramCacheKey=()=>key+'-garden'
  foliage.onBeforeCompile=(shader,renderer)=>{
    compile(shader,renderer)
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      {
        float foliageDetail=(1.-smoothstep(4.,20.,length(vViewPosition)))*
            smoothstep(.013,.072,diffuseColor.g-diffuseColor.r);
        {
          vec2 leafUV=vCampus.xz+vec2(-.76,.57)*vCampus.y;
          // At eye level add the grouped edges and midribs of a clipped
          // shrub. Filter them out gradually before they become sub-pixel.
          vec2 q=leafUV*vec2(9.,14.);
          float detail=1.-smoothstep(.16,1.1,length(fwidth(q)));
          float mottling=breeze(leafUV*8.)+.55*breeze(leafUV*22.)*detail;
          q.x+=floor(q.y)*.57;
          vec2 p=fract(q)-.5;
          float radius=length(vec2(p.x,p.y+p.x*(hash21(floor(q))-.5)))*2.;
          float rim=smoothstep(.54,.94,radius);
          float spine=1.-smoothstep(.014,.105,abs(p.y));
          diffuseColor.rgb*=1.+foliageDetail*(.47*mottling+detail*(.18*spine-.22*rim+.085));
        }
      }
    `)
  }
  const targets=[stone.mesh(paving,'花园步道',false),leaves.mesh(foliage,'花境、灌木与座椅',true)]
  world.add(...targets)
  return {targets,ground}
}
