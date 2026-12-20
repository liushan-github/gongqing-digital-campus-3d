import * as T from 'three'
import type {Effects} from './materials'

// Fill gaps in the old plane-tree avenue with younger maples and ginkgo.
// Keep the same botanical choice for scanned trunks and exposed root flares.
export function avenueSpecies(x:number,z:number,original=0){
  if(Math.abs(x)===10.8){
    const slot=(z-49)/8
    if(x<0){
      if([1,4,8,11,13].includes(slot))return 2
      if([2,6,12,15].includes(slot))return 1
    }else{
      if([3,5,9,12].includes(slot))return 2
      if([0,4,11,14].includes(slot))return 1
    }
  }
  // The outer row by the courts is more sheltered. Its narrower trees
  // leave larger windows between the two staggered rows of branches.
  if(Math.abs(x+13.2)<.54){
    if([64,94,112,124,148,154].includes(z))return 2
    if([58,76,100,130].includes(z))return 1
  }
  return original
}

// A clipped broadleaf hedge in a 5 × 1.3 × 3 m bed. A wavy hardwood
// framework supports individually curled sprays. All sixteen beds share the
// same indexed geometry; their existing per-bed orientation remains intact.
export function trimmedHedge(){
  const positions:number[]=[],colors:number[]=[],index:number[]=[]
  let state=701
  function rand(){
    state=(Math.imul(state,1664525)+1013904223)>>>0
    return state/4294967296
  }
  function vertex(x:number,y:number,z:number,l:number,warmth=0){
    positions.push(x,y,z)
    colors.push(l*(1+.65*warmth),l,l*(.95-.39*warmth))
    return positions.length/3-1
  }
  const {PI,sin,cos,abs,pow,sign}=Math
  const n=36
  const bend=(x:number)=>sign(x)*pow(abs(x),.69)
  function bough(t:number,h:number,r:number){
    const x=bend(cos(t)),z=bend(sin(t))
    const arch=.025*sin(3*t+h)+.016*sin(11*t-3*h)+.023*sin(7*t+8*h)
    const w=r*(1+.034*sin(3*t)+.035*cos(9*t+h*.81))
    return [x*w*.414,h+arch,z*w*.319]
  }
  const rings=[[-.54,.65],[-.32,.91],[-.13,.99],[.09,1.02],[.26,.94],[.345,.78],[.388,.51],[.41,.24]]
  for(let j=0;j<rings.length;j++){
    const [h,r]=rings[j]
    for(let i=0;i<n;i++){
      const [x,y,z]=bough(i*2*PI/n,h,r)
      const a=vertex(x,y,z,(.65+h*.55)*(.73+.35*rand()))
      if(!j)continue
      const b=i===n-1?a+1-n:a+1
      index.push(a,b,b-n,b-n,a-n,a)
    }
  }
  const hub=vertex(0,.417,0,.89)
  for(let i=0;i<n;i++)index.push(hub,hub-n+(i+1)%n,hub-n+i)
  for(let j=1;j<rings.length-1;j++){
    const [h,r]=rings[j], [h1,r1]=rings[j+1]
    for(let i=0;i<46;i++){
      const u=rand(),angle=2*PI*(i+rand())/46
      const [x,y,z]=bough(angle,h+(h1-h)*u,r+(r1-r)*u)
      const tint=.97+rand()*.8+h*.63
      for(let leaf=0;leaf<3;leaf++){
        const a=angle+(leaf-1)*.98+.41*rand(),dx=sin(a),dz=cos(a)
        const s=.105+.099*rand(),lift=s*(.16+.5*rand())
        const w=.022+rand()*.024,temperature=rand()
        const v=vertex(x,y-.029,z,.54*tint)
        vertex(x+(dx*w+cos(a)*.52*s)/5,y+lift*.44/1.3,z+(-dz*w+sin(a)*.52*s)/3,tint*.89,temperature)
        vertex(x+cos(a)*s/5,y+lift/1.3,z+sin(a)*s/3,tint*1.25,temperature)
        vertex(x+(-dx*w+cos(a)*.52*s)/5,y+lift*.36/1.3,z+(dz*w+sin(a)*.52*s)/3,tint,temperature)
        index.push(v,v+1,v+2,v,v+2,v+3)
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(index);g.computeVertexNormals()
  return g
}

// Applied in linear space, after direct lights and before tone mapping. The
// small-scale albedo and normals come from the original scanned surfaces.
export const botanicalLight=/* glsl */`
  #ifdef LAWN
    {
      // Sample two unrelated orientations of the dry-grass scan to break up
      // repetition. The coarser layer describes uneven irrigation and mowing.
      mat2 twist=mat2(.8,.6,-.6,.8);
      vec2 field=twist*wp.xz;
      float patchTone=texture2D(map,field*.017+vec2(.13,.75),3.6).g;
      vec3 stalks=texture2D(map,twist*field*.231,.6).rgb;
      float shade=smoothstep(.142,.317,patchTone*.69+stalks.g*.255);
      float growth=.82+.24*shade+.10*clamp((stalks.r-.18)*3.,0.,1.);
      vec3 pigment=mix(vec3(.246,.474,.348),vec3(.379,.623,.33),shade);
      // A second oblique crop replaces half of the tiled albedo signal
      // without changing the normal/roughness response to rain or sunlight.
      vec3 turf=mix(diffuseColor.rgb,stalks,.43+.16*shade);
      pigment*=clamp(turf/max(diffuseColor.rgb,vec3(.028)),vec3(.53),vec3(1.85));
      float cut=sin(.74*field.x+.076*field.y+patchTone*1.8);
      growth*=1.+.043*cut*(1.-smoothstep(.25,2.,length(fwidth(wp.xz))));
      vec3 lightGrass=outgoingLight*pigment*growth;
      float nearLawn=1.-smoothstep(.009,.083,length(fwidth(wp.xz)));
      vec3 fine=texture2D(map,field*1.037).rgb;
      lightGrass*=1.+nearLawn*clamp((fine.g-.236)*2.8,-.31,.35);
      // Preserve the specular response of wet leaves at low viewing angles.
      float edge=1.-abs(dot(normalize(vViewPosition),normal));
      vec3 through=diffuseColor.rgb*pigment*(.03+.091*daylight)*edge;
      outgoingLight=lightGrass*(1.-.19*wetness)+through;
    }
  #endif
  #ifdef CANOPY
    {
      // Crown volume and projected sunlight use the same frame as the
      // curved silhouette, independent of the mesh's original panel normal.
      float exposure=smoothstep(-.31,.47,vLocal.y);
      float sun=max(0.,dot(normalize(crownAxis),sunDir));
      float tint=.97+.12*sin(wp.x*.18+wp.z*.25)+.07*cos(wp.z*.47);
      float lobe=(.54+.65*exposure+.36*sun*(1.-clouds))*(.10+.90*daylight);
      vec3 radiance=diffuseColor.rgb*vec3(.99,1.15,1.04)*lobe*tint;
      // Keep separate silhouettes near the horizon. Humidity softens the
      // deepest gaps first, while the tops still catch the last warm light.
      float air=smoothstep(94.,425.,length(vViewPosition));
      vec3 skyBounce=mix(vec3(.019,.031,.038),vec3(.099,.147,.184),air);
      radiance+=skyBounce*(.045+.88*daylight)*(.46+.33*exposure);
      radiance+=exposure*sun*daylight*(1.-clouds)*mix(vec3(.021,.024,.006),vec3(.055,.029,.009),sunset);
      outgoingLight=mix(outgoingLight*.43,radiance,.91);
    }
  #endif
  #ifdef FOLIAGE
    {
      vec3 viewDirPlant=normalize(cameraPosition-wp);
      vec3 leafNormal=inverseTransformDirection(normal,viewMatrix);
      float back=max(0.,dot(viewDirPlant,-sunDir));
      float thin=.24+.72*max(0.,dot(leafNormal,-sunDir))+.22*(1.-diffuseColor.a);
      float sunThrough=daylight*(1.-.86*clouds)*thin*(.22+1.34*pow(back,2.75));
      // Normalised leaf coordinates describe a crown volume. Interior
      // branches receive less skylight than the exposed outer leaf clusters.
      float outer=smoothstep(.17,.93,length(vLocal));
      // Project a soft mask along the incident ray. Adjacent leaflets
      // share islands of warm direct light and cool transmitted skylight.
      vec2 underLeaf=wp.xz-sunDir.xz*wp.y/max(.36,sunDir.y);
      float shafts=breeze(underLeaf*1.12);
      float fleck=smoothstep(-.19,.26,shafts);
      float exposure=.37+.46*outer+.26*smoothstep(-.93,.78,vLocal.y);
      float edgeSun=clamp(.58+.49*dot(crownAxis,sunDir),.12,1.);
      // Green skylight is reflected between overlapping leaves. The
      // underside stays cool and legible even opposite the key light.
      vec3 scatter=vec3(.56,.61,.64)*exposure*(.106+.894*daylight);
      float upper=smoothstep(-.35,.79,vLocal.y);
      scatter+=daylight*mix(vec3(.074,.085,.122),vec3(.176,.132,.063),upper);
      vec3 amber=mix(vec3(1.24,1.03,.38),vec3(1.55,.58,.22),sunset);
      scatter+=amber*sunThrough*(.27+.93*edgeSun)*(.6+.99*fleck)*(1.-.46*wetness);
      float gaps=daylight*(1.-clouds)*fleck*outer*edgeSun;
      scatter+=vec3(.88,.66,.15)*gaps;
      scatter+=vec3(.034,.088,.215)*daylight*(1.-fleck);
      // KTX atlas colours retain baked per-leaf occlusion and veins.
      outgoingLight=outgoingLight*(.43+.55*exposure+.37*gaps)+diffuseColor.rgb*scatter;
      vec3 reflectedSun=reflect(-sunDir,leafNormal);
      float gloss=pow(clamp(dot(reflectedSun,viewDirPlant),0.,1.),16.);
      float highlight=1.-smoothstep(5.,42.,length(vViewPosition));
      outgoingLight+=gloss*highlight*daylight*(1.-.86*clouds)*(.008+.046*wetness)*vec3(1.,.93,.7);
    }
  #endif
  #ifdef HEDGE
    {
      float topLeaf=smoothstep(-.05,.98,wp.y);
      float colour=.91+.089*sin(wp.x*2.32+wp.z*.92)+.073*sin(wp.z*3.14);
      float green=smoothstep(.004,.036,diffuseColor.g-diffuseColor.r);
      vec2 shrubUv=wp.xz+wp.y*vec2(-.931,.71);
      float detail=1.-smoothstep(.018,.11,length(fwidth(shrubUv)));
      float textureLight=breeze(shrubUv*13.)*.68+breeze(shrubUv*31.)*.32;
      float pigment=1.+detail*green*textureLight*.54;
      float shootTip=smoothstep(.03,.31,wp.y);
      outgoingLight*=mix(vec3(.76,.80,.77),vec3(.78,.81,.71),topLeaf)*colour*pigment;
      // Light crosses the narrow blades along the path, but the buried
      // stem and the woody parts of the same draw do not transmit it.
      float rim=1.-abs(dot(normalize(vViewPosition),normal));
      float thinGrass=green*shootTip*(1.-smoothstep(.34,.89,wp.y));
      float glowGrass=pow(max(dot(normalize(wp-cameraPosition),sunDir),0.),3.);
      outgoingLight+=diffuseColor.rgb*vec3(.21,.25,.14)*(.41+.44*shootTip+.21*topLeaf)*daylight;
      outgoingLight+=diffuseColor.rgb*vec3(.61,.49,.14)*daylight*thinGrass*
        (.24+rim*.37+glowGrass*.76)*(1.-clouds);
      // Warm reflected light on mulch and fallen leaves under the canopy.
      float mulch=(1.-green)*(1.-smoothstep(-.02,.15,wp.y));
      outgoingLight+=diffuseColor.rgb*vec3(.34,.28,.21)*mulch*daylight;
    }
  #endif
  #ifdef TREE_BARK
    {
      float detail=1.-smoothstep(8.,32.,length(vViewPosition));
      // The same growth field drives bark relief and pale lichen. Its
      // contrast falls away as the fine fissures become subpixel.
      float lichen=smoothstep(.12,.42,barkWarp+.24*barkGrain)*detail;
      outgoingLight*=1.+clamp(.84*(fissure-.152),-.13,.14)*detail;
      outgoingLight=mix(outgoingLight,vec3(.137,.152,.085)*(.07+.93*daylight),lichen*.28);
      float damp=1.-smoothstep(.04,.62+fissure*.89,wp.y);
      float rootMoss=smoothstep(-.28,.30,barkGrain-barkWarp*.36)*damp;
      outgoingLight*=mix(vec3(1.),vec3(.62,.78,.67),damp)*(1.-wetness*.22);
      outgoingLight+=daylight*rootMoss*vec3(.006,.014,.003);
      outgoingLight+=diffuseColor.rgb*vec3(.06,.078,.066)*daylight;
    }
  #endif
  #ifdef GRASS_BLADE
    {
      float tip=smoothstep(-.105,.068,wp.y);
      vec3 grassRay=normalize(wp-cameraPosition);
      float facingSun=max(0.,dot(grassRay,sunDir));
      outgoingLight*=.82+.25*tip;
      outgoingLight+=diffuseColor.rgb*vec3(.64,.74,.48)*daylight*(.39+.61*tip)*
        (.49+.59*facingSun*facingSun)*(1.-.49*groundLight.r);
    }
  #endif
`

// Centre coverage on one alpha value at every scale. Three's default AA
// threshold moves with fwidth, so a distant branch can disappear as the
// camera turns. The offscreen mirror uses the same midpoint as the main pass.
function leafCoverage(source:string){
  return source.replace('#include <alphatest_fragment>',`#ifdef USE_ALPHATEST
    #ifdef ALPHA_TO_COVERAGE
      #ifdef GQ_BROADLEAF
        // Preserve fractional coverage across a leaf edge. Bound the
        // derivative before using it so the KTX atlas cannot show fringes.
        float aaTree=clamp(.71*fwidth(diffuseColor.a),.091,.356);
        float coverTree=clamp(.5+.5*(diffuseColor.a-alphaTest)/aaTree,0.,1.);
        diffuseColor.a=mix(coverTree,smoothstep(0.,1.,coverTree),.36);
      #else
        float aaTree=clamp(.48*fwidth(diffuseColor.a),.044,.245);
        diffuseColor.a=smoothstep(alphaTest-aaTree,alphaTest+aaTree,diffuseColor.a);
      #endif
      if(diffuseColor.a<=.001)discard;
    #else
      if(diffuseColor.a<alphaTest)discard;
    #endif
  #endif`)
}

// All three GLBs use a 3 x 3 leaf atlas. The cut edge of an individual
// spray sometimes runs straight through a painted leaf. Resample the
// same alpha channel at another orientation to interrupt those edges.
// The offset belongs to a branch, not a screen pixel or a wind pose.
export function filterSprays(shader:{vertexShader:string,fragmentShader:string}){
  const vary='varying vec2 sprayOffset;\n'
  shader.vertexShader=vary+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    sprayOffset=fract(instanceMatrix[3].xz*vec2(.313,.439)+_wind.y*vec2(4.71,7.29));
  `)
  const atlas=T.ShaderChunk.map_fragment.replace(
    'texture2D( map, vMapUv )','texture2D( map, vMapUv, -.14 )')
  shader.fragmentShader=vary+'#define GQ_BROADLEAF\n'+leafCoverage(shader.fragmentShader)
    .replace('#include <map_fragment>',atlas+/* glsl */`
      #ifdef USE_MAP
        vec2 leafCell=abs(fract(vMapUv*3.)*2.-1.);
        float leafBorder=smoothstep(.51,.99,max(leafCell.x,leafCell.y));
        float leafCorner=smoothstep(.67,1.64,dot(leafCell,leafCell));
        // Fade before a spray occupies just a few pixels. Sampling the
        // continuous UV, rather than the wrapped cell, keeps mip selection
        // stable at the boundary between two neighbouring tiles.
        float leafDetail=(1.-smoothstep(.006,.029,length(fwidth(vMapUv))))*
                         (1.-smoothstep(15.,38.,length(vViewPosition)));
        vec2 overlap=mat2(1.56,1.17,-1.17,1.56)*vMapUv+sprayOffset;
        float opening=1.-smoothstep(.14,.72,texture2D(map,overlap,.27).a);
        // Feather atlas edges before they collapse into narrow silhouettes.
        float blade=1.-smoothstep(.0,.32,abs(dot(normalize(vNormal),normalize(vViewPosition))));
        float lacuna=leafDetail*(.20*leafCorner+opening*(.31+.49*leafBorder+.22*leafCorner));
        lacuna+=blade*(.21+.19*opening)*(1.-smoothstep(19.,47.,length(vViewPosition)));
        diffuseColor.a*=1.-lacuna;
        diffuseColor.rgb*=1.+vec3(.46,.34,.09)*lacuna;
      #endif
    `)
}

// One bent, camera-facing surface per distant tree. Its bottom edge always
// remains planted. Seen from above, the crown folds back over the trunk.
export function distantCanopy(material:T.MeshLambertMaterial|T.MeshStandardMaterial){
  const compile=material.onBeforeCompile.bind(material)
  const key=material.customProgramCacheKey()
  material.alphaToCoverage=true
  material.customProgramCacheKey=()=>key+'-curved'
  material.onBeforeCompile=(shader,renderer)=>{
    compile(shader,renderer)
    shader.fragmentShader='varying vec3 crownAxis;\n'+leafCoverage(shader.fragmentShader)
    shader.vertexShader='varying vec3 crownAxis;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',/* glsl */`
      #include <begin_vertex>
      vec3 root=instanceMatrix[3].xyz;
      vec3 eyeTree=cameraPosition-root;
      float elevation=clamp(eyeTree.y/max(.01,length(eyeTree)),0.,1.);
      vec2 front=normalize(eyeTree.xz+vec2(.00001));
      vec2 sideTree=vec2(front.y,-front.x);
      float scaleX=length(instanceMatrix[0].xz);
      float scaleY=instanceMatrix[1].y;
      float seed=sin(dot(root.xz,vec2(.74,1.25)));
      float tilt=elevation*smoothstep(-.44,.03,position.y);
      float x=position.x*sign(seed+.00001);
      float cap=max(0.,1.-3.8*x*x-5.1*(position.y-.12)*(position.y-.12));
      float thickness=.29*cap;
      // Vary height in groves rather than leaving a row of identical
      // treetops. Shrinking about the ground keeps the root in place.
      float grove=sin(dot(root.xz,vec2(.032,.046)))+.49*cos(dot(root.xz,vec2(-.093,.037)));
      float stature=clamp(.88+.068*grove+.078*seed,.69,1.);
      float height=(position.y+.5)*stature-.524;
      float retreat=(position.y-.14)*tilt;
      vec2 delta=sideTree*scaleX*(x+.063*seed*cap)+front*scaleY*
                 (thickness*(1.-.65*tilt)-retreat);
      transformed.x=dot(delta,instanceMatrix[0].xz)/(scaleX*scaleX);
      transformed.z=dot(delta,instanceMatrix[2].xz);
      transformed.y=height+tilt*(thickness-(position.y-.14)*.69)*stature;
      vec2 radial=sideTree*x+front*(.29*cap-retreat);
      crownAxis=vec3(radial.x,position.y-.11+tilt*.22,radial.y);
    `)
  }
}

// Use distinct vertex uniform names so the common fragment lighting module
// and this wind pass can evolve independently. Shadow geometry stays still.
export function plantMotion<M extends T.MeshLambertMaterial|T.MeshStandardMaterial>(
  material:M,fx:Effects,kind:'leaf'|'bark'|'grass'){
  const compile=material.onBeforeCompile.bind(material)
  const key=material.customProgramCacheKey()
  material.customProgramCacheKey=()=>key+'-botanical-'+kind
  material.onBeforeCompile=(shader,renderer)=>{
    compile(shader,renderer)
    shader.uniforms.plantClock=fx.u.clockSec
    shader.uniforms.plantWind=fx.u.wind
    shader.uniforms.plantSnow=fx.u.snowCover
    if(kind==='grass'){
      // Both sides of a blade represent the same upward-facing tuft.
      shader.fragmentShader='#define GRASS_BLADE\n'+shader.fragmentShader.replace(
        '#include <normal_fragment_begin>',
        '#include <normal_fragment_begin>\nnormal*=faceDirection;')
    }
    if(kind==='leaf'){
      filterSprays(shader)
      shader.fragmentShader='varying vec3 crownAxis;\n'+shader.fragmentShader
      shader.vertexShader='varying vec3 crownAxis;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>','#include <begin_vertex>\n crownAxis=mat3(instanceMatrix)*position/length(instanceMatrix[1].xyz);')
    }
    if(kind==='bark'){
      // Freeze grain in the rest pose rather than sliding it through
      // the branch when the wind moves the live vertex.
      shader.vertexShader=shader.vertexShader.replace('vLocal=position;',
        'vLocal=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;')
      shader.fragmentShader='#define TREE_BARK\n'+shader.fragmentShader
        .replace('#include <map_fragment>',/* glsl */`
          // Scanned trunk UVs wrap several times between the ground and
          // first fork. Use two oblique world projections with unrelated
          // grain scales and a shared distortion for diffuse and normals.
          vec3 stem=vLocal;
          vec2 grainXZ=mat2(.83,.56,-.56,.83)*stem.xz;
          float barkWarp=breeze(grainXZ*2.61+stem.y*vec2(.78,-.46));
          float barkGrain=breeze(grainXZ*vec2(19.7,17.1)+stem.y*vec2(-1.52,3.15));
          vec2 coarseBark=vec2(grainXZ.x*1.32-.09*stem.y,-stem.y*.84+grainXZ.y*.29);
          vec2 fineBark=vec2(grainXZ.y*2.16+.14*stem.y,-stem.y*1.93-grainXZ.x*.32);
          coarseBark+=vec2(.17,-.32)*barkWarp+.035*barkGrain;
          fineBark+=vec2(-.35,.12)*barkWarp-.061*barkGrain;
          float barkMix=clamp(.49+.44*barkWarp+.18*barkGrain,.24,.75);
          vec3 barkBase=mix(texture2D(map,coarseBark).rgb,texture2D(map,fineBark).rgb,barkMix);
          float fissure=barkBase.g;
          diffuseColor.rgb*=barkBase*(.98+.21*barkGrain+.16*barkWarp);
        `)
        .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
          roughnessFactor-=.24*wetness;`)
        .replace('#include <normal_fragment_maps>',/* glsl */`
          #ifdef USE_NORMALMAP_TANGENTSPACE
            vec3 barkN=mix(texture2D(normalMap,coarseBark).xyz,texture2D(normalMap,fineBark).xyz,barkMix)*2.-1.;
            barkN.xy*=normalScale*(1.09-.46*smoothstep(5.,26.,length(vViewPosition)));
            normal=normalize(tbn*barkN);
          #endif
        `)
    }
    const sway=kind==='grass'?/* glsl */`
      vec3 rootPlant=instanceMatrix[3].xyz;
      float plantRange=length(rootPlant-cameraPosition);
      float reveal=(1.-smoothstep(4.7,7.9,plantRange))*(1.-plantSnow*.58);
      float gust=sin(plantClock*2.16+rootPlant.x*.91+rootPlant.z*.57)
          +.54*sin(plantClock*3.68+rootPlant.z*1.8-rootPlant.x*.68);
      float bend=transformed.y*transformed.y*(.44+plantWind*1.16*gust);
      transformed.xz+=vec2(dot(instanceMatrix[0].xz,vec2(.89,.45)),
                            dot(instanceMatrix[2].xz,vec2(.89,.45)))*bend;
      transformed.y*=reveal;
      transformed.xz*=.74+.26*reveal;
    `:/* glsl */`
      vec3 wpPlant=(instanceMatrix*vec4(transformed,1.)).xyz;
      // _wind.x is the GLB's flex weight, .y the branch phase, .z the
      // leaf flutter factor. Wind travels coherently through adjacent trees.
      float pulse=sin(plantClock*1.38+dot(wpPlant.xz,vec2(.18,.29)));
      float luff=sin(plantClock*2.87+_wind.y*5.7+wpPlant.y*.58+wpPlant.x*.47);
      float wave=(pulse*.082+luff*.034+_wind.z*.019*sin(plantClock*6.1+_wind.y*12.));
      vec3 displacement=vec3(.89,.1,.45)*wave*_wind.x*_wind.x*plantWind*(1.-plantSnow*.38);
      mat3 basisPlant=mat3(instanceMatrix);
      vec3 denom=vec3(dot(basisPlant[0],basisPlant[0]),dot(basisPlant[1],basisPlant[1]),dot(basisPlant[2],basisPlant[2]));
      transformed+=(displacement*basisPlant)/max(denom,vec3(.0001));
    `
    shader.vertexShader='uniform float plantClock,plantWind,plantSnow;\n'+
      (kind==='grass'?'':'attribute vec4 _wind;\n')+
      shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+sway)
  }
  return material
}
