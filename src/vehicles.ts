import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import type {Effects} from './materials'
import {paint} from './surfaces'

export type ParkedCar={x:number,z:number,yaw:number,style:number}
type Edge=(w:number,h:number,d:number,r:number)=>T.BufferGeometry
type Point=[number,number,number]
const {sin,cos,PI,abs,sqrt,max,min}=Math
const half=PI/2,axle=1.405,tyre=.324
const satin='#9ba4ab',rubber='#14191d',seal='#10161b',lip='#343e44'
const paints=['#e0e3e4','#243b5d','#84939c','#8d2227','#f0ece5','#293d41','#948475',
  '#365673','#54433a','#384654','#833030','#15252b','#e7e5df','#576b7b']

// All surfaces use metres in the same chassis coordinates. The positive Z
// axis runs toward the front bumper. Winding is set by the outward axis.
function sheet(nx:number,ny:number,out:Point,point:(u:number,v:number,i:number,j:number)=>Point){
  const p:number[]=[],idx:number[]=[]
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
    const k=p.length/3
    p.push(...point(i/nx,j/ny,i,j))
    if(i&&j)idx.push(k-nx-2,k-nx-1,k,k-nx-2,k,k-1)
  }
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),f=new T.Vector3(...out)
  let facing=0
  for(let k=0;k<idx.length;k+=3){
    a.fromArray(p,3*idx[k]);b.fromArray(p,3*idx[k+1]);c.fromArray(p,3*idx[k+2])
    facing+=b.sub(a).cross(c.sub(a)).dot(f)
  }
  if(facing<0)idx.reverse()
  const g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setIndex(idx);g.computeVertexNormals()
  return g
}

function batch(){
  const pieces:T.BufferGeometry[]=[]
  function add(g:T.BufferGeometry,color='#ffffff',rough=.53,metal=.16){
    const n=g.attributes.position.count,c=new T.Color(color)
    const rgb=new Float32Array(n*3),finish=new Float32Array(n*2)
    for(let i=0;i<n;i++){
      c.toArray(rgb,i*3);finish[i*2]=rough;finish[i*2+1]=metal
    }
    g.deleteAttribute('uv').setAttribute('color',new T.BufferAttribute(rgb,3))
      .setAttribute('finish',new T.BufferAttribute(finish,2))
    pieces.push(g)
  }
  function merge(trimLOD=false){
    if(!trimLOD)return mergeGeometries(pieces)
    // Keep the larger silhouettes in a contiguous index prefix. At survey
    // distance the fine hardware is skipped without copying buffers.
    const broad:T.BufferGeometry[]=[],detail:T.BufferGeometry[]=[]
    const size=new T.Vector3()
    for(const g of pieces){
      g.computeBoundingBox()
      g.boundingBox!.getSize(size)
      const long=max(size.x,size.y,size.z)
      const keep=long>.28&&(!(g instanceof T.TubeGeometry)||g.parameters.radius>.015)
      if(keep)broad.push(g)
      else detail.push(g)
    }
    const combined=mergeGeometries(broad.concat(detail))
    combined.userData.nearCount=combined.index!.count
    combined.userData.farCount=broad.reduce((n,g)=>n+g.index!.count,0)
    return combined
  }
  return {add,merge}
}

function wheel(edge:Edge){
  const {add,merge}=batch()
  // The wheel turns about Y here. The flanges, beads and recessed channels
  // have separate radii. A pair of recessed grooves breaks up the tread.
  function turn(profile:number[][],segments=20){
    return new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),segments)
  }
  add(turn([[.185,-.092],[.298,-.099],[.319,-.082],[tyre,-.059],[.317,-.034],
    [tyre,-.026],[tyre,.026],[.317,.034],[tyre,.063],[.319,.082],[.294,.102],
    [.239,.11],[.206,.104]]),'#34373a',.85,.01)
  add(turn([[.207,-.09],[.217,.098],[.213,.115],[.199,.116],[.195,.108],[.191,.072]]),'#b1b8bd',.24,.82)
  add(turn([[.189,.048],[.181,.057],[.052,.057],[.04,.089],[0,.089]]),'#55595b',.53,.71)
  add(turn([[.057,.071],[.06,.112],[.053,.121],[.035,.127],[.028,.13],[0,.13]],16),'#81888d',.27,.73)
  add(edge(.043,.029,.148,.009).translate(.132,.073,0),'#6c3e33',.47,.48)
  for(let i=0;i<5;i++){
    const a=2*PI*i/5
    for(const s of [-1,1]){
      const g=new T.BoxGeometry(.166,.025,.025).rotateY(s*.17)
      add(g.translate(.127,.103,-.028*s).rotateY(a),'#c4c8ca',.23,.79)
    }
    add(turn([[.008,.12],[.007,.129],[0,.129]],6).translate(.044,0,0).rotateY(a),'#292d30',.34,.6)
  }
  const detail=merge(),distant=batch()
  distant.add(turn([[.182,-.089],[tyre,-.072],[tyre,.072],[.213,.103]],12),'#202327',.86,.02)
  distant.add(turn([[.213,.103],[.18,.113],[0,.113]],12),'#747d82',.4,.68)
  const low=distant.merge(),combined=mergeGeometries([detail,low])
  combined.userData.farStart=detail.index!.count
  combined.userData.nearCount=detail.index!.count
  combined.userData.farCount=low.index!.count
  return combined
}

