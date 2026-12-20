import {site,c as bedCos,s as bedSin} from './memorialSite'
import {terrainTexture,waterField} from './groundwater'
import {botanicalLight} from './botany'
import {analysisComposite} from './analytics'
import {finishLight,finishRoughness,wallUV} from './finish'
import * as T from 'three'
import {sites, type Layer} from './data'

// Centre the live 3D view in the opening between the dashboard panels.
export const eye=new T.Vector3(85.89,115.70,313.76)
export const aim=new T.Vector3(10.19,0,67.70)
export const survey=()=>{
  const c=new T.PerspectiveCamera(32.44,1.5,.14,1500)
  c.position.copy(eye);c.lookAt(aim);c.updateMatrixWorld()
  return c
}
const declarations=`
varying vec3 vCampus;
varying vec3 vLocal;
uniform float clockSec, hologram, layerID, age, surface;
uniform vec3 hit;
uniform vec4 region[8];
uniform sampler2D lightAtlas;
#ifdef GLASS_PANE
varying float windowSeed;
uniform sampler2D reflectedTrees;
#endif
uniform sampler2D silhouette;
uniform mat4 shadowVP;
uniform float avatar,daylight,lampStrength,wetness,snowCover,wind,clouds,sunset,analysisFocus;
uniform vec3 sunDir;
uniform float ice,puddles,rain,flakes;
uniform sampler2D soleMap,iceMap;
uniform vec2 trackCentre;
uniform sampler2D analysisField;
uniform mat4 mirrorVP;
uniform sampler2D mirrorMap;
#ifdef LAKE
uniform sampler2D shoreMap;
#endif
${waterField}
float hash21(vec2 uv){
  vec3 h=fract(vec3(uv.xyx)*.1031);
  h+=dot(h,h.yzx+33.33);
  return fract((h.x+h.y)*h.z);
}
float breeze(vec2 p){
  vec2 f=fract(p),c=floor(p);f=f*f*(3.-2.*f);
  return mix(mix(hash21(c),hash21(c+vec2(1.,0.)),f.x),
    mix(hash21(c+vec2(0.,1.)),hash21(c+1.),f.x),f.y)-.5;
}
float band(float x,float w){return 1.0-smoothstep(0.0,w,abs(x));}
float grid(float n){
  float width=max(fwidth(n),.0001);
  return (1.-smoothstep(0.,width*1.2,abs(fract(n+.5)-.5)))*(1.-smoothstep(.15,.65,width));
}
`
const composite=`
  vec3 p=vCampus;
  vec3 base=gl_FragColor.rgb;
  if(hologram>.001){
    float rim=pow(1.-abs(dot(normalize(normal),normalize(vViewPosition))),2.3);
    vec3 a=abs(vLocal);
    vec3 b=1.-smoothstep(vec3(0.),1.35*max(fwidth(vLocal),vec3(.00001)),abs(a-.5));
    float edge=surface==2.?max(max(b.x*b.y,b.y*b.z),b.x*b.z):0.;
    vec2 plane=abs(dFdx(p.y))+abs(dFdy(p.y))>.006 ? vec2(p.x+p.z,p.y):p.xz;
    float mesh=max(grid(plane.x*.25),grid(plane.y*.25));
    float sweep=band(mod(p.y-clockSec*4.+32.,40.)-20.,2.25);
    float radar=band(mod(length(p.xz-vec2(0,50))-clockSec*22.+160.,160.)-80.,5.);
    float lum=dot(gl_FragColor.rgb,vec3(.299,.587,.114));
    vec3 wire=vec3(.005,.045,.112)+vec3(.015,.26,.40)*lum+vec3(.05,.65,.86)*(.17*mesh+.24*rim+.39*sweep+.44*radar);
    wire+=vec3(.31,.98,.98)*edge*.75;
    wire+=vec3(.0,.04,.045)*sin(gl_FragCoord.y*2.5+clockSec*2.);
    if (surface==1.) wire*=vec3(.4,1.7,1.8);
    if (surface==3.) wire+=vec3(.03,.4,.43)*smoothstep(.43,.76,lum);
    base=mix(base,wire,hologram);
  }
  ${analysisComposite}
  if(age<1.65){
    float d=length(p-hit);
    float behind=d-(age*36.+.6);
    float crest=band(behind,1.1)+.32*band(behind+3.4,.65);
    float glow=band(behind,6.)*.65;
    float fade=1.-smoothstep(.60,1.65,age);
    vec3 pulse=layerID>1.5?vec3(1.,.69,.21):vec3(.07,1.,.86);
    base+=fade*(pulse*(glow+.87*crest)+vec3(.63)*crest+band(d,5.)*exp(-5.*age)*pulse);
  }
  gl_FragColor.rgb=base;
`
const lighting=`
  vec3 wp=vCampus;
  vec2 lightUV=wp.xz*vec2(1.,-1.)/512.+.5;
  vec2 groundLight=texture2D(lightAtlas,lightUV).rg;
  groundLight*=1.-smoothstep(246.,255.,max(abs(wp.x),abs(wp.z)));
  float closeGround=1.-smoothstep(.14,3.7,wp.y);
  outgoingLight*=1.-.73*groundLight.r*closeGround;
  outgoingLight+=vec3(1.,.527,.18)*lampStrength*groundLight.g*(.18+diffuseColor.rgb*2.28)*closeGround;
  if(avatar>.5&&wp.y<.27){
    vec3 s=(shadowVP*vec4(wp,1.)).xyz*.5+.5;
    if(s.z>.49&&s.z<.82&&max(abs(s.x-.5),abs(s.y-.5))<.495){
      vec2 tap=vec2(.0028,.0028);
      float coverShadow=texture2D(silhouette,s.xy+tap).r+texture2D(silhouette,s.xy-tap).r+
                 texture2D(silhouette,s.xy+vec2(tap.x,-tap.y)).r+texture2D(silhouette,s.xy+vec2(-tap.x,tap.y)).r;
      outgoingLight*=1.-coverShadow*vec3(.077,.070,.055)*(.18+.82*daylight)*(1.-.77*clouds);
    }
  }
  if(surface==3.){
    float grain=fract(52.982*fract(dot(floor(wp.xz*67.),vec2(.06711056,.00583715))));
    float detail=1.-smoothstep(.013,.09,length(fwidth(wp.xz)));
    outgoingLight*=mix(.86,.64+.46*grain,detail);
  }
  ${botanicalLight}
  #ifdef PAVING
    vec2 gridTile=wp.xz*1.11111;
    vec2 gap=abs(fract(gridTile+.5)-.5);
    vec2 aa=max(fwidth(gridTile),vec2(.0005));
    vec2 seam=(1.-smoothstep(vec2(.001),aa+.004,gap))*(1.-smoothstep(vec2(.009),vec2(.11),aa));
    float joints=max(seam.x,seam.y);
    float variations=(hash21(floor(gridTile))-.5)*(1.-smoothstep(.06,.52,length(aa)));
    outgoingLight*=1.56*(1.+.124*variations-.45*joints);
  #endif
  #ifdef MARKING
    vec2 q=wp.xz;
    float footprint=length(fwidth(q));
    float edge=max(abs(vLocal.x),abs(vLocal.y));
    // Adjacent paint passes have separate roller starts and chip fields.
    // The soft shoulder tracks the actual edges and stays still under pans.
    vec2 wear=q+(wp.x<0.?vec2(13.57,-23.46):vec2(-8.21,19.65));
    float bristle=breeze(wear*31.)*(1.-smoothstep(.015,.07,footprint));
    float broken=breeze(wear*vec2(9.1,6.5))+.54*breeze(wear*vec2(4.6,1.3))+1.13*bristle;
    float flake=smoothstep(.42,.84,broken+.32*smoothstep(.34,.5,edge));
    outgoingLight*=.71+.17*breeze(q*1.36)+.19*bristle-.53*flake;
  #endif
  #ifdef ROAD
    float edge=min(abs(abs(wp.x)-8.),abs(abs(wp.x-57.)-4.5));
    float strip=cos((wp.x+sin(wp.z*.6)*.032)*4.59);
    float tyre=1.-.078*pow(max(0.,cos(wp.x*4.59+sin(wp.z*.57)*.04)),4.);
    float grime=breeze(wp.xz*.32)+.43*breeze(wp.xz*.95);
    float aggregate=breeze(wp.xz*52.)*(1.-smoothstep(.012,.043,length(fwidth(wp.xz))));
    float margin=exp(-edge*2.);
    outgoingLight*=vec3(.93,.94,.98)*(1.-.36*margin+.045*strip+.17*grime+.24*aggregate)*tyre;
    outgoingLight+=vec3(.028,.019,.012)*margin*(.49+grime)*daylight;
    // Sealed maintenance joints, small patches and lateral wear at the wheel track.
    float aaRoad=max(.001,length(fwidth(wp.xz)));
    float fracture=abs(wp.x+2.06+breeze(wp.xz*vec2(.16,.74))*.24+.055*breeze(wp.xz*3.9));
    float lengthMask=smoothstep(.08,.3,breeze(wp.xz*.17)+.16*grime);
    float repairZone=max(abs(wp.x+3.46)-.48,abs(wp.z-90.7)-.87)+.043*breeze(wp.xz*9.);
    float joint=min(abs(repairZone),fracture);
    outgoingLight*=(1.-.115*(1.-smoothstep(-.028,aaRoad,repairZone)))*
      (1.-.38*(1.-smoothstep(.004,.012+aaRoad,joint))*max(lengthMask,step(abs(repairZone),.08))*
      (1.-smoothstep(.013,.083,aaRoad)));
  #endif
  ${finishLight}
  #ifdef LAKE
    {
    vec3 V=normalize(cameraPosition-wp);
    vec2 p=wp.xz*vec2(1.7,4.3),shift=vec2(clockSec*.38,clockSec*.81);
    float ripple=breeze(p*.43+shift)+.65*breeze(p*.84-shift)+.37*breeze(p*1.96+shift);
    float sweep=breeze(p.yx*.49+shift.yx)*.71+breeze(p*.12-shift*.54)*.52;
    vec4 coord=mirrorVP*vec4(wp,1.);
    // Shore ice advances inwards along a broken edge. Current and reflected
    // ripples weaken with the thickness of the ice.
    float bank=min(min(-61.-wp.x,wp.x+255.),min(wp.z+20.5,152.5-wp.z));
    float veins=breeze(wp.xz*.118)+.54*breeze(wp.xz*.41);
    float frozen=max(smoothstep(.82,.90,ice),smoothstep(-.054,.046,ice-.05-.94*bank/86.+veins*.136)*smoothstep(.0,.08,ice));
    // The actual stone and stem footprints anchor the contact shadow and
    // outgoing capillary rings. Keep the reflection attached at the waterline.
    vec2 shoreUV=vec2((-61.-wp.x)/3.2,(wp.z+20.5)/173.);
    float bankAA=length(fwidth(wp.xz));
    float closeBank=(1.-smoothstep(.014,.075,bankAA))*(1.-smoothstep(6.,16.,-61.-wp.x));
    vec2 imprintBank=vec2(0.);
    float capillary=0.,wavelet=0.;
    if(closeBank>.001&&frozen<.999){
      imprintBank=texture2D(shoreMap,clamp(shoreUV,.001,.999)).rg*(1.-smoothstep(.88,1.,shoreUV.x));
      float crestBank=max(imprintBank.r,imprintBank.g);
      vec2 brushBank=wp.xz+vec2(.084*sweep,.16*ripple);
      vec2 skewA=mat2(.92,.39,-.39,.92)*brushBank;
      vec2 skewB=mat2(.58,-.815,.815,.58)*brushBank;
      float slopeBank=breeze(skewA*vec2(13.,35.)+shift*2.);
      float crossBank=breeze(skewB*vec2(9.,21.)-shift*2.6);
      float stroke=sin(brushBank.x*54.+brushBank.y*6.+8.*crossBank+clockSec*(1.6+wind));
      capillary=(.46*slopeBank+.43*crossBank+.11*stroke)*closeBank;
      wavelet=sin((1.-crestBank)*19.-clockSec*3.6+2.3*slopeBank)*smoothstep(.02,.74,crestBank)*closeBank;
    }
    float contactBank=max(imprintBank.x,imprintBank.y)*closeBank;
    vec2 warpBank=vec2(.006*sweep,.014*ripple)+vec2(.007,-.009)*capillary;
    warpBank*=1.-.81*contactBank;
    vec2 uv=coord.xy/coord.w*.5+.5+warpBank*(1.-frozen)*(.72+.66*wind);
    vec3 reflected=texture2D(mirrorMap,clamp(uv,.002,.998)).rgb;
    float fresnel=pow(1.-max(V.y,0.),3.);
    float rim=bank;
    vec3 depth=mix(vec3(.044,.083,.068),vec3(.007,.038,.060),smoothstep(0.,5.,rim));
    outgoingLight=mix(depth,reflected*vec3(.21,.37,.49),.23+fresnel*.59+.074*ripple);
    // Break broad sky streaks into short, view-dependent glints. Below
    // grazing angles the shallow green water and dark stems remain visible.
    float sheenBank=smoothstep(.46,.91,ripple+.57*capillary);
    outgoingLight+=vec3(.043,.069,.086)*sheenBank*(1.-.83*closeBank);
    if(closeBank>.001){
      float sparkleBank=smoothstep(.19,.62,capillary+.28*ripple+.18*wavelet);
      float brokenSky=clamp(.37+.42*fresnel+.33*capillary+.19*ripple+.057*wavelet,.13,.92);
      vec3 shallow=mix(vec3(.032,.061,.034),vec3(.005,.054,.056),smoothstep(.5,3.2,rim));
      vec3 localWater=mix(shallow,reflected*vec3(.135,.259,.265),brokenSky);
      localWater*=1.-.57*contactBank;
      localWater+=vec3(.08,.107,.104)*sparkleBank*(.49+.33*wind);
      localWater+=vec3(.032,.045,.039)*max(0.,wavelet)*max(0.,capillary+.51);
      outgoingLight=mix(outgoingLight,localWater,closeBank);
    }
    outgoingLight*=.58+.42*smoothstep(0.,1.6,rim);
    outgoingLight*=.18+.82*daylight;
    if(frozen>.001){
      vec2 pIce=wp.xz*.022+veins*.021;
      float crack=texture2D(iceMap,pIce).r*(.75+.38*abs(veins));
      vec3 sheet=mix(vec3(.085,.218,.32),vec3(.53,.76,.87),clamp(.33+veins*.74+snowCover*.51,0.,1.));
      sheet+=vec3(.41,.51,.56)*(crack+.048*breeze(wp.xz*7.));
      vec2 stamp=(wp.xz-trackCentre)*vec2(.0625,-.0625)+.5;
      if(max(abs(stamp.x-.5),abs(stamp.y-.5))<.498)
        sheet*=1.-.58*snowCover*texture2D(soleMap,stamp).a;
      outgoingLight=mix(outgoingLight,sheet*(.075+.84*daylight)+reflected*.21,frozen);
    }
    }
  #endif
`

