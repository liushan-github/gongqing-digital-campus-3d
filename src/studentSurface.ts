import * as T from 'three'

// One seamless detail tile for the two suits. R/G hold tangent slope,
// B the knit, and A a separate pore map. Mips filter all four together.
function textile(){
  const size=256,texels=new Uint8Array(size*size*4)
  const h=new Float32Array(size*size)
  let seed=52827
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const at=(x:number,y:number)=>((y&255)*size+(x&255))
  const cycle=Math.PI/4
  const row=Array.from({length:size},()=>random()-.5)
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=x*cycle,v=y*cycle
    const twill=.5+.46*Math.sin(u-v*.5)
    const rib=Math.cos(.5*v)*Math.sin(u*.25)
    const knit=twill*Math.sin(u)+(.98-twill)*Math.sin(v+.4*rib)
    h[at(x,y)]=.72*knit+.18*rib+.13*(row[x]+row[y])+.33*(random()-.5)
  }
  const pack=(v:number)=>Math.min(255,Math.max(0,Math.round(127.5+v*127.5)))
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=at(x,y)*4
    texels[i]=pack(h[at(x-1,y)]-h[at(x+1,y)])
    texels[i+1]=pack(h[at(x,y-1)]-h[at(x,y+1)])
    texels[i+2]=pack(h[i/4])
    texels[i+3]=pack(random()>.93?-.92:.32*(random()-.27))
  }
  const t=new T.DataTexture(texels,size,size)
  t.name='校服织纹和皮肤细节'
  t.wrapS=t.wrapT=T.RepeatWrapping
  t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter
  t.generateMipmaps=true
  t.needsUpdate=true
  return t
}