// A sloping fastback, a tall estate and a compact crossover each have
// their own stamped metal, lighting package and matching window openings.
function chassis(body:number,edge:Edge){
  const wagon=body!==0,crossover=body===2
  const panel=batch(),trim=batch(),glass=batch()
  const roof=crossover?1.514:wagon?1.594:1.421,tail=crossover?-1.241:wagon?-1.49:-1.032
  const box=(c:string,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0,gloss=.54)=>{
    trim.add(edge(w,h,d,min(.017,.24*min(w,h,d))).rotateX(rx).rotateZ(rz).rotateY(ry).translate(x,y,z),
      c,gloss,gloss<.34?.69:.12)
  }
  function ribbon(points:Point[],r:number,c?:string,n=points.length*2){
    const g=new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),n,r,r<.023?3:5,false)
    if(c)trim.add(g,c,c===satin?.28:.7,c===satin?.68:.06)
    else panel.add(g)
  }
  // Longitudinal stations follow each circular wheel aperture, then flare
  // toward the shoulder. The tyre lives in the recess, below a rolled lip.
  // Elliptical bumper returns. Stations are denser near the fascia so the
  // tangent approaches the front plane instead of breaking at the corner.
  const ends=[1.9,1.98,2.044,2.104,2.162,2.212,2.248,2.267,2.276,2.278]
  const stations=ends.map(z=>-z).reverse()
  // The chin rises into the nose from the front arch. Ground clearance
  // changes at the overhang only, keeping the wheel centres on their axles.
  const rake=crossover?.057:wagon?.047:.036
  function arch(z:number){
    const d=abs(abs(z)-axle)
    return d<.395?tyre+sqrt(max(0,.386**2-d*d)):.199+rake*max(0,(z-1.82)/.458)
  }
  for(const s of [-1,1]){
    stations.push(s*axle-.402)
    for(let i=0;i<=14;i++)stations.push(s*axle-.386*cos(i*PI/14))
    stations.push(s*axle+.402)
    if(s<0)stations.push(-.86,-.46,0,.44,.85)
  }
  stations.push(...ends)
  function shape(z:number){
    const d=abs(z)
    const flare=Math.exp(-((d-axle)**2)*5.6)
    const nose=min(1,max(0,d-1.98)/.298)
    const w=.893+.038*flare-.249*(1-sqrt(1-nose*nose))
    const h=.959+.025*flare-.057*z-.027*nose-.048*(1-sqrt(1-nose**4))
    return {w,h}
  }
  const sides=[-1,1]
  const widths=[-.061,-.026,0,-.009,-.002,.004,-.008,-.036]
  const rise=[0,.063,.158,.38,.73,.84,.92,1]
  const crown=(t:number)=>.046*(1-t*t)+.014*Math.exp(-((abs(t)-.73)**2)*120)
  for(const s of sides){
    panel.add(sheet(stations.length-1,7,[s,0,0],(u,v,i,j)=>{
      const z=stations[i],{w,h}=shape(z),y=arch(z)
      const t=rise[j]
      return [s*(w+widths[j]),y+(h-y)*t,z]
    }))
    for(const a of [-axle,axle]){
      // Dark liner and a continuous arc across the rolled fender.
      trim.add(sheet(18,1,[s,0,0],(u,v)=>{
        const z=a-.386*cos(u*PI)
        return [s*(.64+v*(shape(z).w-.676)),tyre+.386*sin(u*PI),z]
      }),rubber,.89,.01)
      const path:Point[]=[]
      for(let j=0;j<=18;j++){
        const z=a-.386*cos(j*PI/18)
        path.push([s*(shape(z).w-.019),tyre+.386*sin(j*PI/18),z])
      }
      ribbon(path,.021,wagon?lip:undefined,22)
      // Backing is inset behind the tyre, never across its sidewall.
      box(rubber,.65*s,.438,a,.042,.435,.757)
    }
    box(lip,s*.839,.196,0,.074,.088,2.03)
    ribbon([[.888*s,.259,-.99],[.899*s,.283,0],[.887*s,.306,.97]],.009,satin)
    for(const z of [-1.015,-.18,.967]){
      const line:Point[]=[]
      const {h,w}=shape(z)
      for(const [t,d] of [[.04,-.017],[.136,0],[.38,-.008],[.73,-.002],[.84,.004],[.92,-.008],[1,-.036]]){
        line.push([s*(w+d+.001),.199+(h-.199)*t,z])
      }
      ribbon(line,.005,seal,12)
    }
    for(const z of [-.848,-.025]){
      const {w,h}=shape(z)
      box(seal,s*w,h-.132,z,.02,.043,.203)
      box(satin,s*(w+.017),h-.124,z,.032,.029,.178,0,0,0,.22)
    }
    // Mirror stalk, painted cap and a separate silvered rear surface.
    box(seal,s*.895,1.055,.744,.176,.049,.075)
    panel.add(new T.SphereGeometry(1,12,8).scale(wagon?.124:.116,crossover?.074:wagon?.065:.06,wagon?.10:.091).translate(s*.987,1.098,.757))
    trim.add(new T.SphereGeometry(1,12,6).scale(.096,.045,.021).rotateY(-s*.12)
      .translate(s*.987,1.098,.684),'#8498a4',.13,.86)
  }
  panel.add(sheet(stations.length-1,10,[0,1,0],(u,v,i)=>{
    const z=stations[i],{w,h}=shape(z),t=v*2-1
    return [t*(w-.036),h+crown(t),z]
  }))
  // A recessed service joint runs along both stamped shoulders, then
  // follows the exact tessellated crown above the headlamps.
  const joint=crossover?2.162:wagon?2.212:2.248,limit=crossover?.6:.8
  const lid=(z:number,t:number):Point=>{
    const {w,h}=shape(z)
    return [(w-.036)*t,h+crown(t)+.0008,z]
  }
  for(const s of sides){
    const path=stations.filter(z=>z>1.053&&z<=joint).map(z=>lid(z,limit*s))
    ribbon(path,.0042,seal,path.length*2)
  }
  const steps=Math.round(10*limit)
  ribbon(Array.from({length:steps+1},(_,i)=>lid(joint,.2*i-limit)),.0048,seal,steps*3)
  box(rubber,0,.221,-.078,1.345,.105,3.918)
  for(const s of sides){
    const {w,h}=shape(2.278*s),base=arch(2.278*s)
    // Curved fascia follows the hood and corners. Close both ends at z=±2.278.
    // Both cap boundaries share the precise station and summit vertices.
    panel.add(sheet(10,7,[0,0,s],(u,v,i,j)=>{
      const t=u*2-1,r=rise[j]
      return [t*(w+widths[j]),base+r*(h-base+crown(t)),s*(2.278+.032*(1-t*t)*sin(r*PI))]
    }))
    // Swept lower valance and stainless edge return into the fenders.
    const valance:Point[]=[]
    for(let i=0;i<=24;i++){
      const t=i/12-1
      valance.push([.84*t,base+.005+.017*t*t,s*(2.271-.193*t**8)])
    }
    ribbon(valance,wagon?.035:.029,lip,20)
    if(!crossover)ribbon(valance.map(([x,y,z])=>[x,y+.004,z+s*(wagon?.034:.028)] as Point),.005,satin,19)
    // Satin undertray turns inward, making a narrow shadow under the
    // raised lip. The centre of the floor stays behind the bumper.
    trim.add(sheet(12,1,[0,-1,0],(u,v)=>{
      const x=2*u-1
      return [.79*x,base-.012-.026*v,s*(2.272-.136*x**8-.48*v)]
    }),'#22292d',.81,.06)
  }
  // Black seals at the bases of sloped windows. A single parametric surface
  // is shared by curved glass, door frames and swept pillars.
  const rear=crossover?-2.004:wagon?-1.933:-1.827
  function side(s:number,u:number,v:number):Point{
    const z=(rear+(1.146-rear)*u)*(1-v)+(tail+(.374-tail)*u)*v
    const y=(.967-.057*z)*(1-v)+roof*v+.048*sin(u*PI)*v
    const x=.862-.172*v+.022*sin(v*PI)-.022*(2*u-1)**2
    return [s*x,y,z]
  }
  function screen(s:number,u:number,v:number):Point{
    const [w,y,z]=side(1,s===1?1:0,v),t=2*u-1
    return [w*t,y+(1-t*t)*(.038+.025*v),z+s*(1-t*t)*(.052+.007*v)]
  }
  for(const s of sides){
    glass.add(sheet(14,5,[s,0,0],(u,v)=>side(s,u,v)))
    glass.add(sheet(16,6,[0,0,s],(u,v)=>screen(s,u,v)))
    for(const at of [0,1]){
      const pts=[0,.25,.5,.75,1].map(t=>side(s,t,at))
      ribbon(pts,.029,seal)
      ribbon(pts.map(([x,y,z])=>[x+.026*s,y-.009,z]),.009,satin)
    }
    for(const [lo,hi] of [[0,0],[.523,.596],[1,1]]){
      const p=[0,.22,.5,.79,1].map(v=>side(s,lo*(1-v)+hi*v,v))
      if(lo===0||lo===1){
        const [x,y,z]=p[0]
        p.unshift([x*.976,y-.084,z])
        ribbon(p,lo===0?.069:.044)
      }
      else ribbon(p,.039,rubber)
    }
    for(const at of [0,1])ribbon([0,.25,.5,.75,1].map(t=>screen(s,t,at)),.029,seal)
    // Seat backs, integrated rear shelf and head restraints are visible in
    // silhouette through the opposite glass, underneath the reflections.
    for(const z of [-1.02,.04]){
      const cx=s*(crossover?.385:.403),lift=(crossover?.04:wagon?.083:0)-(z<0?.042:0)
      const seat=crossover?'#8a8070':wagon?'#463730':'#262b31'
      box(seat,cx,1.076+lift,z,crossover?.49:.467,.303,.136,wagon?-.13:-.22)
      if(crossover){
        // High-backed seat with tapered wings and integral head restraint.
        trim.add(new T.SphereGeometry(1,8,5).scale(.158,.149,.087)
          .translate(cx,1.236+lift,z-.055),seat,.77,.05)
      }else{
        const y=1.287+lift
        box(seat,cx,y,z-.065,wagon?.262:.224,wagon?.161:.128,.132,-.16)
        if(wagon)for(const post of [-.061,.061])
          trim.add(new T.BoxGeometry(.012,.062,.012).translate(cx+post,y-.083,z-.044),satin,.31,.65)
      }
    }
    if(wagon&&!crossover)ribbon([[s*.544,roof+.062,-1.432],[s*.556,roof+.147,-1.232],
      [s*.556,roof+.151,-.51],[s*.544,roof+.135,.136],[s*.518,roof+.068,.265]],.023,satin)
  }
  // Fold the roof edges down into the window seals.
  for(const s of sides){
    panel.add(sheet(12,1,[0,0,s],(u,v)=>{
      const t=u*2-1
      return [.668*t,roof-.017+v*(.038+.053*(1-t*t)),(s===1?.374:tail)+s*.047*(1-t*t)]
    }))
    panel.add(sheet(8,1,[s,0,0],(u,v)=>[s*(.668+.022*(1-v)),
      roof+.021*v+(.048+.008*v)*sin(u*PI),tail+(.374-tail)*u]))
  }
  panel.add(sheet(12,8,[0,1,0],(u,v)=>{
    const x=u*2-1,z=tail+(.374-tail)*v
    return [.668*x,roof+.021+.053*(1-x*x)+.056*sin(v*PI),z+(2*v-1)*.047*(1-x*x)]
  }))
  // Cover the cowl and rear shelf without a plaque across the windows.
  // Limit the dashboard to the cowl profile. The outer corners of a
  // rectangular dashboard used to pierce the slanted windscreen.
  trim.add(sheet(12,5,[0,1,0],(u,v)=>{
    const t=2*u-1
    return [t*(.731-.04*v),.996+.038*sin(PI*v)-.062*t*t-.044*v,
      .45+v*(.527-.11*t*t)]
  }),'#222729',.89,.04)
  box('#232627',0,.966,.605,1.315,.089,.293)
  box('#1c2228',0,1.075,-1.321,1.454,.067,.515)
  const wheelY=crossover?1.128:wagon?1.153:1.092
  const radius=crossover?.169:wagon?.185:.174
  trim.add(new T.TorusGeometry(radius,.018,4,18).scale(1,crossover?.83:1,1)
    .rotateX(wagon?-.405:-.48).translate(-.388,wheelY,.462),wagon?'#302a26':rubber,.69,.07)
  box(crossover?'#464e50':rubber,-.388,wheelY,.463,radius*1.86,wagon?.067:.052,.057,-.44)
  if(!crossover)trim.add(new T.BoxGeometry(.039,.131,.024).rotateX(-.44)
    .translate(-.388,wheelY-.079,.502),wagon?rubber:satin,.47,.3)
  box(seal,0,roof-.098,.403,.23,.074,.044)
  box(seal,0,roof-.041,.395,.024,.099,.026)
  // Twin wiper mechanisms follow the curved glazing, with the pivots on
  // the scuttle, spring arms, bridge joints and bowed rubber blades.
  function wiper(u:number,v:number,h:number):Point{
    const [x,y,z]=screen(1,u,v)
    return [x,y+.79*h,z+.64*h]
  }
  for(const i of [0,1]){
    // Opposing pivots on the crossover, staggered blades on the saloon.
    const base=crossover?(i?.932:.066):wagon?(i?.518:.058):(i?.516:.076)
    const span=crossover?(i?-.414:.414):wagon?(i?.354:.415):(i?.325:.391)
    const hinge=crossover?0:1.035
    const pivot=wiper(base+span*hinge,.025,.021)
    const blade=(t:number,h:number)=>wiper(base+t*span,
      (crossover?.081+.065*t:wagon?.128-.038*t:.167-.066*t-.045*i)+.012*sin(PI*t),h)
    ribbon([pivot,wiper(base+span*(crossover?.22:.82),.062,.032),
      blade(crossover?.37:.65,.033),blade(.51,.028)],.009,lip,5)
    ribbon([0,.25,.5,.75,1].map(t=>blade(t,.009)),.005,rubber,9)
    ribbon([.08,.31,.52,.77,.92].map(t=>blade(t,.014+.008*sin(PI*t))),.006,seal,8)
    trim.add(new T.SphereGeometry(.019,5,3).translate(...pivot),lip,.42,.36)
    trim.add(new T.SphereGeometry(.014,5,3).translate(...blade(.51,.023)),rubber,.62,.21)
  }
  // The intake follows the bumper crown. Wagons have broad horizontal
  // brightwork, the sedan has a lower tapered grille and inset mesh.
  const grilleY=crossover?.497:wagon?.47:.422,grilleH=crossover?.19:wagon?.158:.114
  function grille(u:number,v:number,offset:number):Point{
    const t=2*u-1,k=2*v-1
    const w=crossover?.49-.128*k*k+.031*k:(wagon?.539:.61)+(wagon?.047:-.071)*k-.053*k**6
    return [t*w,grilleY+k*grilleH*(1-.086*t**6),2.323+offset-.025*t*t]
  }
  trim.add(sheet(10,8,[0,0,1],(u,v)=>grille(u,v,-.008)),'#14191e',.05,.37)
  for(const s of sides){
    const a=(s+1)/2
    // Recess the honeycomb behind an outward rolled edge. The lower
    // shelf catches the sky, while the upper return shades the opening.
    const edge=(v:number)=>-.008+.033*v
    trim.add(sheet(10,1,[0,-s,0],(u,v)=>grille(u,a,edge(v))),
      s===1?seal:'#646f74',.37,.38)
    trim.add(sheet(1,8,[-s,0,0],(u,v)=>grille(a,v,edge(u))),lip,.43,.26)
    ribbon(Array.from({length:11},(_,j)=>grille(j/10,a,.025)),.007,wagon?satin:lip,11)
    ribbon(Array.from({length:9},(_,j)=>grille(a,j/8,.025)),.007,lip,9)
  }
  if(crossover){
    // Vertical polished vanes follow the oval aperture and taper into it.
    for(let i=-8;i<=8;i++){
      const x=i*.053
      trim.add(sheet(2,6,[0,0,1],(u,v)=>{
        const h=sqrt(1-(x/.493)**2)
        return [x+.014*(u-.5),.489+.193*(2*v-1)*h,2.329-.025*(x/.49)**2+.009*sin(PI*u)]
      }),'#a6b2b5',.26,.72)
    }
  }else if(wagon)for(let i=1;i<=5;i++){
    ribbon(Array.from({length:9},(_,j)=>grille(j/8,i/6,.002)),.006,'#78848b',11)
  }
  function fascia(x:number){
    const k=min(.967,max(0,(x-.644)/.249))
    return 1.98+.298*sqrt(1-k*k)+.035*max(0,1-(x/.645)**2)
  }
  for(const s of sides){
    // All optical parts use the same frame as the lens cover. The lower
    // reflector is faceted while the upper brow shields the projector.
    const lx=crossover?.476:wagon?.362:.397,span=crossover?.36:wagon?.465:.436
    function nose(u:number,v:number,d:number):Point{
      const x=lx+span*u
      const crown=(crossover?.651:wagon?.672:.659)+(crossover?.122:wagon?.056:.104)*u-.013*sin(PI*u)
      const h=(crossover?.068:wagon?.08:.079)*(1-.42*u-.17*(2*u-1)**8)
      return [s*x,crown+v*h,fascia(x)+.008+d]
    }
    trim.add(sheet(14,2,[0,0,1],(u,v)=>nose(u,2*v-1,0)),'#18212a',.25,.42)
    for(const sign of sides){
      trim.add(sheet(18,1,[0,sign,0],(u,v)=>nose(u,sign,.044-.089*v)),seal,.46,.16)
      trim.add(sheet(2,5,[s*sign,0,0],(u,v)=>nose((1+sign)/2,2*v-1,.044-.089*u)),lip,.36,.45)
    }
    for(const t of [-.86,.81]){
      ribbon(Array.from({length:14},(_,k)=>nose(k/13,t,.041)),.005,t<0?satin:seal,16)
    }
    // Dipped-beam projector set in a stepped chromium reflector. The lens
    // has a dark centre, a recessed rim, and a curved polycarbonate shell.
    const centre=crossover?.324:wagon?.515:.448
    function cup(radius:number,depth:number,segments:number,color:string,gloss:number,inner:number,throat:number){
      trim.add(sheet(segments,1,[0,0,1],(u,v)=>{
        const angle=2*PI*u,r=inner+(radius-inner)*v
        return nose(centre+.132*r*cos(angle),-.028+.77*r*sin(angle),throat+v*(depth-throat))
      }),color,gloss,.73)
    }
    cup(1,.04,18,'#d6dee1',.17,.85,.043)
    cup(.85,.043,18,'#687984',.23,.65,.005)
    cup(.65,.005,18,'#c4d4dc',.14,.57,.013)
    // Convex inner optic with continuous normals, behind the rim.
    const optic=sheet(18,4,[0,0,1],(u,v)=>{
      const a=2*PI*u,r=.001+.569*sin(half*v)
      return nose(centre+.132*r*cos(a),-.028+.77*r*sin(a),.013+.021*cos(half*v))
    })
    trim.add(optic,'#435975',.095,.59)
    // Baffled high beam and the amber turn indicator have distinct facets.
    const left=wagon?.054:.061,right=centre-.154
    trim.add(sheet(10,4,[0,0,1],(u,v,i,j)=>nose(left+(right-left)*u,
      -.69+1.18*v,.006+.01*(i%2)+.002*(j%2))),'#a6b3ba',.21,.79)
    for(let k=0;k<5;k++){
      const a=.735+.047*k
      trim.add(sheet(1,3,[0,0,1],(u,v)=>nose(a+.034*u,-.62+.85*v,.012+.004*u)),
        k>2?'#c87c3a':'#9faeb7',.21,.58)
    }
    const strip:Point[]=crossover?[nose(.04,.63,.04),nose(.07,-.54,.04),
      nose(.39,-.76,.04),nose(.74,-.64,.04),nose(.943,.36,.04)]:wagon?[nose(.06,.653,.019),nose(.65,.66,.019),
      nose(.937,.57,.019),nose(.966,-.43,.019)]:[nose(.028,-.14,.019),
      nose(.07,-.693,.019),nose(.43,-.73,.019),nose(.68,-.68,.019),nose(.96,.38,.019)]
    // Place the actual strip on the curved surface, not on the chord.
    const guide=new T.CatmullRomCurve3(strip.map(p=>new T.Vector3(...p)))
    ribbon(guide.getPoints(15).map(p=>[p.x,p.y,fascia(abs(p.x))+.05]),.008,'#e0e9e9',17)
    glass.add(sheet(14,4,[0,0,1],(u,v)=>nose(u,v*2-1,.046+.013*sin(v*PI))))
    // Turned-in air curtain, including a narrow chrome return and baffles.
    const vent=(u:number,v:number):Point=>{
      const x=(crossover?.536:wagon?.602:.664)+u*(crossover?.205:wagon?.193:.137)+(crossover?.061:.02)*v
      return [s*x,(wagon?.295:.283)+(crossover?.228:wagon?.183:.144)*v+.023*u,fascia(x)+.008]
    }
    trim.add(sheet(10,3,[0,0,1],vent),'#192125',.62,.18)
    for(const v of (crossover?[.74]:[.19,.46,.76])){
      ribbon(Array.from({length:9},(_,k)=>vent(k/8,v)),.006,v>.74?satin:lip,10)
    }
    // Rear light cluster with a wrap-around smoked red shield.
    function rearLight(u:number,v:number,d:number):Point{
      const x=.373+.447*u
      return [s*x,.863+v*.071*(1-.37*u)+.061*u,-fascia(x)-d]
    }
    trim.add(sheet(13,2,[0,0,-1],(u,v)=>rearLight(u,v*2-1,.009)),'#691319',.21,.46)
    for(const v of [-.49,.55])ribbon(Array.from({length:15},(_,k)=>rearLight(k/14,v,.016)),.011,'#e73c32',16)
    glass.add(sheet(13,3,[0,0,-1],(u,v)=>rearLight(u,v*2-1,.023+.008*sin(v*PI))))
    box('#b92b2b',s*.534,.351,-2.293,.199,.042,.026,0,-s*.138)
    box(lip,0,.548,s*(s>0?2.347:2.306),.472,.163,.025)
    trim.add(new T.TorusGeometry(crossover&&s>0?.042:.036,.006,5,wagon?crossover?6:4:16).scale(wagon?1.28:1,wagon?.7:.95,1)
      .translate(0,s>0?(crossover?.647:.698):.885,s*(s>0?(crossover?2.35:2.305):2.304)),satin,.22,.83)
  }
  return {panel:panel.merge(),trim:trim.merge(true),glass:glass.merge()}
}

