import * as T from 'three'

type Surface='water'|'snow'

const capacity=10
const droplets=56
const expiry=.95

// Each live footprint supplies an origin and age, horizontal velocity, signed
// impulse and phase. The two instanced meshes read the same small uniform bank.
const vertexHeader=`
  uniform vec4 impacts[${capacity}];
  uniform vec4 impulses[${capacity}];
  attribute vec4 sampleID;
  varying vec3 eye;
  const float PI = 3.14159265;
  void projectPoint(vec3 p) {
    vec4 v = modelViewMatrix * vec4(p,1.);
    eye = -v.xyz;
    gl_Position = projectionMatrix * v;
  }
`

const sheetVertex=vertexHeader+`
  varying vec3 film;
  void main(){
    int id = int(sampleID.w);
    vec4 source = impacts[id], kick = impulses[id];
    float power = kick.z;
    float t = source.w / (.14 + .092 * abs(power));
    if(power <= 0. || t >= 1.){
      gl_Position = vec4(2.,2.,2.,1.);
      return;
    }
    float a = position.x, h = position.y;
    float phase = kick.w;
    vec2 dir = normalize(kick.xy + vec2(.0001,.0002));
    vec2 side = vec2(dir.y,-dir.x);
    vec2 radial = cos(a)*side + sin(a)*dir;

    // The first wet rim traces the sole. The top travels outward faster
    // than the base, then breaks into lobes and collapses under gravity.
    float wave = .5 + .22*sin(7.*a+phase) + .17*sin(11.*a-2.*phase+t)
                 + .11*cos(17.*a+phase*3.-t*2.);
    float lobe = wave*wave;
    float rise = sin(PI*pow(t,.81));
    float spread = (1.-(1.-t)*(1.-t))*(.035+.095*power);
    float lip = h*h*(.04+.06*power)*(.5+.7*wave);
    float height = (.026+.108*pow(power,1.52)) * (.38+1.42*lobe);
    vec2 sole = .056*cos(a)*side+.113*sin(a)*dir;
    vec2 offset = sole+radial*(spread*(.76+.28*wave)+lip*rise);
    offset += kick.xy*source.w*(.047+.052*h);
    vec3 local = vec3(offset.x,.005+h*height*rise,offset.y);
    film=vec3(h,wave,t);
    projectPoint(source.xyz+local);
  }
`