const cloth=textile()
// Diagonal tension lines follow the opposing hip and shoulder rotations.
// Evaluate displacement and its slopes together in bind space. Applying the
// inverse-transpose shear here lets skinning and the normal map follow them.
const tensionVertex=/* glsl */`
  float fabricDepth=0.;
  if(position.y>.521 && position.y<.761 && position.z<.011){
    float x=position.x, y=position.y, ax=abs(x);
    float pull=studentDrape.z;
    float bounce=studentDrape.y;
    float twist=studentDrape.x;
    float flank=clamp(x*12.,-1.,1.);
    float panel=smoothstep(.025,.063,-position.z)*(1.-smoothstep(.071,.108,ax))
      *smoothstep(.524,.569,y)*(1.-smoothstep(.7,.759,y));
    float gather=y-.59+x*(.23*pull-.11*twist)+.008*bounce;
    float tension=y-.656-x*(.43*pull+.12*twist)-.57*x*x;
    float ridge=gather*112.+x*9.;
    float diagonal=tension*87.-x*24.;
    float a=panel*(.00175+.00085*flank*pull)*(1.-smoothstep(.009,.079,abs(gather)));
    float b=panel*(.00072+.00156*abs(pull))*(1.-smoothstep(.012,.080,abs(tension)));
    float arm=smoothstep(.10,.142,ax)*smoothstep(.523,.555,y)
      *(1.-smoothstep(.625,.688,y))*(1.-smoothstep(-.032,.011,position.z));
    float bend=sign(x)*pull;
    float elbow=(y-.606)*(159.+bend*17.)+ax*69.+1.18*bend+.71*bounce;
    float c=arm*(.00194+.00085*bend);
    fabricDepth=a*sin(ridge)+b*sin(diagonal)+c*sin(elbow);
    vec2 slope=a*cos(ridge)*vec2(112.*(.23*pull-.11*twist)+9.,112.)
      +b*cos(diagonal)*vec2(-87.*(.43*pull+.12*twist+1.14*x)-24.,87.)
      +c*cos(elbow)*vec2(sign(x)*69.,159.+bend*17.);
    objectNormal.xy+=objectNormal.z*slope;
  }
  // Trouser fabric bunches behind the flexing knee. The folds fan out
  // towards the side seam and flatten again on the supporting leg.
  if(position.y>.174&&position.y<.341&&position.z<.005){
    float x=position.x, y=position.y;
    float flex=clamp(.48+.72*sign(x)*studentDrape.z+.16*studentDrape.y,.0,1.);
    float inset=abs(x)-.055;
    float level=y-mix(.258,.248,studentStyle)+.009*flex;
    float denim=smoothstep(-.005,.026,-position.z)*(1.-smoothstep(.024,.067,abs(level)))
      *(1.-smoothstep(.019,.053,abs(inset)));
    float valley=(level*(146.+34.*flex)+inset*39.+.63*flex);
    float crease=denim*(.00031+.00183*flex);
    fabricDepth+=crease*sin(valley);
    objectNormal.xy+=objectNormal.z*crease*cos(valley)*vec2(sign(x)*39.,146.+34.*flex);
  }
`
// Work before skinning so the edges follow the elbows, hips and neck. Fade
// to zero at the wrist, waistband seam and hair tie, which remain anchored.
const drapeVertex=/* glsl */`
  vBindPoint=position;
  transformed.z-=fabricDepth;
  float lateral=abs(position.x);
  float sideSign=sign(position.x);
  float hem=smoothstep(.503,.543,position.y)*(1.-smoothstep(.557,.646,position.y))
    *(1.-smoothstep(.095,.131,lateral));
  transformed.y+=hem*(.0041*studentDrape.y+.084*position.x*studentDrape.x);
  transformed.z+=hem*(.074*position.x*studentDrape.z+.0018*studentDrape.y);
  float sleeve=smoothstep(.102,.142,lateral)*smoothstep(.501,.547,position.y)
    *(1.-smoothstep(.588,.677,position.y));
  transformed.z+=sleeve*sideSign*studentDrape.x*.004;
  transformed.y+=sleeve*(.0024*studentDrape.y+.0036*sideSign*studentDrape.z);
  // The tie sits at y=.897. Keep the nape and collar out of the mask.
  float lengthAlong=clamp((.897-position.y)*13.,0.,1.);
  float tail=studentStyle*smoothstep(.052,.069,-position.z)
    *smoothstep(.807,.828,position.y)*(1.-smoothstep(.019,.031,lateral));
  float swing=mix(studentDrape.x*.64,studentDrape.w,lengthAlong);
  float arc=tail*lengthAlong*lengthAlong;
  transformed.x+=arc*swing*.023;
  transformed.z-=arc*(.009*abs(swing)+.004*(studentDrape.y+abs(studentDrape.y)));
  transformed.y+=arc*swing*swing*.0041;
`
const surface=/* glsl */`
varying vec3 vBindPoint;
uniform sampler2D studentDetail;
uniform float studentStyle;
uniform vec4 studentDrape;

float softOval(vec2 p,vec2 r){
  vec2 q=p/r;
  return 1.-smoothstep(.44,1.,dot(q,q));
}

// A filtered cross-section through the swept hair. Fade the modulation
// before a strand shrinks to sub-pixel size instead of sparkling in motion.
float strands(float phase){
  float width=fwidth(phase);
  return sin(phase)*(1.-smoothstep(1.15,3.1,width));
}
`