// Surface signatures share shaders and buffers. Water reduces the clear
// coat lobe width, shadowed wheels retain rough rubber, polished spokes
// and brake rotors retain their own dielectric/metallic response.
function finish(fx:Effects,kind:'coat'|'trim'|'window'){
  const coat=kind==='coat',window=kind==='window'
  const mat=fx.prepare(new T.MeshPhysicalMaterial({
    vertexColors:true,roughness:coat?.3:window?.114:.54,metalness:coat?.29:window?.09:.17,
    clearcoat:coat?.94:window?.78:0,clearcoatRoughness:coat?.128:.072,
    color:window?'#142427':'#ffffff',transparent:window,opacity:window?.726:1,
    depthWrite:!window,side:window?T.FrontSide:T.DoubleSide
  }))
  if(coat)mat.shadowSide=T.BackSide
  const compile=mat.onBeforeCompile.bind(mat)
  mat.onBeforeCompile=(shader,renderer)=>{
    compile(shader,renderer)
    if(kind==='trim'){
      shader.vertexShader='attribute vec2 finish; varying vec2 vFinish;\n'+shader.vertexShader
        .replace('#include <begin_vertex>','#include <begin_vertex>\nvFinish=finish;')
      shader.fragmentShader='varying vec2 vFinish;\n'+shader.fragmentShader
        .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=max(.12,vFinish.x-.15*wetness);')
        .replace('#include <opaque_fragment>',`
          // Hexagonal intake cells, filtered by their projected size.
          if(vFinish.x>.08&&vFinish.x<.1){
            vec3 R=reflect(-normalize(vViewPosition),normal);
            float sky=smoothstep(-.1,.55,inverseTransformDirection(R,viewMatrix).y);
            outgoingLight+=daylight*(vec3(.11,.21,.32)*sky+vec3(.69,.8,.94)*pow(sky,9.));
          }else if(vFinish.x<.06){
            vec2 q=vLocal.xy*vec2(41.,54.);
            vec2 tile=vec2(1.,1.732);
            vec2 a=mod(q,tile)-tile*.5,b=mod(q+tile*.5,tile)-tile*.5;
            vec2 h=abs(dot(a,a)<dot(b,b)?a:b);
            float row=max(h.x,dot(h,vec2(.5,.866)));
            float aa=min(.19,max(.004,fwidth(row)));
            float cell=smoothstep(.398-aa,.409+aa,row)*(1.-smoothstep(.29,1.1,length(fwidth(q))));
            outgoingLight=outgoingLight*(.46+1.4*cell)+cell*vec3(.032,.037,.039)*daylight;
          }
          #include <opaque_fragment>
        `)
        .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=vFinish.y;')
    }else{
      shader.fragmentShader='uniform sampler2D reflectedTrees;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        roughnessFactor=max(.065,roughnessFactor-.086*wetness);
      `).replace('#include <opaque_fragment>',`
        {
          vec3 viewRay=normalize(cameraPosition-wp);
          vec3 axisCar=inverseTransformDirection(normal,viewMatrix);
          vec3 skyRay=reflect(-viewRay,axisCar);
          float rimCar=pow(1.-clamp(dot(axisCar,viewRay),0.,1.),3.);
          float topCar=smoothstep(-.09,.48,skyRay.y);
          float clearCar=1.-.71*clouds;
          vec3 skyCar=mix(vec3(.088,.103,.091),vec3(.34,.48,.61),topCar);
          // Reproject the same tree atlas used by building glazing along
          // the local reflection ray. Explicit gradients avoid seams on pans.
          // The inclined front glass reflects steeply upward into the
          // crowns close to the cars. Vertical panels see the next row.
          vec3 treeRay=wp+skyRay*mix(10.8,8.1,smoothstep(.43,.94,skyRay.y));
          float treeSlot=(treeRay.x+.74*treeRay.z)*.151;
          float treeHeight=treeRay.y*.096+.1*sin(3.1*treeSlot);
          // At steep incidence the mirrored ray looks into the canopy
          // overhead. Project onto that layer before sampling its leaves;
          // a flat horizon projection stretches a branch into a dark band.
          vec2 overhead=wp.xz+skyRay.xz*(9.-wp.y)/max(.34,skyRay.y);
          float upwards=smoothstep(.51,.85,skyRay.y);
          treeSlot+=upwards*dot(overhead-treeRay.xz,vec2(.23,.083));
          treeHeight=mix(treeHeight,.749+.216*cos(dot(overhead,vec2(.37,-1.26))),upwards);
          float dd=max(.002+.007*upwards,max(fwidth(treeHeight),fwidth(treeSlot)));
          vec2 canopyUV=vec2((fract(treeSlot)+mod(floor(treeSlot),2.))*.5,clamp(treeHeight,0.,1.));
          vec4 leaves=textureGrad(reflectedTrees,canopyUV,vec2(.5*dd,0.),vec2(0.,dd));
          float cover=leaves.a*(1.-smoothstep(.85,1.,treeHeight))*smoothstep(0.,.13,treeHeight);
          // Resolve the crown against sky instead of a black matte.
          // Keep the ray in world space so a pan around a fixed eye stays stable.
          float canopy=cover*(1.-smoothstep(.03,.28,dd))*(1.-.49*upwards);
          skyCar=mix(skyCar,.36*leaves.rgb+vec3(.014,.023,.017),canopy*.94);
          float sunCar=pow(max(0.,dot(skyRay,sunDir)),235.);
          float closeCar=1.-smoothstep(11.,31.,distance(cameraPosition,wp));
          float flakeCar=breeze(vLocal.xy*156.+vLocal.z*73.)*
            (1.-smoothstep(.0015,.005,length(fwidth(vLocal))))*closeCar;
          outgoingLight*=1.+.038*flakeCar;
          outgoingLight+=(.07+.93*daylight)*(.61+.39*clearCar)*
            (skyCar*(${window?'.248':'.041'}+.4*rimCar)+vec3(1.,.91,.72)*sunCar*clearCar*.61);
          ${window?`
            bool lens=abs(vLocal.z)>2.;
            if(lens){
              // Untinted lamp cover transmits the recessed optical package.
              diffuseColor.a=.15+.29*rimCar;
              outgoingLight+=.32*daylight*skyCar;
            }else{
              diffuseColor.a=min(.98,.789+.176*rimCar+.18*snowCover);
              outgoingLight*=1.-.14*canopy*daylight;
            }
          `:''}
        }
        #include <opaque_fragment>
      `)
    }
  }
  mat.customProgramCacheKey=()=>'campus-vehicle-'+kind
  return mat
}

export function parkVehicles(world:T.Scene,fx:Effects,cars:ParkedCar[],edge:Edge){
  const targets:T.Mesh[]=[]
  const coat=finish(fx,'coat'),trim=finish(fx,'trim'),window=finish(fx,'window')
  const wheels:T.Matrix4[]=[],plates:T.BufferGeometry[]=[]
  const orientation=(car:ParkedCar)=>new T.Matrix4().makeRotationY(car.yaw).setPosition(car.x,.052,car.z)
  function group(name:string,geo:T.BufferGeometry,mat:T.MeshPhysicalMaterial,placements:T.Matrix4[],colors?:T.Color[]){
    const mesh=new T.InstancedMesh(geo,mat,placements.length)
    mesh.name=name
    placements.forEach((m,i)=>{
      mesh.setMatrixAt(i,m)
      if(colors)mesh.setColorAt(i,colors[i])
    })
    mesh.receiveShadow=true
    mesh.castShadow=mat===coat
    if(geo.userData.nearCount){
      const {nearCount,farCount,farStart=0}=geo.userData
      mesh.onBeforeRender=(_renderer,_scene,camera)=>{
        const {x,y,z}=camera.position
        const near=y*y+min((x-16.55)**2+(z-137)**2,(x-82.5)**2+(z-155.75)**2)<53**2
        geo.setDrawRange(near?0:farStart,near?nearCount:farCount)
      }
    }
    world.add(mesh)
    if(mat===coat||mat===window)targets.push(mesh)
  }
  for(const [body,type] of ['轿车','旅行车','跨界车'].entries()){
    const fleet=cars.filter(c=>(c.style%3!==1?0:c.style%6===1?2:1)===body)
    if(!fleet.length)continue
    const model=chassis(body,edge),base=fleet.map(orientation)
    group(type+' · 冲压车身',model.panel,coat,base,fleet.map(c=>new T.Color(paints[c.style])))
    group(type+' · 密封条与座舱',model.trim,trim,base)
    group(type+' · 曲面车窗',model.glass,window,base)
  }
  for(const [i,car] of cars.entries()){
    const root=orientation(car)
    for(const s of [-1,1]){
      for(const z of [-axle,axle])wheels.push(root.clone().multiply(new T.Matrix4()
        .makeRotationZ(-s*half).setPosition(s*.79,tyre,z)))
      const plate=new T.PlaneGeometry(.443,.139).rotateY(s===1?0:PI)
        .translate(0,.548,s*(s>0?2.362:2.321)).applyMatrix4(root)
      const uv=plate.attributes.uv
      for(let j=0;j<uv.count;j++)uv.setY(j,1-(i+.01+.98*(1-uv.getY(j)))/cars.length)
      plates.push(plate)
    }
  }
  group('轮胎 · 铝轮辋与通风制动盘',wheel(edge),trim,wheels)
  const registration=paint(512,160*cars.length,c=>{
    c.textAlign='center';c.textBaseline='middle'
    for(const [i,car] of cars.entries()){
      c.save();c.translate(0,i*160)
      const green=car.style%4===1
      c.fillStyle=green?'#6ac593':'#1c4692';c.fillRect(0,0,512,160)
      c.fillStyle=c.strokeStyle=green?'#0d2324':'#f7fbff'
      c.lineWidth=4;c.strokeRect(9,10,494,140)
      c.font='bold 91px sans-serif'
      // Simulated campus tags, distinct from a road registration number.
      c.fillText('校内 · '+String(301+i).padStart(3,'0'),256,87,461)
      c.fillStyle='#546270';for(const x of [90,422])for(const y of [17,143]){
        c.beginPath();c.arc(x,y,6,0,PI*2);c.fill()
      }
      c.restore()
    }
  })
  const tags=new T.Mesh(mergeGeometries(plates),fx.prepare(new T.MeshStandardMaterial({map:registration,roughness:.32})))
  tags.name='校内车辆标识';tags.receiveShadow=true;world.add(tags)
  return targets
}

// A second asphalt UV set stores ambient occlusion in world coordinates:
// broad chassis shadow, dark contact at each individual tyre. No coplanar
// transparent planes and no extra render pass for the 56 contact patches.
export function parkingSurface(cars:ParkedCar[],paving:T.BufferGeometry[],map:T.Texture,fx:Effects){
  const width=88,depth=44,x0=11,z0=120
  for(const g of paving){
    const p=g.attributes.position,uv=new T.BufferAttribute(new Float32Array(p.count*2),2)
    for(let i=0;i<p.count;i++)uv.setXY(i,(p.getX(i)-x0)/width,1-(p.getZ(i)-z0)/depth)
    g.setAttribute('uv1',uv)
    const paintUV=g.attributes.uv
    if(!g.userData.stripe)for(let i=0;i<p.count;i++)paintUV.setXY(i,-1,-1)
  }
  const aoMap=paint(2048,1024,ctx=>{
    ctx.fillStyle='white';ctx.fillRect(0,0,2048,1024)
    ctx.scale(2048/width,1024/depth);ctx.translate(-x0,-z0)
    function shadow(x:number,z:number,w:number,d:number,alpha:number){
      ctx.save();ctx.translate(x,z);ctx.scale(w,d)
      const g=ctx.createRadialGradient(0,0,0,0,0,1)
      for(const [t,a] of [[0,1],[.49,.94],[.76,.36],[1,0]])g.addColorStop(t,'rgba(0,0,0,'+alpha*a+')')
      ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore()
    }
    for(const car of cars){
      ctx.save();ctx.translate(car.x,car.z);ctx.rotate(-car.yaw)
      shadow(0,0,1.19,2.88,.61)
      shadow(0,1.962,1.065,.624,.76)
      for(const z of [-axle,axle]){
        shadow(0,z,1.03,.92,.31)
        for(const x of [-.79,.79]){
          shadow(x,z,.34,.41,.61)
          shadow(x,z,.17,.16,.94)
        }
      }
      ctx.restore()
    }
  })
  aoMap.channel=1;aoMap.colorSpace=T.NoColorSpace
  const mat=fx.prepare(new T.MeshLambertMaterial({map,aoMap}))
  const compile=mat.onBeforeCompile.bind(mat)
  mat.onBeforeCompile=(shader,renderer)=>{
    compile(shader,renderer)
    shader.vertexShader='varying vec2 vStripe;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nvStripe=uv;')
    shader.fragmentShader='varying vec2 vStripe;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`
        #include <map_fragment>
        // The road UV is world projected. The original UV is reserved for paint.
        if(vStripe.x>=0.){
          vec2 q=vCampus.xz;
          float grain=breeze(q*46.)*(1.-smoothstep(.012,.055,length(fwidth(q))));
          float edge=max(abs(vStripe.x-.5),abs(vStripe.y-.5));
          float worn=breeze(q*8.3)+.5*breeze(q*2.1)+grain+.41*smoothstep(.29,.5,edge);
          float chips=smoothstep(.37,.81,worn);
          diffuseColor.rgb=mix(vec3(.66,.63,.55)*(.92+.36*grain+.28*breeze(q*1.8)),diffuseColor.rgb,chips);
        }else{
          diffuseColor.rgb=diffuseColor.rgb*1.24+vec3(.017,.019,.021);
        }
      `).replace('#include <opaque_fragment>',`
        // Global building contacts already include the fleet. Add just the
        // scattered skylight from asphalt, attenuated by each tyre's own AO.
        outgoingLight+=daylight*ambientOcclusion*(1.-snowCover)*
          (vec3(.009,.010,.013)+.088*diffuseColor.rgb);
        #include <opaque_fragment>
      `)
  }
  mat.customProgramCacheKey=()=>'campus-parking'
  return mat
}
