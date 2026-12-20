import * as T from 'three'
import {glazing,glazingUniforms} from './windowReflection'
import {textureURL} from './resources'
import {filterSprays} from './botany'

const {sin,cos,PI,abs,min,max}=Math
const tau=PI*2
const clamp=(x:number)=>min(1,max(0,x))

// A local light probe. Intersect each ray with the ceiling, banks of
// windows and floor to capture the different diffuse tints and bright strips.
// Three prefilters this once for the different roughnesses of the surfaces.
function lightProbe(library:boolean){
  const w=512,h=256,data=new Uint16Array(w*h*4)
  const half=T.DataUtils.toHalfFloat
  for(let j=0;j<h;j++){
    const phi=PI*((j+.5)/h-.5),dy=sin(phi),horizontal=cos(phi)
    for(let i=0;i<w;i++){
      const a=tau*((i+.5)/w-.5),dx=horizontal*cos(a),dz=horizontal*sin(a)
      const tx=6/abs(dx),ty=(dy>0?2.58:1.22)/abs(dy),tz=8/abs(dz)
      const t=min(tx,ty,tz),x=dx*t,y=dy*t+1.22,z=dz*t
      let r=.29,g=.26,b=.22
      if(t===ty){
        if(y>1){
          const bar=library
            ?abs((abs(x)+.9)%2.4-1.2)<.26&&abs((z+9)/2.4%1-.5)<.23
            :abs((x+9)%3.6-1.8)<.7&&abs((z+14.4)%3.6-1.8)<.11
          const bulb=bar?(library?3.7:6.3):.36
          r=bulb;g=bulb*(bar?.82:.96);b=bulb*(bar?.61:.96)
        }else{
          const bounce=x<0?.32:.19
          r=bounce;g=bounce*.83;b=bounce*.67
        }
      }else if(y>.88&&y<3.31&&(
        (t===tx&&(library?z<0:x<0))||(library&&t===tz&&z<0&&abs(x)>2.22)
      )){
        const u=abs(t===tx?z:x)
        const post=abs((u+.04)%(library?1.6:1))<.08||abs(y-2.81)<.04
        const sky=post?.2:y>1.92?3.25:1.38
        r=sky*.63;g=sky*.87;b=sky*1.15
      }else if(library||z<0){
        r=.17;g=.15;b=.11
      }
      const k=4*(j*w+i)
      data[k]=half(r);data[k+1]=half(g);data[k+2]=half(b);data[k+3]=half(1)
    }
  }
  const tex=new T.DataTexture(data,w,h,T.RGBAFormat,T.HalfFloatType)
  tex.name='窗光与灯排 · 半浮点粗糙度卷积光照探针'
  tex.mapping=T.EquirectangularReflectionMapping
  tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true
  return tex
}

function texture(pixels:Uint8Array,w:number,h:number){
  const map=new T.DataTexture(pixels,w,h)
  map.anisotropy=6;map.wrapS=map.wrapT=T.RepeatWrapping
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter
  map.generateMipmaps=true;map.needsUpdate=true
  return map
}