const sheetFragment=`
  uniform float day;
  varying vec3 film,eye;
  void main(){
    float h=film.x, wave=film.y, t=film.z;
    vec3 view=normalize(eye);
    vec3 n=normalize(cross(dFdx(eye),dFdy(eye)));
    float fresnel=pow(1.-abs(dot(view,n)),2.8);
    float sky=smoothstep(-.38,.64,reflect(-view,n).y);
    float rim=smoothstep(.79,1.,h);
    float density=smoothstep(.04,.29,wave+.44*(1.-h)-.32*t);
    float opacity=(.14+.44*fresnel+.28*rim)*density;
    opacity*=smoothstep(.0,.09,t)*(1.-smoothstep(.46,.99,t));
    vec3 water=mix(vec3(.15,.40,.51),vec3(.69,.88,1.),sky);
    vec3 colour=water*(.19+.79*day)+(.28+.92*day)*(rim+fresnel)*vec3(.69,.93,1.18);
    gl_FragColor=vec4(colour,opacity);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

const sprayVertex=vertexHeader+`
  varying vec3 surfaceNormal;
  varying vec4 scatter;
  void main(){
    int id=int(sampleID.w);
    vec4 source=impacts[id], kick=impulses[id];
    float power=abs(kick.z);
    float snow=kick.z<0.?1.:0.;
    float powder=snow*(1.-step(.25,sampleID.x));
    float age=source.w;
    vec3 rnd=fract(sampleID.xyz+kick.w*vec3(.34,.87,.135));
    if(rnd.z>.39+.33*power){
      gl_Position=vec4(2.,2.,2.,1.);
      return;
    }

    float theta=sampleID.x*2.*PI*7.+kick.w+rnd.y*.68;
    vec2 dir=normalize(kick.xy+vec2(.0001,.0002));
    vec2 side=vec2(dir.y,-dir.x);
    vec2 radial=cos(theta)*side+sin(theta)*dir;
    vec2 sole=.052*cos(theta)*side+.101*sin(theta)*dir;
    float loft=(.57+1.09*power)*(.56+.70*rnd.x)*(1.-.19*snow);
    float outward=(.47+.74*power)*(.45+.56*rnd.y);
    vec2 v=radial*outward+kick.xy*(.07+.13*rnd.y);
    float opacity, radius, elongation;
    vec3 pos,axis;
    if(powder>.5){
      // Soft snow clouds are expanding, wind-dragged 3D ellipsoids.
      float t=age/(.31+.15*power+.16*rnd.y);
      float expansion=1.-exp(-4.8*t);
      vec2 offset=sole+v*(.085+.13*power)*expansion;
      float height=(.018+.055*power)*expansion*(.46+1.2*rnd.x);
      pos=vec3(offset.x,height,offset.y);
      radius=(.04+.066*power)*(.43+.76*rnd.x)*(.3+expansion);
      elongation=.59+.27*rnd.y;
      axis=normalize(vec3(radial.x*.34,1.,radial.y*.34));
      opacity=(.24+.18*rnd.x)*smoothstep(0.,.07,t)*(1.-smoothstep(.12,1.,t));
    }else{
      // Meter-scale ballistics with one damped rebound for compacted snow.
      float flight=2.*loft/9.81;
      float life=flight*(1.+.24*snow);
      float tt=age;
      if(age>flight && snow>.5){
        tt-=flight;
        loft*=.24;
      }
      float height=.008+tt*(loft-4.905*tt);
      float vertical=loft-9.81*tt;
      float drift=mix(age,(1.-exp(-1.65*age))/1.65,snow);
      vec2 offset=sole+v*drift;
      pos=vec3(offset.x,height,offset.y);
      axis=normalize(vec3(v.x,vertical,v.y)+vec3(.0001));
      radius=(.0021+.0024*power)*(.66+1.37*rnd.y)*mix(1.,1.34,snow);
      elongation=mix(1.1+min(1.25,abs(vertical)*.41),1.07,snow);
      opacity=(.57+.41*rnd.x)*(1.-smoothstep(.72,1.,age/life));
    }
    if(opacity<.002){
      gl_Position=vec4(2.,2.,2.,1.);
      return;
    }

    vec3 ref=abs(axis.y)>.95?vec3(1.,0.,0.):vec3(0.,1.,0.);
    vec3 across=normalize(cross(ref,axis));
    mat3 basis=mat3(across,axis,cross(across,axis));
    vec3 size=vec3(1.,elongation,1.);
    // Align the ellipsoid and its normals with the ballistic trajectory.
    pos+=basis*(position*size*radius);
    surfaceNormal=normalMatrix*(basis*(position/size));
    scatter=vec4(opacity,snow,powder,pos.y);
    projectPoint(source.xyz+pos);
  }