const classify=/* glsl */`
  vec3 bindP=vBindPoint;
  float s=studentStyle;
  vec3 base=diffuseColor.rgb;
  float warm=base.r-base.b;
  float brightness=dot(base,vec3(.21,.72,.07));
  float forehead=smoothstep(.824,.841,bindP.y);
  float fingerZone=smoothstep(.12,.143,abs(bindP.x))*(1.-smoothstep(.465,.54,bindP.y));
  float skinTint=smoothstep(.025,.115,warm)*smoothstep(.04,.23,base.r);
  float skin=max(smoothstep(.765,.792,bindP.y),fingerZone)*skinTint;
  float hair=smoothstep(.868,.889,bindP.y)*(1.-smoothstep(.066,.175,brightness))*(1.-skinTint);
  float brows=(1.-smoothstep(.031,.042,abs(bindP.x)))*smoothstep(.892,.907,bindP.y)*(1.-smoothstep(.92,.931,bindP.y))*smoothstep(.012,.024,bindP.z);
  hair*=1.-brows;
  float clothMask=(1.-smoothstep(.804,.841,bindP.y))*smoothstep(.05,.083,bindP.y)*(1.-skin);
  float thread=clothMask*(1.-smoothstep(.18,.55,metalnessFactor));
  float nearDetail=1.-smoothstep(1.9,5.4,length(vViewPosition));
  // Keep the baked seam, brow and lip edges in the original textures. This
  // isolated high band is clamped so that black folds never turn into halos.
  vec3 softBase=texture2D(map,vMapUv,1.75).rgb*diffuse;
  vec3 edge=clamp((base-softBase)/(base+softBase+.035),vec3(-.41),vec3(.41));
  base*=1.+edge*(.45+.25*forehead)*nearDetail;
  vec4 micro=texture2D(studentDetail,vMapUv*24.)*2.-1.;
  float pore=texture2D(studentDetail,vMapUv*3.3).a*2.-1.;
  float jeans=1.-smoothstep(.455,.55,bindP.y);
  base*=1.+thread*(.15+.07*jeans)*micro.b;
  base*=1.+skin*(.067*pore+.018*micro.a);

  // Pin the yoke and gathered ribbing to the unskinned panels. The edge
  // fades into the body of the cloth as the stitches become sub-pixel.
  vec2 panelP=bindP.xy;
  float panelX=abs(panelP.x);
  float panelMask=thread*(1.-smoothstep(-.037,-.01,bindP.z))
    *(1.-smoothstep(.078,.109,panelX))*smoothstep(.535,.561,panelP.y)
    *(1.-smoothstep(.751,.789,panelP.y));
  float yoke=panelP.y-.733+1.45*panelX*panelX;
  float piping=.083-.009*sin((panelP.y-.543)*15.)-panelX;
  float seam=min(-yoke,piping);
  float seamWidth=max(.00015,fwidth(seam));
  float seamFade=1.-smoothstep(.003,.008,seamWidth);
  float valley=1.-smoothstep(.0003,.0012+seamWidth,abs(seam));
  float welt=1.-smoothstep(.0001,.0007+seamWidth,abs(seam-.0024));
  float stitchPhase=(panelP.x+panelP.y)*1550.;
  float stitching=welt*(.235+.182*strands(stitchPhase));
  float gathering=panelP.y-.574+.006*sin(panelP.x*49.+s)+.07*panelP.x*studentDrape.x+.004*studentDrape.y;
  float foldMask=1.-smoothstep(.008,.067,abs(gathering));
  float crease=strands(gathering*182.+panelX*14.)+.43*strands(gathering*354.-panelP.x*64.);
  float rollShade=foldMask*crease*(.095+1.68*panelX);
  base*=1.+panelMask*(rollShade+seamFade*(stitching-.33*valley));
  float cuff=thread*smoothstep(.103,.14,panelX)*smoothstep(.50,.538,panelP.y)
    *(1.-smoothstep(.59,.68,panelP.y));
  float compression=sign(panelP.x)*studentDrape.z;
  float cuffFold=197.*panelP.y+64.*bindP.z+panelX*36.+compression*1.76;
  base*=1.+cuff*(.077+.042*compression)*strands(cuffFold);
  roughnessFactor=clamp(roughnessFactor-panelMask*(.054*welt*seamFade+.15*rollShade),.2,1.);

  // Each student's bind pose is constant even while seated or waving. The
  // projected eye offsets below are in those two GLBs' local coordinates.
  vec2 face=vec2(bindP.x,.98-bindP.y)*5000.;
  float front=smoothstep(.013,.027,bindP.z);
  float imgSide=step(0.,face.x);
  vec2 target=mix(vec2(mix(-78.,82.,imgSide),355.5),vec2(mix(-87.,87.,imgSide),360.),s);
  vec2 eyeP=face-target;
  float eye=front*softOval(eyeP,vec2(mix(36.,39.,s),mix(10.5,13.,s)));
  float radial=length(eyeP);
  float pupil=1.-smoothstep(5.,7.2,radial);
  float iris=eye*(1.-smoothstep(12.5,15.2,radial));
  float eyeClose=nearDetail*eye;
  float irisClose=nearDetail*iris;
  float eyelid=smoothstep(-10.,4.,eyeP.y);
  float irisBand=smoothstep(7.,10.,radial)*(1.-smoothstep(10.,14.,radial));
  base*=1.+.17*(eyeClose-irisClose);
  base=mix(base,clamp(base*.54+vec3(.026,.010,.004)*eyelid*(1.+irisBand),.002,.14),irisClose*.82);
  base=mix(base,vec3(.004,.0028,.0026),irisClose*pupil*.78);
  float glint=softOval(eyeP-vec2(-4.1,-2.3),vec2(2.25,2.65));
  glint+=.32*softOval(eyeP-vec2(4.5,3.),vec2(1.45,1.18));
  glint*=irisClose;
  float lips=front*softOval(face-vec2(0.,mix(525.,534.,s)),vec2(71.,23.));
  float cheek=front*softOval(vec2(abs(face.x)-112.,face.y-429.),vec2(65.,48.));
  base*=1.+skin*(vec3(.022,-.052,-.038)*cheek+vec3(.035,-.027,-.021)*lips);
  float collarShade=1.-.12*skin*softOval(face-vec2(0.,666.),vec2(144.,58.));
  base*=collarShade;

  // Stream lines turn in from the temples towards the crown. The original
  // large locks and normals are retained, including the tied-back hair.
  float arch=bindP.x*(1.+1.8*(.98-bindP.y))+.010*sin(bindP.y*58.+bindP.x*33.)+.008*bindP.z;
  float fibre=strands(arch*5570.)+.48*strands(arch*8730.+bindP.y*26.);
  fibre*=hair*nearDetail;
  base*=1.+fibre*.17;
  diffuseColor.rgb=max(base,vec3(0.));
  // Painted colour maps have a little metal contamination on cheeks and cloth.
  // Preserve the high metallic response of the snaps and zipper hardware.
  metalnessFactor*=smoothstep(.12,.47,metalnessFactor);
  roughnessFactor=mix(roughnessFactor,.745+.065*jeans+.058*micro.b,thread*.77);
  roughnessFactor=mix(roughnessFactor,.555-.065*lips+.035*pore,skin*.76);
  roughnessFactor=mix(roughnessFactor,.495+.049*fibre,hair*.61);
  roughnessFactor=mix(roughnessFactor,.385,eyeClose*.75);
  roughnessFactor=clamp(roughnessFactor,.29,.94);
`