// Tileable, quarter-sawn veneer with narrow open pores and varying ring
// spacing. The relief is derived from the same grain as the colour.
function finishes(){
  let seed=2349
  const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
  const w=768,h=384
  const oak=new Uint8Array(w*h*4),heights=new Float32Array(w*h)
  const fibres=new Float32Array(256*256)
  for(let i=0;i<fibres.length;i++)fibres[i]=rand()-.5
  function noise(u:number,v:number,cols:number,rows:number){
    const x=u*cols,y=v*rows,a=Math.floor(x),b=Math.floor(y)
    const i0=a&(cols-1),i1=(a+1)&(cols-1)
    const j0=(b&(rows-1))*256,j1=((b+1)&(rows-1))*256
    const sx=x-a,sy=y-b
    return (fibres[j0+i0]*(1-sx)+fibres[j0+i1]*sx)*(1-sy)+(fibres[j1+i0]*(1-sx)+fibres[j1+i1]*sx)*sy
  }
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const u=i/w,v=j/h
    const offset=.006*sin(tau*(u+v))+.009*sin(tau*(u-2*v))+.0015*cos(tau*(3*u+5*v))
    const bend=v+offset+.006*noise(u,v,4,8)
    const rings=sin(tau*(bend*46+.42*noise(u,bend,4,16)))
    const earlywood=max(0,rings)**6,grain=noise(u,bend,8,256)
    const medulla=noise(u,bend,64,256)
    const pore=max(0,medulla-.15)*max(0,grain+.52)
    const knots=noise(u,bend,4,32)*.79+noise(u,v,2,4)*.44
    const detail=rand()-.5
    const tone=knots*27+grain*35+detail*9-9*earlywood-93*pore+4*rings
    const k=j*w+i
    oak[k*4]=min(251,211+tone*.92);oak[k*4+1]=min(248,166+tone*1.09)
    oak[k*4+2]=min(245,114+tone*.92);oak[k*4+3]=255
    heights[k]=grain*.08+detail*.03-.14*pore-.04*earlywood
  }
  function relief(values:Float32Array,w:number,h:number){
    const normal=new Uint8Array(w*h*4)
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const i=w*y+x
      const dx=values[y*w+(x-1+w)%w]-values[y*w+(x+1)%w]
      const dy=values[(y-1+h)%h*w+x]-values[(y+1)%h*w+x]
      normal[i*4]=127.5+127*dx;normal[i*4+1]=127.5+127*dy
      normal[i*4+2]=255;normal[i*4+3]=255
    }
    return normal
  }
  const weave=new Uint8Array(256*256*4),yarn=new Float32Array(256*256)
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){
    const i=y*256+x,k=(x+y*3)%8
    const n=.56*sin(tau*x/4)+.39*cos(tau*y/4)+(k<4?.36:-.42)+.84*(rand()-.5)
    weave[i*4]=weave[i*4+1]=weave[i*4+2]=min(255,232+21*n);weave[i*4+3]=255
    yarn[i]=n*.138
  }
  return {oak,grain:relief(heights,w,h),w,h,weave,warp:relief(yarn,256,256)}
}
let surfaces:ReturnType<typeof finishes>|undefined

