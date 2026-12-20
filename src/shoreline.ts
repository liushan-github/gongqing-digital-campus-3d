import * as T from 'three'
import {random} from './surfaces'
import type {Effects} from './materials'

const {sin,cos,PI,max}=Math
const tau=PI*2

// Meshopt batches all four banks by material, together with unrelated gate,
// planter and pier faces. Split by *connected object* in metres so a boundary
// never slices a rock in half. Weld the duplicate normals at the hard edges.
function removeEastBank(root:T.Object3D){
  root.updateMatrixWorld(true)
  const p=new T.Vector3()
  root.traverse(mesh=>{
    if(!(mesh instanceof T.Mesh)||!/^FX \/ (Granite|Basalt|Sandstone|Leaf|Reed|Timber|Cedar)$/.test(mesh.material.name))return
    const geo=mesh.geometry as T.BufferGeometry,idx=geo.index
    if(!idx)return
    const v=geo.getAttribute('position'),parent=new Int32Array(v.count).fill(-1)
    const point=new Map<string,number>()
    const find=(i:number):number=>parent[i]===i?i:(parent[i]=find(parent[i]))
    for(let i=0;i<v.count;i++){
      p.fromBufferAttribute(v,i).applyMatrix4(mesh.matrixWorld)
      if(p.x< -65||p.x> -60||p.z< -22||p.z>154)continue
      const key=v.getX(i)+','+v.getY(i)+','+v.getZ(i)
      parent[i]=point.get(key)??i;point.set(key,i)
    }
    for(let i=0;i<idx.count;i+=3){
      const a=idx.getX(i),b=idx.getX(i+1),c=idx.getX(i+2)
      if(parent[a]<0||parent[b]<0||parent[c]<0)continue
      const base=find(a)
      parent[find(b)]=base;parent[find(c)]=base
    }
    const bounds=new Map<number,T.Box3>()
    for(let i=0;i<v.count;i++)if(parent[i]>=0){
      const k=find(i)
      if(!bounds.has(k))bounds.set(k,new T.Box3())
      bounds.get(k)!.expandByPoint(p.fromBufferAttribute(v,i).applyMatrix4(mesh.matrixWorld))
    }
    const remove=new Set<number>()
    for(const [k,box] of bounds){
      box.getCenter(p)
      if(p.x> -63.2&&p.x< -60.94&&p.z> -19.8&&p.z<151.95)remove.add(k)
    }
    const keep:number[]=[]
    for(let i=0;i<idx.count;i+=3){
      const a=idx.getX(i)
      if(parent[a]<0||!remove.has(find(a)))keep.push(a,idx.getX(i+1),idx.getX(i+2))
    }
    if(keep.length<idx.count)geo.setIndex(keep)
  })
}

