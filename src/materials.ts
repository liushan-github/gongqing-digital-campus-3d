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
uniform sampler2D silhouette;
uniform mat4 shadowVP;
uniform float avatar;
#ifdef LAKE
uniform mat4 mirrorVP;
uniform sampler2D mirrorMap;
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
#endif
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
  if(layerID>.5){
    float mass=0.;
    for(int i=0;i<8;i++){
      vec4 s=region[i];
      float d=distance(s.xy,p.xz)/s.z;
      mass=max(mass,(1.-smoothstep(.3,1.32,d))*(.25+.75*s.w));
    }
    vec3 heat=layerID<1.5?mix(vec3(.05,.78,1.),vec3(.16,1.,.56),mass):mix(vec3(1.,.81,.22),vec3(1.,.28,.065),mass);
    base=mix(base,heat,mass*.37);
  }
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
  outgoingLight+=vec3(1.,.527,.18)*groundLight.g*(.11+diffuseColor.rgb*1.99)*closeGround;
  if(avatar>.5&&wp.y<.27){
    vec3 s=(shadowVP*vec4(wp,1.)).xyz*.5+.5;
    if(s.z>.49&&s.z<.82&&max(abs(s.x-.5),abs(s.y-.5))<.495){
      vec2 tap=vec2(.0028,.0028);
      float coverShadow=texture2D(silhouette,s.xy+tap).r+texture2D(silhouette,s.xy-tap).r+
                 texture2D(silhouette,s.xy+vec2(tap.x,-tap.y)).r+texture2D(silhouette,s.xy+vec2(-tap.x,tap.y)).r;
      outgoingLight*=1.-coverShadow*vec3(.096,.087,.068);
    }
  }
  if(surface==3.){
    float grain=fract(52.982*fract(dot(floor(wp.xz*67.),vec2(.06711056,.00583715))));
    float detail=1.-smoothstep(.013,.09,length(fwidth(wp.xz)));
    outgoingLight*=mix(.86,.64+.46*grain,detail);
  }
  #ifdef GLASS_PANE
    float warm=smoothstep(.13,.44,diffuseColor.r-diffuseColor.b);
    outgoingLight+=diffuseColor.rgb*warm*1.63;
    outgoingLight*=.87+.13*smoothstep(0.,.24,1.-vMapUv.y);
  #endif
  #ifdef LAWN
    float variation=sin(wp.x*.51+sin(wp.z*.67))*sin(wp.z*.32+wp.x*.27);
    outgoingLight*=vec3(.27,.59,.28)*(.74+.18*variation+.16*sin(wp.z*.79+wp.x*.55)+.08*sin(wp.z*.11+wp.x*.32));
  #endif
  #ifdef PAVING
    outgoingLight*=1.55;
  #endif
  #ifdef ROAD
    float edge=min(abs(abs(wp.x)-8.),abs(abs(wp.x-57.)-4.5));
    float strip=cos((wp.x+sin(wp.z*.6)*.032)*4.59);
    float tyre=1.-.10*pow(max(0.,cos(wp.x*4.59+sin(wp.z*.57)*.04)),4.);
    outgoingLight*=vec3(.89,.91,.97)*(1.-.24*exp(-edge*2.)+.061*strip)*tyre;
  #endif
  #ifdef CANOPY
    outgoingLight=diffuseColor.rgb*vec3(.79,.86,.80);
  #endif
  #ifdef FOLIAGE
    vec3 bounce=diffuseColor.rgb*vec3(.35,.45,.32);
    outgoingLight=outgoingLight*1.15+bounce*(.55+.52*smoothstep(1.,11.,wp.y));
  #endif
  #ifdef HEDGE
    outgoingLight*=vec3(.52,.46,.54)*(.91+.15*sin(wp.x*2.32+wp.z*.92));
    outgoingLight+=diffuseColor.rgb*vec3(.08,.10,.06)*smoothstep(.04,.9,wp.y);
  #endif
  #ifdef WALL
    outgoingLight*=vec3(2.2,2.31,2.41);
  #endif
  #ifdef LAKE
    {
    vec3 V=normalize(cameraPosition-wp);
    vec2 p=wp.xz*vec2(1.7,4.3),shift=vec2(clockSec*.38,clockSec*.81);
    float ripple=breeze(p*.43+shift)+.65*breeze(p*.84-shift)+.37*breeze(p*1.96+shift);
    float sweep=breeze(p.yx*.49+shift.yx)*.71+breeze(p*.12-shift*.54)*.52;
    vec4 coord=mirrorVP*vec4(wp,1.);
    vec2 uv=coord.xy/coord.w*.5+.5+vec2(.006*sweep,.023*ripple);
    vec3 reflected=texture2D(mirrorMap,clamp(uv,.002,.998)).rgb;
    float fresnel=pow(1.-max(V.y,0.),3.);
    float rim=min(min(-61.-wp.x,wp.x+255.),min(wp.z+20.5,152.5-wp.z));
    vec3 depth=mix(vec3(.044,.083,.068),vec3(.007,.038,.060),smoothstep(0.,5.,rim));
    outgoingLight=mix(depth,reflected*vec3(.21,.37,.49),.23+fresnel*.59+.074*ripple);
    outgoingLight+=vec3(.08,.13,.19)*smoothstep(.44,.83,ripple);
    outgoingLight*=.58+.42*smoothstep(0.,1.6,rim);
    }
  #endif