type Kind='plaster'|'plain'|'wood'|'fabric'|'tile'|'bindings'|'polymer'
function daylight(m:T.MeshStandardMaterial,library:boolean,kind:Kind='plain'){
  // Floor and wall junctions, desk undersides and cabinet reveals lose
  // indirect light. Maintain that gradient in world space as the view moves.
  m.customProgramCacheKey=()=>'interior-v2-'+kind+'-'+library
  const grain=kind==='wood'||kind==='fabric'||kind==='plaster'
  m.onBeforeCompile=s=>{
    const varying='varying vec3 roomPoint;\n'+(kind==='wood'?'varying vec2 edgeWear;\n':kind==='polymer'?'varying vec3 mould;\n':'')
    s.vertexShader=varying+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec4 localP = vec4(position,1.);
      #ifdef USE_INSTANCING
        localP = instanceMatrix * localP;
        ${kind==='polymer'?`
          vec2 chairOrigin=instanceMatrix[3].xz;
          mould=vec3(position.xy,fract(sin(dot(chairOrigin,vec2(9.85,5.16)))*763.));
          vRoughnessMapUv=(abs(normal.y)>.7?position.xz:position.xy)*1.83+chairOrigin*.6;
        `:''}
        ${grain?`
          vec3 sizes=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
          vec3 p=position*sizes;
          vec2 grainUV=abs(normal.y)>.7?p.xz:(abs(normal.z)>.7?p.xy:p.zy);
          if(sizes.y>max(sizes.x,sizes.z))grainUV=grainUV.yx;
          ${kind==='wood'?`
            float boardSeed=fract(sin(dot(instanceMatrix[3].xyz,vec3(.521,3.43,1.73)))*511.);
            float skew=(boardSeed-.5)*.144;
            grainUV=vec2(grainUV.x-skew*grainUV.y,grainUV.y+skew*grainUV.x)*(.84+.32*boardSeed);
            float nearEdge=1.-max(max(abs(normal.x),abs(normal.y)),abs(normal.z));
            edgeWear=vec2(smoothstep(.005,.22,nearEdge),boardSeed);
          `:''}
          ${kind==='fabric'&&!library?'grainUV=uv*vec2(1.02,2.77);':''}
          vMapUv=grainUV*${kind==='wood'?'vec2(.69,1.38)':kind==='plaster'?'vec2(.27)':'vec2(4.15)'}+instanceMatrix[3].xz*vec2(.36,.63)+instanceMatrix[3].y;
          vNormalMapUv=vMapUv;
          #ifdef USE_ROUGHNESSMAP
            vRoughnessMapUv=vMapUv;
          #endif
        `:''}
      #endif
      roomPoint=(modelMatrix*localP).xyz;
    `)
    if(kind==='polymer'){
      s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        // Skin contact with the handhold polishes a narrow crescent.
        float gripDistance=length(vec2(max(0.,abs(mould.x)-.092),mould.y-.081));
        float polish=1.-smoothstep(.019,.064,gripDistance);
        float scuff=smoothstep(.59,.78,roughnessFactor);
        roughnessFactor=clamp(roughnessFactor+.31*(mould.z-.5)-.18*polish,.25,.91);
        diffuseColor.rgb+=vec3(.068,.074,.081)*scuff;
      `)
    }
    if(kind==='wood'){
      s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        // A satin finish keeps the pores visible under grazing sunlight.
        vec2 wearUV=vMapUv*vec2(2.17,5.31)+edgeWear.y;
        float scratch=texture2D(map,wearUV).g;
        float rub=sin(27.*vMapUv.x+edgeWear.y*51.)*.087+edgeWear.y*.155;
        float worn=edgeWear.x*smoothstep(.39,.64,scratch+rub);
        roughnessFactor=clamp(.221+roughnessFactor*.46+.135*edgeWear.y+.12*scratch+.21*worn,.29,.88);
        diffuseColor.rgb*=1.-edgeWear.x*(.18+.18*edgeWear.y);
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.18+vec3(.17,.15,.108),worn*.78);
      `)
    }
    s.fragmentShader=varying+s.fragmentShader.replace('#include <aomap_fragment>',`
      #include <aomap_fragment>
      vec3 qRoom=roomPoint;
      vec2 roomDist=vec2(6.,8.)-abs(qRoom.xz);
      float roomCeiling=3.80-qRoom.y;
      float edgeX=1.-smoothstep(-.01,.48,roomDist.x);
      float edgeZ=1.-smoothstep(-.01,.48,roomDist.y);
      float edgeY=1.-smoothstep(-.01,.52,min(qRoom.y,roomCeiling));
      float roomAO=1.-.27*max(edgeX*edgeZ,max(edgeX,edgeZ)*edgeY);
      float daylightGain=${library?'1.14-.36*smoothstep(-4.2,5.8,qRoom.z)':'1.20-.52*smoothstep(-5.7,6.,qRoom.x)'};
      ${kind==='bindings'?`
        // The top of each spine sits below the next shelf.
        float shelfV=fract((qRoom.y-.126)/.322);
        float lip=1.-smoothstep(.50,.997,shelfV);
        float shelfShadow=.39+.61*smoothstep(.008,.24,shelfV)*lip;
        float stackMask=1.-smoothstep(2.02,2.11,qRoom.y);
        stackMask*=step(.67,qRoom.z)*step(qRoom.z,5.07);
        stackMask*=max(step(5.51,abs(qRoom.x)),1.-smoothstep(.32,.39,abs(abs(qRoom.x)-2.27)));
        float shadeSpine=mix(1.,shelfShadow,stackMask);
        roomAO*=shadeSpine;
        reflectedLight.directDiffuse*=shadeSpine;
        totalEmissiveRadiance*=shadeSpine*.65;
      `:''}
      ${kind==='tile'?'roomAO*=.98;':'roomAO*=.72+.28*smoothstep(.02,.69,qRoom.y);'}
      float windowFill=${library?
        '1.-smoothstep(-5.0,.8,qRoom.z)':'1.-smoothstep(-5.7,3.8,qRoom.x)'};
      vec3 bounced=roomAO*daylightGain*mix(vec3(1.06,.965,.86),vec3(.83,.99,1.16),windowFill);
      ${kind==='fabric'&&!library?`
        // Fold ridges facing the room transmit more light from the window.
        vec3 clothNormal=inverseTransformDirection(normal,viewMatrix);
        float ridge=abs(clothNormal.x);
        float inOpening=smoothstep(.84,1.24,roomPoint.y)*(1.-smoothstep(3.18,3.48,roomPoint.y));
        reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.33,.46,.54)*(.26+.74*ridge)*inOpening;
      `:''}
      ${kind==='plaster'?`
        // Cool white ceiling panels reflect the luminaires above the desks.
        bounced*=mix(vec3(1.),vec3(1.08,1.39,1.88),smoothstep(3.76,3.8,qRoom.y));
      `:''}
      ${library?`
        float underDesk=(1.-smoothstep(1.42,1.62,abs(abs(qRoom.x)-2.96)))*
          (1.-smoothstep(.39,.60,abs(abs(qRoom.z+3.94)-1.62)))*(1.-smoothstep(.33,.74,qRoom.y));
        bounced*=1.-.46*underDesk;
        reflectedLight.directDiffuse*=1.-.21*underDesk;
      `:''}
      reflectedLight.indirectDiffuse*=bounced;
      reflectedLight.indirectSpecular*=min(bounced,vec3(1.));
      ${library&&(kind==='wood'||kind==='bindings')?`
        // Eight brass reading lamps share the same cut-off and aperture.
        // Project their pools onto the actual desktop, not overlay planes.
        vec2 lampDist=abs(abs(qRoom.xz-vec2(0.,-4.07))-vec2(3.438,1.62));
        lampDist.x=abs(lampDist.x-.84);
        float lobe=dot(lampDist,lampDist)*10.4;
        float desk=1.-smoothstep(.004,.028,abs(qRoom.y-.745));
        desk*=1.-smoothstep(-1.65,-1.44,qRoom.z);
        vec2 lampBase=vec2(lampDist.x,abs(abs(qRoom.z+4.184)-1.62));
        float foot=smoothstep(.071,.113,length(lampBase));
        reflectedLight.indirectDiffuse*=mix(1.,foot,desk*.73);
        reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(1.03,.54,.19)*
          (desk*foot/(1.+lobe*lobe));
        // Warm strip lights under each shelf lip. Restrict the falloff to
        // the six bays, so the effect cannot follow the camera or player.
        float bookEdge=abs(abs(qRoom.x)-2.27);
        float bay=1.-smoothstep(1.015,1.065,abs(abs(qRoom.z-2.875)-1.125));
        bay*=max(1.-smoothstep(.30,.39,bookEdge),smoothstep(5.53,5.64,abs(qRoom.x)));
        bay*=smoothstep(.125,.2,qRoom.y)*(1.-smoothstep(2.03,2.08,qRoom.y));
        float heightBelow=(1.-fract((qRoom.y-.126)/.322));
        reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.31,.15,.06)*bay*exp(-5.1*heightBelow);
      `:''}
      ${!library&&kind==='wood'?`
        // Narrow spill from the projector on the front lectern.
        vec3 pool=qRoom-vec3(-3.31,1.,-5.8);
        reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.11,.21,.37)*exp(-dot(pool,pool)*.77);
      `:''}
    `)
  }
  return m
}

// A cambered blade with a tapered tip and centre vein. Vertex colour
// darkens the base and lifts the midrib without a second mesh.
function leafBlade(){
  const g=new T.PlaneGeometry(1,1,4,8),p=g.attributes.position
  const color=[]
  for(let i=0;i<p.count;i++){
    const u=p.getX(i)*2,v=p.getY(i)+.5,curve=sin(v*PI)
    const w=.012+.5*curve**.66
    const value=.69+.42*v+(u===0?.15:-.07*abs(u))
    p.setXYZ(i,u*w+.036*sin(v*PI*2),v-.5,.077*curve-.075*abs(u)*curve+.14*v*v*v)
    color.push(value*(.84+v*.24),value,value*.91)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(color,3))
  g.computeVertexNormals()
  return g
}
export function interiorMaterials(scene:T.Scene,library:boolean){
  const data=surfaces??=finishes()
  const woodMap=texture(data.oak,data.w,data.h),normal=texture(data.grain,data.w,data.h)
  const cloth=texture(data.weave,256,256),warp=texture(data.warp,256,256)
  woodMap.colorSpace=cloth.colorSpace=T.SRGBColorSpace
  const probe=lightProbe(library)
  scene.environment=probe;scene.environmentIntensity=library?.49:.48
  const loader=new T.TextureLoader()
  const stucco=loader.load(textureURL('wall-diffuse')),stuccoNormal=loader.load(textureURL('wall-normal'))
  stucco.colorSpace=T.SRGBColorSpace
  for(const t of [stucco,stuccoNormal]){t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4}
  const plaster=daylight(new T.MeshStandardMaterial({
    map:stucco,normalMap:stuccoNormal,normalScale:new T.Vector2(.16,.16),roughness:.87,
    color:new T.Color(1.95,2.01,2.18)
  }),library,'plaster')
  const wood=daylight(new T.MeshStandardMaterial({
    map:woodMap,normalMap:normal,normalScale:new T.Vector2(.63,.63),
    roughnessMap:woodMap,roughness:1.0,metalness:0
  }),library,'wood')
  const fabric=daylight(new T.MeshStandardMaterial({
    map:cloth,normalMap:warp,normalScale:new T.Vector2(.41,.41),roughness:.86
  }),library,'fabric')
  const leaf=new T.MeshStandardMaterial({
    side:T.DoubleSide,roughness:.56,metalness:.02,vertexColors:true
  })
  plaster.name='灰泥墙身 · 石粉法线与高粗糙度'
  wood.name='开孔橡木 · 顺纹投影、孔隙法线与清漆反射'
  fabric.name='经纬织物 · 交错纤维法线'
  leaf.name='阔叶 · 中肋和叶面双色透光'
  const blade=leafBlade()
  blade.name='卷边叶片与主脉'
  function stone(map:T.Texture){
    const m=daylight(new T.MeshStandardMaterial({map,roughness:.38,metalness:.015}),library,'tile')
    m.name='水磨石 · 低光泽釉面与哑光嵌缝'
    const compile=m.onBeforeCompile
    m.onBeforeCompile=(s,r)=>{
      compile.call(m,s,r)
      s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        vec2 tileEdge=.5-abs(fract((roomPoint.xz+vec2(${library?'0.':'6.'},8.))/.8)-.5);
        float grout=1.-smoothstep(.003,.017+fwidth(roomPoint.x)*.6,min(tileEdge.x,tileEdge.y));
        float carpet=(1.-smoothstep(.43,.65,diffuseColor.g)) * ${library?'1.':'0.'};
        roughnessFactor=clamp(.38+.24*grout+carpet*.54,.32,.94);
      `)
    }
    return m
  }
  function dispose(){
    scene.environment=null
    for(const m of [wood,fabric,leaf,plaster])m.dispose()
    for(const t of [probe,woodMap,normal,cloth,warp,stucco,stuccoNormal])t.dispose()
    blade.dispose()
  }
  return {wood,plaster,fabric,blade,leaf,stone,dispose,coat:(m:T.MeshStandardMaterial,kind:Kind='plain')=>daylight(m,library,kind)}
}