const finish=/* glsl */`
  // Broad, low-intensity fibre reflection on the rim of the woven jacket.
  // Skin picks up warm diffuse bounce, eyes reflect the available key light.
  float rim=1.-saturate(dot(normal,normalize(vViewPosition)));
  vec3 tint=totalDiffuse/(diffuseColor.rgb+.075);
  outgoingLight+=tint*rim*rim*(thread*vec3(.029,.032,.035)+skin*vec3(.073,.026,.015));
  // The baked head has steep creases along the eyelids and roots. Limit
  // the specular lobe there, especially under a sharp backlight.
  vec3 softened=totalSpecular/(1.+totalSpecular*8.);
  outgoingLight-=forehead*(totalSpecular-softened)*.985;
  outgoingLight+=glint*vec3(.82,.81,.75)*min(1.23,.035+length(tint)*3.9);
`

// A material subclass keeps the shader when SkeletonUtils duplicates the
// lecturer. Both avatars use the same program and all original skin weights.
class StudentMaterial extends T.MeshStandardMaterial{
  readonly detail=cloth
  drape=new T.Vector4(0,0,0,0)
  override customProgramCacheKey(){return 'campus-student-textile-v4'}
  override onBeforeCompile(shader:Parameters<T.Material['onBeforeCompile']>[0]){
    shader.uniforms.studentDetail={value:this.detail}
    shader.uniforms.studentStyle={value:this.userData.studentStyle}
    shader.uniforms.studentDrape={value:this.drape}
    shader.vertexShader='varying vec3 vBindPoint;\nuniform vec4 studentDrape;\nuniform float studentStyle;\n'
      +shader.vertexShader
        .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n'+tensionVertex)
        .replace('#include <begin_vertex>','#include <begin_vertex>\n'+drapeVertex)
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>','#include <common>\n'+surface)
      .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n'+classify)
      .replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        #ifdef USE_NORMALMAP_TANGENTSPACE
          normal=normalize(normal+tbn*vec3(micro.rg*thread*.16+vec2(micro.a,pore)*skin*.052+vec2(fibre*.044,0.),0.));
        #endif`)
      .replace('#include <opaque_fragment>',finish+'\n#include <opaque_fragment>')
  }
}

export function studentSurface(source:T.Material,female:boolean,anisotropy:number,drape?:T.Vector4){
  if(!(source instanceof T.MeshStandardMaterial)||!source.map||!source.normalMap)return source
  const material=new StudentMaterial().copy(source)
  if(drape)material.drape=drape
  material.userData.studentStyle=Number(female)
  for(const tex of [material.map,material.normalMap,material.roughnessMap]){
    if(tex)tex.anisotropy=Math.min(4,anisotropy)
  }
  material.normalScale.multiplyScalar(1.08)
  return material
}