`

const sprayFragment=`
  uniform float day;
  varying vec3 eye,surfaceNormal;
  varying vec4 scatter;
  void main(){
    if(scatter.w<.001)discard;
    vec3 n=normalize(surfaceNormal),view=normalize(eye);
    float facing=max(0.,dot(n,view));
    vec3 light=normalize(vec3(-.36,.74,.57));
    float diffuse=max(dot(light,n),0.);
    float glint=pow(max(0.,dot(n,normalize(light+view))),22.);
    float rim=pow(1.-facing,2.);
    vec3 water=mix(vec3(.32,.62,.82),vec3(.91,1.19,1.53),diffuse+.48*rim);
    water+=vec3(2.4,2.7,2.9)*glint;
    vec3 snow=mix(vec3(.45,.59,.78),vec3(1.42,1.54,1.68),.39+.61*diffuse);
    vec3 colour=mix(water,snow,scatter.y)*(.25+.75*day);
    float a=scatter.x*mix(1.,pow(facing,2.3),scatter.z);
    gl_FragColor=vec4(colour,a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

function crown(){
  const segments=64, layers=5
  const vertices:number[]=[], triangles:number[]=[]
  for(let i=0;i<=segments;i++){
    for(let k=0;k<=layers;k++){
      const a=vertices.length/3,b=a-layers-1
      vertices.push(i*2*Math.PI/segments,k/layers,0)
      if(i&&k)triangles.push(b-1,a-1,a,b-1,a,b)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setIndex(triangles)
  return geo
}

export function createSpray(world:T.Scene){
  const impacts=Array.from({length:capacity},()=>new T.Vector4())
  const impulses=Array.from({length:capacity},()=>new T.Vector4())
  const uniforms={impacts:{value:impacts},impulses:{value:impulses},day:{value:1}}
  let live=0,serial=0
  function batch(name:string,src:T.BufferGeometry,count:number,vertexShader:string,fragmentShader:string){
    const geo=new T.InstancedBufferGeometry()
    geo.setAttribute('position',src.getAttribute('position'))
    geo.setIndex(src.index)
    const ids=new Float32Array(capacity*count*4)
    for(let i=0;i<count*capacity;i++){
      const j=i%count
      ids.set([(j+.5)/count,(j*.754877666)%1,(j*.569840291)%1,Math.floor(i/count)],4*i)
    }
    geo.setAttribute('sampleID',new T.InstancedBufferAttribute(ids,4))
    const mat=new T.ShaderMaterial({
      uniforms,vertexShader,fragmentShader,transparent:true,depthWrite:false,
      side:count===1?T.DoubleSide:T.FrontSide,forceSinglePass:true
    })
    const mesh=new T.Mesh(geo,mat)
    mesh.name='weather:'+name
    mesh.frustumCulled=false
    mesh.visible=false
    mesh.renderOrder=count===1?12:13
    world.add(mesh)
    return mesh
  }
  const film=batch('impact-sheet',crown(),1,sheetVertex,sheetFragment)
  const debris=batch('impact-particles',new T.SphereGeometry(1,7,5),droplets,sprayVertex,sprayFragment)
  function sync(){
    film.visible=false
    for(let i=0;i<live;i++){
      if(impulses[i].z>0&&impacts[i].w<.14+.092*impulses[i].z)film.visible=true
    }
    debris.visible=live>0
    film.geometry.instanceCount=live
    debris.geometry.instanceCount=live*droplets
  }
  function burst(kind:Surface,x:number,y:number,z:number,vx:number,vz:number,strength:number){
    let id=live
    if(live<capacity)live++
    else{
      id=0
      for(let i=1;i<live;i++)if(impacts[i].w>impacts[id].w)id=i
    }
    const force=T.MathUtils.clamp(strength,.35,2)
    impacts[id].set(x,y,z,0)
    impulses[id].set(vx,vz,kind==='snow'?-force:force,(++serial*2.39996323)%(2*Math.PI))
    sync()
  }
  function update(dt:number,daylight:number){
    uniforms.day.value=T.MathUtils.clamp(daylight,0,1)
    for(let i=live-1;i>=0;i--){
      const time=impacts[i].w+=Math.max(0,dt)
      if(time<expiry)continue
      live--
      if(i!==live){
        impacts[i].copy(impacts[live])
        impulses[i].copy(impulses[live])
      }
    }
    sync()
  }
  function dispose(){
    for(const mesh of [film,debris]){
      world.remove(mesh)
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
    live=0
  }
  return {burst,update,dispose}
}