// Reuse the decoded scan buffers and texture samplers, never the outdoor
// analytics or weather material. The indoor instances own only the transforms
// and their diffuse lighting material. The campus remains the geometry owner.
export function windowTrees(scene:T.Scene,outdoor:T.Scene|undefined,library:boolean){
  const layers:T.InstancedMesh<T.BufferGeometry,T.MeshLambertMaterial>[]=[],clock={value:0}
  const rows=library?[
    [[-11,-2.4,-6,7.6],[11,-2.65,-3,8.7],[4.6,-2.4,-13,7.3],[-2.3,-2.4,-15.5,7.5]],
    [[-11.5,-2.8,.6,8.7],[10.7,-2.1,-9.3,7.1],[-6,-2.6,-11.3,6.9],[8.5,-2.5,-14.5,7.2]]
  ]:[
    [[-10.16,-3.3,-7.14,8.91],[-10.48,-3.1,2.92,8.83],[-11.7,-2.95,13.24,8.07]],
    [[-13.53,-3.25,-2.81,8.51],[-14,-3.35,8.8,7.36],[-14.3,-2.95,-13.9,6.91]]
  ]
  const tmp=new T.Object3D()
  outdoor?.traverse(o=>{
    if(!(o instanceof T.InstancedMesh)||!o.userData.roomTree)return
    const {index,leaf,node,height}=o.userData.roomTree
    const positions=rows[index]
    if(!positions||!height)return
    const surface=new T.MeshLambertMaterial({
      map:o.material.map,alphaTest:leaf?.444:0,alphaToCoverage:leaf,side:o.material.side,
      normalMap:o.material.normalMap??null,normalScale:new T.Vector2(.42,.42),
      vertexColors:!!o.geometry.getAttribute('color')
    })
    const flexible=!!o.geometry.getAttribute('_wind')
    surface.name=leaf?'窗外树冠 · 风偏与薄叶透射':'窗外树皮 · 细纹法线'
    surface.customProgramCacheKey=()=>'window-canopy-'+flexible+'-'+leaf+'-'+index
    surface.onBeforeCompile=s=>{
      s.uniforms.leafTime=clock
      const vary='varying vec3 canopyPoint;\n'
      s.vertexShader=vary+'uniform float leafTime;\n'+(flexible?'attribute vec4 _wind;\n':'')+
      s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vec3 branchP=(instanceMatrix*vec4(position,1.)).xyz;
        canopyPoint=branchP;
        ${flexible?`
          float gust=sin(dot(branchP.xz,vec2(.38,.25))+leafTime*1.31);
          float breeze=sin(branchP.y*.8+_wind.y*6.1+leafTime*2.35);
          float sway=(.067*gust+.021*breeze+.013*_wind.z*sin(leafTime*5.83+_wind.y*11.))*_wind.x*_wind.x;
          mat3 frameLeaf=mat3(instanceMatrix);
          vec3 lens=vec3(dot(frameLeaf[0],frameLeaf[0]),dot(frameLeaf[1],frameLeaf[1]),dot(frameLeaf[2],frameLeaf[2]));
          transformed+=(vec3(.73,.11,.65)*frameLeaf)*(sway/max(lens,vec3(.000001)));
        `:''}
      `)
      s.fragmentShader=vary+s.fragmentShader.replace('#include <opaque_fragment>',`
        ${leaf?`
          vec3 nLeaf=inverseTransformDirection(normal,viewMatrix);
          vec3 leafSun=normalize(vec3(-.92,.43,-.3));
          float thin=.29+.71*max(0.,-dot(nLeaf,leafSun));
          float upper=smoothstep(-1.6,4.72,canopyPoint.y);
          float dapple=.5+.5*sin(dot(canopyPoint,vec3(4.8,.86,3.2))+.51*sin(canopyPoint.y*4.));
          float layer=sin(dot(canopyPoint.xz,vec2(3.73,2.04))+canopyPoint.y*1.18);
          float expose=(.59+.34*upper+.28*dapple)*(.92+.21*layer);
          // Preserve the scanned cutout and vein pattern but mute the yellow
          // cast of the ginkgo in transmitted late-afternoon light.
          outgoingLight*=expose;
          outgoingLight+=diffuseColor.rgb*vec3(1.58,1.67,.76)*thin*expose;
          float green=dot(outgoingLight,vec3(.24,.68,.08));
          outgoingLight=mix(outgoingLight,green*vec3(.77,1.16,.63),${index?'.57':'.20'});
        `:''}
        outgoingLight=mix(outgoingLight,vec3(.51,.67,.72),smoothstep(4.,20.,length(canopyPoint-cameraPosition))*.16);
        #include <opaque_fragment>
      `)
      if(leaf&&flexible)filterSprays(s)
    }
    const canopy=new T.InstancedMesh(o.geometry,surface,positions.length)
    canopy.name=leaf?'窗外枝叶':'窗外树干'
    positions.forEach(([x,y,z,h],i)=>{
      tmp.position.set(x,y,z)
      tmp.rotation.y=i*2.01+index+.81
      const scale=h/height
      tmp.scale.set(scale*(1.07+.05*sin(z)),scale,scale*(1.06+.07*cos(x)))
      tmp.updateMatrix()
      canopy.setMatrixAt(i,tmp.matrix.multiply(node))
      const tone=new T.Color(index?0xd5c6b4:0x968778)
      if(leaf)tone.setRGB(index?.41:.94,index?.74:1.09,index?.93:1.24).multiplyScalar(library?1:1.41)
      canopy.setColorAt(i,tone.multiplyScalar(.97+.11*cos(x+z)))
    })
    // The shadow pass runs only on entry. Avoid a moving hard-edged canopy.
    canopy.castShadow=index===1
    canopy.computeBoundingSphere()
    canopy.boundingSphere!.radius+=.14
    scene.add(canopy);layers.push(canopy)
  })
  return {
    count:layers.length,
    update(time:number){clock.value=time},
    dispose(){
      for(const m of layers){scene.remove(m);m.material.dispose();m.dispose()}
      layers.length=0
    }
  }
}

// One indexed stock profile per machining pass, reused by every instance.
// Six face lands, twelve chamfers and eight mitres keep bevels in silhouette
// and in the static shadow projection without subdividing the broad faces.
export function mitredStock(name:string,bevel:number){
  const g=new T.BufferGeometry(),xyz:number[]=[],uv:number[]=[],faces:number[]=[]
  const p=(sx:number,sy:number,sz:number,land:number)=>{
    const a=.5-bevel
    return new T.Vector3(sx*(land===0?.5:a),sy*(land===1?.5:a),sz*(land===2?.5:a))
  }
  function face(...points:T.Vector3[]){
    const [a,b,c]=points
    const n=b.clone().sub(a).cross(c.clone().sub(a))
    if(n.dot(a)<0)points.reverse()
    const start=xyz.length/3
    for(const [i,q] of points.entries()){
      xyz.push(q.x,q.y,q.z)
      uv.push(i===0||i===3?0:1,i<2?0:1)
      if(i>=2)faces.push(start,start+i-1,start+i)
    }
  }
  for(let axis=0;axis<3;axis++){
    const other=(axis+1)%3,last=(axis+2)%3
    function local(s:number,u:number,v:number,land=axis){
      const signs=[0,0,0];signs[axis]=s;signs[other]=u;signs[last]=v
      return p(signs[0],signs[1],signs[2],land)
    }
    for(const s of [-1,1]){
      face(local(s,-1,-1),local(s,1,-1),local(s,1,1),local(s,-1,1))
      for(const u of [-1,1])face(local(s,u,-1),local(s,u,1),local(s,u,1,other),local(s,u,-1,other))
    }
  }
  for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1])face(p(x,y,z,0),p(x,y,z,1),p(x,y,z,2))
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(faces);g.computeVertexNormals();g.name=name
  return g
}

export function turnedPart(name:string,profile:[number,number][],steps=16){
  const shape=new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),steps)
  shape.name=name
  return shape
}

export function tagBatch(mesh:T.InstancedMesh,space:string,labels:string[]){
  // Retain the correspondence between fittings and instanceId after batching.
  const ranges:{name:string,first:number,count:number}[]=[]
  for(const [i,name] of labels.entries()){
    const last=ranges.at(-1)
    if(last?.name===name)last.count++
    else ranges.push({name,first:i,count:1})
  }
  mesh.userData.parts=ranges
  const names=[...new Set(labels)]
  const mat=Array.isArray(mesh.material)?mesh.material[0]:mesh.material
  mesh.name=[space,names.slice(0,3).join('、'),mesh.geometry.name,mat.name].filter(Boolean).join(' · ')
}

// Reflect a sightline against this room's walls and light banks. Keeping the
// finite ceiling at the height of the real fixtures gives parallax at oblique
// angles and avoids a second render of the room for every bank of windows.
export function windowGlass(library:boolean){
  const glass=new T.MeshStandardMaterial({
    color:0xc3e9f1,transparent:true,opacity:.126,roughness:.15,metalness:.26,depthWrite:false
  })
  glass.name='夹层玻璃 · 菲涅耳反射与灯带视差'
  glass.customProgramCacheKey=()=>'window-reflection-'+library
  const live=glazingUniforms()
  glazing.set(glass,live)
  glass.onBeforeCompile=s=>{
    Object.assign(s.uniforms,live)
    const varying='varying vec3 glassPosition;\n'
    s.vertexShader=varying+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec4 glazingP=vec4(position,1.);
      #ifdef USE_INSTANCING
        glazingP=instanceMatrix*glazingP;
      #endif
      glassPosition=(modelMatrix*glazingP).xyz;
    `)
    s.fragmentShader=varying+'uniform sampler2D livePane; uniform mat4 paneVP; uniform vec4 panePlane;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 nPane=inverseTransformDirection(normal,viewMatrix);
      vec3 fromEye=normalize(glassPosition-cameraPosition);
      vec3 rayPane=reflect(fromEye,nPane);
      float grazing=1.-clamp(abs(dot(fromEye,nPane)),0.,1.);
      float fresnel=.135+.54*pow(grazing,2.46);
      vec3 planeHit=vec3(sign(rayPane.x)*6.2,rayPane.y>0.?${library?'3.747':'3.455'}:0.,sign(rayPane.z)*8.15);
      vec3 planeTime=abs(planeHit-glassPosition)/max(vec3(.0001),abs(rayPane));
      planeTime=mix(vec3(100000.),planeTime,step(vec3(.0001),abs(rayPane)));
      float wallTime=min(planeTime.x,planeTime.z);
      vec3 hit=glassPosition+rayPane*min(wallTime,planeTime.y);
      float overhead=step(planeTime.y,wallTime)*step(0.,rayPane.y);
      vec3 mirror=mix(vec3(.28,.23,.17),vec3(.59,.63,.66),smoothstep(.8,2.7,hit.y));
      float wallStripe=smoothstep(.87,.88,hit.y)*(1.-smoothstep(2.87,2.95,hit.y));
      mirror*=1.-.68*wallStripe*(1.-smoothstep(1.71,1.78,abs(mod(hit.z+2.,4.)-2.)));
      ${library?`
        vec2 lampDelta=vec2(abs(abs(abs(hit.x)-3.9)-1.2),abs(mod(hit.z+.6,2.4)-1.2))-vec2(.263,.552);
      `:`
        vec2 lampDelta=vec2(abs(mod(hit.x+1.8,3.6)-1.8),abs(mod(hit.z,3.6)-1.8))-vec2(.717,.092);
        lampDelta.x=max(lampDelta.x,abs(hit.x)-4.4);
        lampDelta.y=max(lampDelta.y,abs(hit.z)-5.52);
      `}
      float lampEdge=max(lampDelta.x,lampDelta.y);
      float lampBlur=clamp(fwidth(lampEdge),.019,.11);
      float glow=overhead*(1.-smoothstep(-lampBlur,lampBlur,lampEdge));
      vec2 grid=abs(fract(hit.xz/vec2(.6,1.2)+.5)-.5);
      mirror*=1.-overhead*.17*(1.-smoothstep(.005,.042,min(grid.x,grid.y)));
      outgoingLight=mix(outgoingLight,mirror,.88)+vec3(2.84,2.51,2.16)*glow;
      diffuseColor.a=clamp(fresnel+.35*glow,.08,.72);
      if(abs(dot(panePlane,vec4(glassPosition,1.)))<.055){
        vec4 projected=paneVP*vec4(glassPosition,1.);
        vec2 tc=.5+.5*projected.xy/max(.001,projected.w);
        float margin=min(min(tc.x,tc.y),min(1.-tc.x,1.-tc.y));
        float weight=smoothstep(0.,.046,margin);
        vec3 roomLight=texture2D(livePane,clamp(tc,.002,.998)).rgb;
        outgoingLight=mix(outgoingLight,roomLight*vec3(.83,.94,1.02),weight);
        diffuseColor.a=mix(diffuseColor.a,.092+.62*pow(grazing,2.45),weight);
      }
      #include <opaque_fragment>
    `)
  }
  return glass
}