class Strip{
  position:number[]=[]
  color:number[]=[]
  uv:number[]=[]
  indices:number[]=[]
  distant:number[]=[]
  v(x:number,y:number,z:number,c:T.Color,value:number,u:number,v:number){
    this.position.push(x,y,z);this.color.push(c.r*value,c.g*value,c.b*value)
    this.uv.push(u,v)
  }
  join(a:number,b:number,n:number,step=1){
    for(let i=0;i<n;i+=step){
      const j=(i+step)%n
      const faces=step===1?this.indices:this.distant
      faces.push(a+i,b+i,a+j,a+j,b+i,b+j)
    }
  }
  finish(root:T.Object3D,material:T.Material,name:string,margin:number){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(this.position,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(this.color,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
    geo.setIndex(this.indices);geo.computeVertexNormals();geo.computeBoundingSphere()
    geo.boundingSphere!.radius+=margin
    const mesh=new T.Mesh(geo,material)
    mesh.name=name;mesh.receiveShadow=true;mesh.castShadow=!margin
    // Reuse all vertex buffers. Only the index lists change when the
    // entire stretch is distant, with hysteresis to protect camera pans.
    const farGeo=new T.BufferGeometry()
    for(const [name,attribute] of Object.entries(geo.attributes))farGeo.setAttribute(name,attribute)
    farGeo.setIndex(this.distant);farGeo.boundingSphere=geo.boundingSphere
    const far=new T.Mesh(farGeo,material)
    far.name=name+' · 远景';far.receiveShadow=true;far.castShadow=!margin
    const lod=new T.LOD()
    lod.position.copy(geo.boundingSphere!.center)
    mesh.position.copy(lod.position).negate();far.position.copy(mesh.position)
    lod.addLevel(mesh,0);lod.addLevel(far,margin?21:26,.14)
    root.add(lod)
  }
}

// Tiled mineral grain. Red carries micro-relief, green and blue encode
// feldspar grains and darker inclusions. Filter the fine grit at a distance.
function mineralMap(){
  const n=256,r=random(6809),bytes=new Uint8Array(n*n*4)
  const coarse=Float32Array.from({length:64*64},r)
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=y*n+x,a=coarse[(y>>2)*64+(x>>2)],b=r()
    bytes[i*4]=255*(.41*a+.59*b)
    bytes[i*4+1]=255*(.24*a+.76*b*b)
    bytes[i*4+2]=255*(a<.17?.34+.66*r():.22*r())
    bytes[i*4+3]=255
  }
  const t=new T.DataTexture(bytes,n,n)
  t.generateMipmaps=true;t.anisotropy=4;t.wrapS=t.wrapT=T.RepeatWrapping
  t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true
  return t
}

function granite(fx:Effects){
  const m=fx.prepare(new T.MeshStandardMaterial({vertexColors:true,roughness:.92,bumpMap:mineralMap(),bumpScale:.37}))
  const prepare=m.onBeforeCompile.bind(m)
  m.onBeforeCompile=(shader,renderer)=>{
    prepare(shader,renderer)
    shader.fragmentShader='uniform sampler2D shoreMap;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec2 coordBank=vCampus.xz+vec2(.63,1.29)*vCampus.y;
      float patchBank=breeze(coordBank*4.8)+.47*breeze(coordBank*13.7);
      // The gravel plinth stands clear of the lake. Capillary rise only
      // follows the water-facing rocks, with small irregular splash marks.
      float lakeSide=1.-smoothstep(-61.47,-61.03,vCampus.x);
      float dampLine=vCampus.y-.015+.087*patchBank;
      float wick=lakeSide*(1.-smoothstep(.054,.184,dampLine));
      // Three projections avoid smeared granite on near-vertical cuts.
      vec3 bankWeights=abs(inverseTransformDirection(normalize(vNormal),viewMatrix));
      bankWeights*=bankWeights;
      vec3 grit=texture2D(bumpMap,vCampus.yz*1.61).rgb*bankWeights.x
        +texture2D(bumpMap,vCampus.xz*1.61).rgb*bankWeights.y
        +texture2D(bumpMap,vCampus.xy*1.61).rgb*bankWeights.z;
      float lichens=smoothstep(.14,.42,patchBank+.26*grit.g-.17*grit.b);
      float algae=wick*smoothstep(-.12,.29,patchBank+.2*grit.b);
      vec3 stony=diffuseColor.rgb*(.91+.49*grit.g-.31*grit.b+.23*patchBank);
      stony=mix(stony,vec3(.216,.228,.11),lichens*.46*lakeSide);
      stony=mix(stony,vec3(.056,.087,.027),algae*.76);
      float footDist=length(vec2(vCampus.x+60.8,mod(vCampus.z+20.4,2.8)-1.4));
      float baseShade=1.-smoothstep(.126,.26,footDist);
      float socketShade=1.-smoothstep(.125,.148,footDist+.005*patchBank);
      float tidemark=abs(dampLine-.103+.015*(grit.g-.4));
      float tideBand=1.-smoothstep(.002,.017+fwidth(vCampus.y),tidemark);
      diffuseColor.rgb=stony*(1.-.51*wick-.17*wetness)*(1.-.31*tideBand*lakeSide);
      diffuseColor.rgb*=1.-.45*baseShade-.36*socketShade;
      float gravelEdge=smoothstep(-61.17,-60.79,vCampus.x+.092*patchBank);
      float crevice=(1.-gravelEdge)*(1.-smoothstep(.076,.152,vCampus.y))*(1.-lakeSide);
      diffuseColor.rgb*=1.+.21*gravelEdge-.62*crevice;
      vec2 stoneUV=vec2((-60.4-vCampus.x)/1.2,(vCampus.z+20.5)/173.);
      float pebbleAO=texture2D(shoreMap,stoneUV).b*(1.-smoothstep(.077,.124,vCampus.y));
    `).replace('#include <normal_fragment_maps>',`
      float cracks=1.-smoothstep(.012,.035+fwidth(patchBank),abs(patchBank+.021*grit.g-.158));
      float mineralHeight=(grit.r*1.18-.16*cracks)*bumpScale;
      diffuseColor.rgb*=1.-.26*cracks;
      normal=perturbNormalArb(-vViewPosition,normal,vec2(dFdx(mineralHeight),dFdy(mineralHeight)),faceDirection);
    `).replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor=mix(.92,.34,max(wetness*.71,wick))+.057*(grit.r-.5);
    `).replace('#include <opaque_fragment>',`
      outgoingLight*=1.-.5*socketShade-.18*baseShade-.34*crevice;
      outgoingLight*=1.-.76*pebbleAO;
      #include <opaque_fragment>
    `)
  }
  m.customProgramCacheKey=()=>'east-bank-minerals'
  return m
}
function marsh(fx:Effects){
  const m=fx.prepare(new T.MeshStandardMaterial({vertexColors:true,roughness:.79,side:T.DoubleSide}))
  const prepare=m.onBeforeCompile.bind(m)
  m.onBeforeCompile=(shader,renderer)=>{
    prepare(shader,renderer)
    shader.vertexShader='uniform float clockSec,wind,ice; varying vec2 leafLine;\n'+shader.vertexShader
      .replace('#include <begin_vertex>',`
        #include <begin_vertex>
        leafLine=uv;
        float rootFree=max(0.,position.y-.015);
        float reedPulse=sin(clockSec*1.38+dot(position.xz,vec2(.18,.29)));
        float reedFlex=sin(clockSec*3.8+position.z*3.1+position.x*4.-rootFree*1.74);
        float bend=wind*(.077*reedPulse+.022*reedFlex)*rootFree*rootFree*(1.-ice*.38);
        transformed.xz+=vec2(.89,.45)*bend;
        transformed.y-=.5*bend*bend;
      `)
    shader.fragmentShader='varying vec2 leafLine;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`
        #include <map_fragment>
        float striation=abs(leafLine.x);
        float aaLeaf=max(.002,fwidth(leafLine.x));
        float midrib=1.-smoothstep(.0,.09+aaLeaf,striation);
        float vein=sin(leafLine.x*26.+leafLine.y*3.);
        if(striation>1.5){
          float bract=hash21(floor(vec2(vCampus.y*260.,(vCampus.x+vCampus.z)*314.)));
          diffuseColor.rgb*=.68+.62*bract;
        }else{
          diffuseColor.rgb*=1.+(.21*midrib+.065*vein)*(1.-smoothstep(.03,.35,aaLeaf));
        }
        diffuseColor.rgb*=.42+.58*smoothstep(.015,.26,vCampus.y);
      `).replace('#include <opaque_fragment>',`
        float sunBleed=max(0.,-dot(normal,mat3(viewMatrix)*sunDir));
        outgoingLight+=diffuseColor.rgb*sunBleed*daylight*(1.-clouds)*.43;
        #include <opaque_fragment>
      `)
  }
  m.customProgramCacheKey=()=>'east-bank-rushes'
  return m
}

export function shoreline(root:T.Object3D,fx:Effects){
  removeEastBank(root)
  guardrail(root,fx)
  const contact=contactAtlas()
  fx.u.shoreMap.value=contact.map
  const r=random(921),rockMat=granite(fx),leafMat=marsh(fx)
  // The scene material owns the atlas for disposal alongside its bump map.
  Object.assign(rockMat,{shoreMap:contact.map})
  const stones=[0x887d6b,0x716f69,0x534f4a,0xb0a48e,0x777775,0x948673]
  const seedLeaf=[0x839344,0x839141,0x56712f,0x757d39,0x829345,0xaa8b47]
  // Split into cullable stretches, with one indexed draw per material in
  // each. Stay inside the east bank's existing collision envelope.
  for(let section=0;section<3;section++){
    const from=-19.35+section*57,to=from+57
    const stretches=[new Strip(),new Strip(),new Strip()],beds=stretches.map(()=>new Strip())
    const bed=(z:number)=>beds[Math.min(2,Math.floor((z-from)/19))]
    function boulder(x:number,z:number,w:number,d:number,h:number,small=false){
      contact.add(x,z,w*.85,d*.82,0)
      const rocks=stretches[Math.min(2,Math.floor((z-from)/19))]
      const pebble=small&&x> -61.4
      if(pebble)contact.add(x,z,w*.76,d*.75,2)
      const controls=small?6:10,n=controls*4,base=rocks.position.length/3
      const c=new T.Color(stones[Math.floor(r()*stones.length)])
      const phase=tau*r(),tilt=r()*.32-.16,pitch=r()*.22-.11,twist=r()*.31-.155
      const corners=Array.from({length:controls},(_,i)=>{
        const a=phase+(i+.2*r())*tau/controls
        return [a,.83+.21*r(),.91+.15*r()]
      })
      // Sample the rounded outline in polar space. A shared quadratic
      // spline across successive shoulders keeps the crown free of folds.
      const outline=Array.from({length:n},(_,i)=>{
        if(pebble){
          const a=i*tau/n,u=cos(a),v=sin(a)
          const rho=.955+.057*cos(3*a+phase)+.041*sin(2*a+phase)
          return [u*rho,v*rho,1+.058*sin(3*a-phase)]
        }
        // Periodic quadratic B-spline. Adjacent sectors share a tangent
        // and the two angular endpoints meet across the 2π wrap.
        const k=i>>2,a=corners[(k+controls-1)%controls],b=corners[k],c=corners[(k+1)%controls]
        const t=i%4/4
        const blend=(j:number)=>.5*(1-t)**2*(a[j]-(j===0&&k===0?tau:0))+
          (.5+t-t*t)*b[j]+.5*t*t*(c[j]+(j===0&&k===controls-1?tau:0))
        const angle=blend(0)
        const u=cos(angle),v=sin(angle),radius=blend(1)/Math.pow(u**4+v**4,.225)
        return [u*radius,v*radius,blend(2)]
      })
      // Tuck the underside below the gravel, then roll the lower flank
      // outward before returning to a shallow crown.
      const rings=pebble?[[.018,.48],[.18,.81],[.42,1],[.76,.86],[.955,.48]]:
        small?[[-.06,.94],[.64,.91],[.936,.54]]:[[-.11,.94],[.32,1],[.73,.886],[.939,.65],[1,.34]]
      const details=Array.from({length:small?3:5},()=>Array.from({length:controls},()=>[.984+.032*r(),.965+.07*r()]))
      for(const [j,[t,b]] of rings.entries()){
        const detail=details[pebble?j>>1:j]
        for(let i=0;i<n;i++){
          const [u,v,chip]=outline[i]
          const a=detail[i>>2],next=detail[((i+2)>>2)%controls]
          const facet=b*(a[0]+next[0])*.5
          const px=x+w*(u*facet+twist*t)
          const pz=z+d*(v*facet+.14*t*u)
          const py=j===0?t:(pebble?.051+(h-.051)*t:h*t)*(1+facet*(chip-1+tilt*v+pitch*u))
          const tone=pebble?[.19,.33,.68,.92,1][j]:.54+.46*max(0,t)
          rocks.v(px,py,pz,c,tone*(a[1]+next[1])*.5,(px+.67*py)*1.61,(pz+1.26*py)*1.61)
        }
        if(j)rocks.join(base+(j-1)*n,base+j*n,n)
      }
      const centre=rocks.position.length/3
      rocks.v(x+twist*w,h*1.03,z,c,1.05,(x+twist*w+.67*h)*1.61,(z+1.26*h)*1.61)
      const step=small?6:8
      for(let j=2;j<rings.length;j+=2)rocks.join(base+(j-2)*n,base+j*n,n,step)
      for(let i=0;i<n;i+=step)rocks.distant.push(centre,centre-n+(i+step)%n,centre-n+i)
      for(let i=0;i<n;i++)rocks.indices.push(centre,centre-n+(i+1)%n,centre-n+i)
    }
    function leaf(x:number,z:number,height:number,reach:number,angle:number){
      const rushes=bed(z)
      const c=new T.Color(seedLeaf[Math.floor(r()*seedLeaf.length)])
      const width=.009+.016*r(),twist=r()*1.7-.85,curl=.85+1.6*r(),base=rushes.position.length/3
      const segments=curl>1.6?12:8
      for(let j=0;j<=segments;j++){
        const t=j/segments,a=angle+t*twist,span=width*(1-t*t*.97)
        const u=sin(angle)*(t*.15+t*t*.85)*reach
        const v=cos(angle)*(t*.15+t*t*.85)*reach
        for(const sign of [-1,0,1]){
          const ridge=sign===0?span*.24:0
          const y=-.044+height*sin(t*curl)/curl
          rushes.v(x+u+sign*span*cos(a)+ridge*sin(a),y,z+v-sign*span*sin(a)+ridge*cos(a),
            c,(.33+t*.78)*(sign===1?.79:1),sign,t)
        }
        const k=base+3*j
        if(j===segments/2||j===segments){
          const a=j===segments/2?base:base+3*segments/2
          rushes.distant.push(a,k,a+2,a+2,k,k+2)
        }
        if(j)for(let i=k;i<k+2;i++)rushes.indices.push(i-3,i,i-2,i-2,i,i+1)
      }
    }
    function cattail(x:number,z:number,height:number){
      const rushes=bed(z)
      const lean=.04+r()*.12,base=rushes.position.length/3
      const sample=random(Math.floor((z+23)*19913))
      const length=.105+.117*sample(),girth=.016+.012*sample(),tail=.016+.067*sample()
      const arch=.19*sample()-.095,drift=.145*sample()-.072
      const green=new T.Color(0x717637),brown=new T.Color(0x593019).lerp(new T.Color(0xa06431),sample())
      const rings=[[-.04,.009],[height,.006],[height+.012,girth],[height+length*.86,girth*(.71+.33*sample())],
        [height+length,.004],[height+length+tail,.001]]
      for(const [j,[y,width]] of rings.entries()){
        for(let k=0;k<6;k++){
          const a=k*tau/6
          const radius=width*(.95+.1*sample())
          rushes.v(x+radius*cos(a)+arch*y*y,y,z+radius*sin(a)+(lean+drift)*y*y,j<2?green:brown,.82+.34*r(),2,0)
        }
        if(j){
          rushes.join(base+6*(j-1),base+6*j,6)
          rushes.join(base+6*(j-1),base+6*j,6,2)
        }
      }
    }
    // The original water plane ends 60 cm before the paved edge. A
    // sloping gravel sill supports the railing and submerges under the rocks.
    const gravel=new T.Color(0x625d4d)
    const bands=39
    for(const [part,rocks] of stretches.entries())for(let i=0;i<=bands;i++){
      const z=from+19*(part+i/bands)
      const shape=sin(z*1.79)*.041+sin(z*7.48)*.019
      const k=rocks.position.length/3
      for(const [x,y] of [[-60.39,.026],[-60.58,.071],[-60.86,.077],[-61.14+shape,.074+shape*.32],[-61.64+shape,-.085]])
        rocks.v(x,y,z,gravel,.72+.23*sin(3.52*z+x),x,z)
      if(i)for(let j=k;j<k+4;j++)rocks.indices.push(j-5,j-4,j,j,j-4,j+1)
      if(i>0&&i%3===0)rocks.distant.push(k-15,k-12,k,k,k-12,k+3,k-12,k-11,k+3,k+3,k-11,k+4)
    }
    for(let z=from;z<to;){
      const d=.33+.39*r()
      boulder(-61.51-.12*r(),z,.32+.14*r(),d,.19+.34*r())
      z+=d*1.64
    }
    for(let z=from;z<to;z+=.25+.33*r()){
      const x=-62.02-.11*r()
      boulder(x,z,.11+.16*r(),.13+.17*r(),.058+.16*r(),true)
      // Keep the smaller foreground row outside the boulder shoulders.
      boulder(-61.05-.154*r(),z+.2,.11+.06*r(),.14+.19*r(),.082+.148*r(),true)
    }
    for(let z=from+.86;z<to-.56;z+=1.3+4.4*r()){
      const density=1+Math.floor(r()*4)
      for(let patch=0;patch<density;patch++){
        const rootX=-62.25-.22*r(),rootZ=z+.29*patch
        contact.add(rootX,rootZ,.077,.11,1)
        const height=.58+r()*.77
        for(let i=0;i<13;i++)leaf(rootX+r()*.094-.047,rootZ+r()*.16-.08,height*(.55+.56*r()),.08+r()*.295,i*2.39996+r()*.31)
        if(r()<.68)cattail(rootX,rootZ,.62+.53*r())
      }
    }
    for(const rocks of stretches)rocks.finish(root,rockMat,'湖岸块石与砾石',0)
    for(const rushes of beds)if(rushes.indices.length)rushes.finish(root,leafMat,'香蒲与水生莎草',.23)
  }
}

// R and G track waterline stones and roots. B uses a separate, narrower
// projection to resolve the few centimetres of shadow under each pebble.
// One filtered lookup in the lake pass, no per-frame geometry uploads.
function contactAtlas(){
  const w=96,h=4096,bytes=new Uint8Array(w*h*4)
  const map=new T.DataTexture(bytes,w,h,T.RGBAFormat)
  map.minFilter=map.magFilter=T.LinearFilter;map.needsUpdate=true
  function add(x:number,z:number,rx:number,rz:number,channel:number){
    const span=channel===2?1.2:3.2,fade=channel===2?.09:.51
    const u=((channel===2?-60.4:-61)-x)*w/span,v=(z+20.5)*h/173
    const du=(rx+fade)*w/span,dv=(rz+fade)*h/173
    for(let j=max(0,Math.floor(v-dv));j<Math.min(h,v+dv);j++){
      for(let i=max(0,Math.floor(u-du));i<Math.min(w,u+du);i++){
        const a=(i+.5-u)*span/w,b=(j+.5-v)*173/h
        const dist=(Math.sqrt(a*a/(rx*rx)+b*b/(rz*rz))-1)*Math.min(rx,rz)
        const k=(i+j*w)*4+channel
        bytes[k]=max(bytes[k],Math.min(255,255*(1-dist/fade)))
      }
    }
  }
  return {map,add}
}

function guardrail(root:T.Object3D,fx:Effects){
  const stone=0xb8b2a1,edge=0xd3cbb5,gasket=0x353736,metal=0x717e7f,bronze=0xa18358
  const mat=fx.prepare(new T.MeshStandardMaterial({vertexColors:true,roughness:.69}))
  const prepare=mat.onBeforeCompile.bind(mat)
  mat.onBeforeCompile=(s,renderer)=>{
    prepare(s,renderer)
    s.vertexShader='varying float alloy;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      alloy=uv.x;
    `)
    s.fragmentShader='varying float alloy;\n'+s.fragmentShader
      .replace('#include <map_fragment>',`
        #include <map_fragment>
        vec2 qRail=vec2(vCampus.z+vCampus.x*.61,vCampus.y-vCampus.x*.84);
        float fleck=breeze(qRail*117.)*(1.-smoothstep(.003,.016,length(fwidth(qRail))));
        float stain=breeze(qRail*vec2(31.,5.))+.52*breeze(qRail*8.);
        float footing=1.-smoothstep(.081,.25,vCampus.y+.044*stain);
        float toe=1.-smoothstep(.079,.102,vCampus.y+.006*stain);
        float jointZ=abs(mod(vCampus.z+20.4,2.8)-1.4);
        float socketY=min(abs(vCampus.y-.45),abs(vCampus.y-.81));
        float collar=1.-smoothstep(.047,.086,length(vec2(vCampus.x+60.8,socketY)));
        float unitTone=hash21(vec2(floor((vCampus.z+20.4)/2.8),.53))-.5;
        float wear=breeze(vec2(vCampus.z*3.4,13.*vCampus.y))+.47*stain;
        float polish=smoothstep(-.17,.32,wear+.22*unitTone)*smoothstep(.13,.32,jointZ);
        diffuseColor.rgb*=1.+mix(.33,.12,alloy)*stain+mix(.41,.14,alloy)*fleck+.126*(1.-alloy)*unitTone;
        diffuseColor.rgb*=1.-.47*footing-.34*toe;
        diffuseColor.rgb*=1.-.43*collar*(1.-smoothstep(.107,.18,jointZ))*(1.-alloy);
      `)
      .replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        roughnessFactor=mix(.86,mix(.61,.31,polish),alloy)+.11*fleck-wetness*.1;
      `)
      .replace('#include <metalnessmap_fragment>',`
        #include <metalnessmap_fragment>
        metalnessFactor=(.48+.23*polish)*alloy;
      `)
      .replace('#include <opaque_fragment>',`
        // The polished and oxidised sections keep different amounts of
        // direct and reflected light along each length of brushed metal.
        outgoingLight-=(reflectedLight.directSpecular+reflectedLight.indirectSpecular)
          *alloy*(1.-polish)*.54;
        outgoingLight*=1.-.48*toe;
        #include <opaque_fragment>
      `)
  }
  mat.customProgramCacheKey=()=>'promenade-rail'
  // The profile is revolved around the shaft or the bearing axis. Paired
  // rings retain the chamfer highlights at the coping and each socket lip.
  const post=new Strip(),bar=new Strip()
  function profile(strip:Strip,n:number,points:number[][],height?:number){
    const base=strip.position.length/3
    const farRings=height===undefined?[0,2,6,7,13,17,18]:[0,5,10,11,16,21]
    let previous=-1
    for(const [j,[along,radius,hex,tone=1]] of points.entries()){
      const c=new T.Color(hex),steel=hex===metal||hex===bronze||hex===gasket?1:0
      for(let k=0;k<n;k++){
        const u=cos(k*tau/n)*radius,v=sin(k*tau/n)*radius
        strip.v(u,height===undefined?along:height-v,height===undefined?v:along,c,tone,steel,0)
      }
      if(j)strip.join(base+(j-1)*n,base+j*n,n)
      if(farRings.includes(j)){
        if(previous>=0)strip.join(previous,base+j*n,n,height===undefined?3:2)
        previous=base+j*n
      }
    }
  }
  profile(post,24,[
    [.028,.14,stone,.36],[.089,.138,stone,.48],[.126,.124,stone,.86],[.14,.109,edge],
    [.142,.099,stone,.54],[.157,.098,stone,.66],[.167,.102,stone],
    [.875,.101,stone],[.881,.1,stone,.75],[.885,.097,gasket],[.895,.097,gasket],
    [.898,.117,bronze],[.908,.119,bronze],[.915,.123,stone],[.936,.123,stone],
    [.946,.116,edge],[.965,.088,edge],[.975,.051,stone],[.979,.001,stone]
  ])
  for(const y of [.45,.81]){
    const radius=y>.7?.038:.028
    const collar=[
      [.061,.052,gasket],[.107,.053,metal,.68],[.111,.052,metal],[.115,.047,metal],
      [.116,radius+.006,metal],[.151,radius+.006,metal],[.155,radius+.004,bronze],
      [.158,radius+.002,gasket],[.16,radius,gasket]
    ]
    profile(bar,16,[...collar,[.171,radius,metal,.68],[.19,radius,metal],
      [2.61,radius,metal],[2.629,radius,metal,.68],...collar.slice().reverse().map(([z,...p])=>[2.8-z,...p])],y)
  }
  function repeat(strip:Strip,count:number,name:string){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(strip.position,3))
    g.setAttribute('color',new T.Float32BufferAttribute(strip.color,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(strip.uv,2))
    g.setIndex(strip.indices);g.computeVertexNormals()
    const distant=new T.BufferGeometry(),pose=new T.Matrix4()
    for(const [key,attribute] of Object.entries(g.attributes))distant.setAttribute(key,attribute)
    distant.setIndex(strip.distant)
    // Keep adjacent posts and sleeves on the same LOD. The shared profiles
    // cost two index buffers regardless of the length of the promenade.
    for(let start=0;start<count;start+=8){
      const lod=new T.LOD(),length=Math.min(8,count-start)
      lod.position.set(-60.8,0,-19+2.8*(start+3.5))
      for(const geo of [g,distant]){
        const mesh=new T.InstancedMesh(geo,mat,length)
        for(let i=0;i<length;i++)mesh.setMatrixAt(i,pose.makeTranslation(0,0,2.8*(i-3.5)))
        mesh.name=name;mesh.receiveShadow=true;mesh.castShadow=true
        lod.addLevel(mesh,geo===g?0:22,.12)
      }
      root.add(lod)
    }
  }
  repeat(post,62,'湖畔立柱与压顶')
  repeat(bar,61,'湖畔扶手、衬套与承口')
}
