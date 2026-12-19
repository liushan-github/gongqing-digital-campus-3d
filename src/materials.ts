import * as T from 'three'
import {sites, type Layer} from './data'

// Source intrinsics are 1536×1024. The master image occupies (312,177,1296,864).
export const eye=new T.Vector3(85.89,115.70,313.76)
export const aim=new T.Vector3(10.19,0,67.70)
export const survey=()=>{
  const c=new T.PerspectiveCamera(32.44,1.5,.14,1500)
  c.position.copy(eye);c.lookAt(aim);c.updateMatrixWorld()
  return c
}
const source=survey()
export const baseMatrix=new T.Matrix4().multiplyMatrices(source.projectionMatrix,source.matrixWorldInverse)
export function unproject(x:number,y:number,h:number){
  const dir=new T.Vector3((x-312)/648-1,1-(y-177)/432,0).unproject(source).sub(eye)
  return dir.multiplyScalar((h-eye.y)/dir.y).add(eye)
}

const declarations=`
varying vec3 vCampus;
varying vec3 vLocal;
varying vec4 vSource;
uniform float clockSec, hologram, layerID, blendRef, age, surface;
uniform vec3 hit;
uniform vec4 region[8];
uniform sampler2D aerial;
float band(float x,float w){return 1.0-smoothstep(0.0,w,abs(x));}
float grid(float n){
  float width=max(fwidth(n),.0001);
  return (1.-smoothstep(0.,width*1.2,abs(fract(n+.5)-.5)))*(1.-smoothstep(.15,.65,width));
}
`
const composite=`
  vec3 p=vCampus;
  vec2 refUV=vSource.xy/vSource.w*.5+.5;
  vec2 safe=min(refUV,1.-refUV);
  vec3 base=gl_FragColor.rgb;
  if(surface==1.0){
    float drift=sin(p.x*.4+p.z*.23+clockSec*.45)*1.3+sin(p.z*.68-p.x*.75-clockSec*.38);
    float wave=sin(p.x*1.9+clockSec*1.3+p.z*5.3+drift)*.34+sin(p.z*3.7-clockSec*1.15+p.x*.39+drift)*.33+sin(p.z*9.+p.x*1.3+clockSec+drift)*.18;
    refUV+=vec2(.0006,.0011)*wave;
    base=mix(vec3(.055,.235,.283),vec3(.32,.56,.64),.35+.33*wave+.28*pow(1.-abs(normalize(cameraPosition-p).y),4.));
    base+=vec3(.41,.64,.79)*smoothstep(.69,.91,wave)*.3;
  }
  if(blendRef>0.001 && vSource.w>0. && min(safe.x,safe.y)>0.){
    vec3 albedo=texture2D(aerial,refUV).rgb;
    base=mix(base,albedo,blendRef*smoothstep(0.,.040,min(safe.x,safe.y)));
  }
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
    base=mix(base,heat,mass*.56);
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
  if(surface==4.)gl_FragColor.a*=1.-blendRef;\n  gl_FragColor.rgb=base;
`
export function makeFX(texture:T.Texture){
  // Projected RGB is sampled in display space, after physical lighting and fog.
  texture.colorSpace=T.NoColorSpace
  const u={clockSec:{value:0},age:{value:9},hit:{value:new T.Vector3()},blendRef:{value:1},
    hologram:{value:0},layerID:{value:0},aerial:{value:texture},surveyVP:{value:baseMatrix},
    region:{value:sites.map(s=>new T.Vector4(s.x,s.z,s.radius,0))}}
  function prepare(m:T.MeshLambertMaterial,surface=0){
    m.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,u,{surface:{value:surface}})
      shader.vertexShader='varying vec3 vCampus,vLocal;varying vec4 vSource;uniform mat4 surveyVP;\n'+shader.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        vec4 pos=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          pos=instanceMatrix*pos;
        #endif
        vLocal=position; vCampus=(modelMatrix*pos).xyz;
        vSource=surveyVP*vec4(vCampus,1.);
      `)
      shader.fragmentShader=declarations+shader.fragmentShader.replace('#include <fog_fragment>','#include <fog_fragment>\n'+composite)
    }
    m.customProgramCacheKey=()=>'campus-v1'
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