export function makeFX(){
  const u={reflectedTrees:{value:null as T.Texture|null},analysisField:{value:null as T.Texture|null},analysisFocus:{value:-1},
    sunDir:{value:new T.Vector3()},daylight:{value:1},lampStrength:{value:0},sunset:{value:0},
    ice:{value:0},puddles:{value:0},rain:{value:0},flakes:{value:0},
    gradeMap:{value:terrainTexture()},lastImpact:{value:-5},
    waveMap:{value:null as T.Texture|null},waveCentre:{value:new T.Vector2()},
    soleMap:{value:null as T.Texture|null},iceMap:{value:null as T.Texture|null},trackCentre:{value:new T.Vector2()},
    wetness:{value:0},snowCover:{value:0},clouds:{value:0},wind:{value:.3},
    clockSec:{value:0},age:{value:9},hit:{value:new T.Vector3()},home:{value:1},
    avatar:{value:0},silhouette:{value:null as T.Texture|null},shadowVP:{value:new T.Matrix4()},
    hologram:{value:0},layerID:{value:0},lightAtlas:{value:null as T.Texture|null},
    mirrorMap:{value:null as T.Texture|null},shoreMap:{value:null as T.Texture|null},mirrorVP:{value:new T.Matrix4()},
    region:{value:sites.map(s=>new T.Vector4(s.x,s.z,s.radius,0))}}
  function prepare<M extends T.MeshLambertMaterial|T.MeshStandardMaterial>(m:M,surface=0,name=''):M{
    const page=name||m.map?.name.replace('-diffuse','')||''
    const type=page.startsWith('glass')?'GLASS_PANE':page.startsWith('masonryBrick')?'BRICK':
      page==='stone'||page.startsWith('masonry')?'WALL':page==='roofDeck'?'ROOF':
      /lampcore|Lantern|LED|Diffuser/.test(page)?'LUMINAIRE':surface===4?'AURA':surface===1?'LAKE':
      ['paving','lawn','road','canopy','foliage','hedge','marking'].includes(page)?page.toUpperCase():'COMMON'
    const scale=page==='paving'?1.8:page==='road'?2.1:page==='lawn'?2.24:0
    m.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,u,{surface:{value:surface}})
      shader.vertexShader='#define '+type+'\nvarying vec3 vCampus,vLocal;\n'+shader.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        vec4 pos=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          pos=instanceMatrix*pos;
        #endif
        vLocal=position; vCampus=(modelMatrix*pos).xyz;
        ${scale?`
          #ifdef USE_MAP
            vMapUv=vCampus.xz*vec2(1.,-1.)/${scale.toFixed(3)};
          #endif
          #ifdef USE_NORMALMAP
            vNormalMapUv=vMapUv;
          #endif
          #ifdef USE_ROUGHNESSMAP
            vRoughnessMapUv=vMapUv;
          #endif
        `:type==='WALL'||type==='BRICK'?wallUV:''}
      `)
      if(type==='GLASS_PANE'){
        shader.vertexShader='attribute float paneStyle; varying float windowSeed;\n'+shader.vertexShader
          .replace('#include <begin_vertex>','#include <begin_vertex>\nwindowSeed=paneStyle;')
      }
      shader.fragmentShader='#define '+type+'\n'+declarations+shader.fragmentShader
        .replace('#include <color_fragment>', `#include <color_fragment>
          #ifdef LAWN
          vec2 lawnUV=vCampus.xz-vec2(${site.x.toFixed(3)},${site.z.toFixed(3)});
          vec2 axis=vec2(${bedCos.toFixed(7)},${bedSin.toFixed(7)});
          vec2 bed=vec2(dot(lawnUV,axis),dot(lawnUV,vec2(-axis.y,axis.x))-1.66);
          if(abs(bed.x)<5.35 && abs(bed.y)<2.1){
            float runners=.26*sin(bed.x*2.53)+.39*cos(bed.x*.81);
            float grain=hash21(floor(vCampus.xz*38.));
            float edge=max(abs(bed.x)-4.96,max(-bed.y-.96,bed.y-.84-runners*.62));
            float cover=1.-smoothstep(-.17,.32,edge+.18*(grain-.5));
            diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.57,.31,.19)*(.62+grain*.82),cover);
          }
          #endif
        `)
        .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+finishRoughness)
        .replace('#include <opaque_fragment>',lighting+'\n#include <opaque_fragment>')
        .replace('#include <fog_fragment>','#include <fog_fragment>\n'+composite)
    }
    m.customProgramCacheKey=()=>'campus-v4-'+type
    return m
  }
  function setLayer(layer:Layer,places:readonly {people:number,energy:number}[]=sites){
    u.layerID.value=layer==='overview'?0:layer==='people'?1:2
    const k=layer==='energy'?'energy':'people',max=Math.max(...places.map(s=>s[k]))
    for(const [i,s] of places.entries())u.region.value[i].w=s[k]/max
  }
  return {u,prepare,setLayer,click:(p:T.Vector3)=>{u.hit.value.copy(p);u.age.value=0}}
}
export type Effects=ReturnType<typeof makeFX>