`

export function makeFX(){
  const u={clockSec:{value:0},age:{value:9},hit:{value:new T.Vector3()},home:{value:1},
    avatar:{value:0},silhouette:{value:null as T.Texture|null},shadowVP:{value:new T.Matrix4()},
    hologram:{value:0},layerID:{value:0},lightAtlas:{value:null as T.Texture|null},
    mirrorMap:{value:null as T.Texture|null},mirrorVP:{value:new T.Matrix4()},
    region:{value:sites.map(s=>new T.Vector4(s.x,s.z,s.radius,0))}}
  function prepare<M extends T.MeshLambertMaterial|T.MeshStandardMaterial>(m:M,surface=0,name=''):M{
    const page=name||m.map?.name.replace('-diffuse','')||''
    const type=page.startsWith('glass')?'GLASS_PANE':page==='stone'?'WALL':surface===1?'LAKE':
      ['paving','lawn','road','canopy','foliage','hedge'].includes(page)?page.toUpperCase():'COMMON'
    const scale=page==='paving'?1.8:page==='road'?2.1:page==='lawn'?2.24:0
    m.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,u,{surface:{value:surface}})
      shader.vertexShader='varying vec3 vCampus,vLocal;\n'+shader.vertexShader.replace('#include <project_vertex>',`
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
        `:type==='WALL'?`
          #ifdef USE_MAP
            vec3 axis=abs(normalize(mat3(modelMatrix)*objectNormal));
            vMapUv=(axis.y>.75?vCampus.xz:vec2(axis.x>.75?vCampus.z:vCampus.x,vCampus.y))*.44;
          #endif
        `:''}
      `)
      shader.fragmentShader='#define '+type+'\n'+declarations+shader.fragmentShader
        .replace('#include <opaque_fragment>',lighting+'\n#include <opaque_fragment>')
        .replace('#include <fog_fragment>','#include <fog_fragment>\n'+composite)
    }
    m.customProgramCacheKey=()=>'campus-v3-'+type
    return m
  }
  function setLayer(layer:Layer){
    u.layerID.value=layer==='overview'?0:layer==='people'?1:2
    const k=layer==='energy'?'energy':'people',max=Math.max(...sites.map(s=>s[k]))
    for(const [i,s] of sites.entries())u.region.value[i].w=s[k]/max
  }
  return {u,prepare,setLayer,click:(p:T.Vector3)=>{u.hit.value.copy(p);u.age.value=0}}
}
export type Effects=ReturnType<typeof makeFX>
