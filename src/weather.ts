import * as T from 'three'
import {random} from './surfaces'
import type {Effects} from './materials'

export type Climate={minutes:number,weather:'clear'|'cloud'|'rain'|'snow'|'mist'}
const weatherModel={
  // Overcast, visibility falloff, wind, and reflected skylight
  clear:[0,.00108,.32,1],cloud:[.63,.00184,.55,.86],rain:[.96,.00254,1,.72],
  snow:[.88,.00223,.6,.97],mist:[.76,.00368,.18,.97]
}
const smooth=T.MathUtils.smoothstep
const sunColor=new T.Color(),cool=new T.Color(),fog=new T.Color()
export function illuminate(scene:T.Scene,sun:T.DirectionalLight,skyLight:T.HemisphereLight,renderer:T.WebGLRenderer,fx:Effects){
  const u=fx.u
  // Direction is from the paving towards the sun. Day length is an illustrative
  // twelve-hour cycle. Keep the shadow camera above the ground at twilight.
  return ({minutes,weather}:Climate,altitude:number)=>{
    const [cloud,density,wind,skyGain]=weatherModel[weather]
    const arc=Math.PI*(minutes/60-6)/12,alt=Math.sin(arc)
    const day=smooth(alt,-.235,.19),noon=smooth(alt,0,.85),warm=day*(1-smooth(alt,.085,.58))*(1-cloud)
    const light=smooth(alt,.003,.32)
    const night=1-day
    const angle=alt<-.235?-.56:Math.cos(arc)
    sun.position.set(angle,Math.max(.16,alt*.97),.39+.17*noon).normalize().multiplyScalar(373)
    u.sunDir.value.copy(sun.position).normalize()
    u.daylight.value=day
    u.lampStrength.value=Math.max(1-smooth(alt,-.11,.32),cloud*.39)
    u.sunset.value=warm
    u.clouds.value=cloud
    u.wind.value=wind
    sun.color.copy(sunColor.set(0xff9457).lerp(cool.set(0xfff1d8),smooth(alt,0,.69))).lerp(cool.set(0x9bbdff),night)
    sun.intensity=(.14+.33*night+light*(3.85+.75*noon))*(1-.93*cloud)
    skyLight.color.set(0x7099ed).lerp(cool.set(0xc1dcff),day).lerp(cool.set(0xd8e6fb),cloud*day)
    skyLight.groundColor.set(0x747b86).lerp(cool.set(0xcbb698),day)
    skyLight.intensity=.32+skyGain*day*(.665+cloud*.965+noon*.095)
    scene.environmentIntensity=.068+day*(.308-.01*cloud)
    renderer.toneMappingExposure=1.01+night*.16-.06*noon
    fog.set(0x0c1b36).lerp(cool.set(0x8facbe),day).lerp(cool.set(0xffb187),warm*.69)
    fog.lerp(cool.set(weather==='snow'?0xe3eaf1:weather==='rain'?0x728b9d:0xb3c2ca),cloud*day)
    const volume=scene.fog as T.FogExp2
    volume.color.copy(fog)
    volume.density=density*(1+night*.27)*(1+(1-smooth(altitude,4,94))*cloud*(weather==='mist'?2.55:1.18))
  }
}

// Camera-centred moving volume in world coordinates. A wrap is only visible
// outside the falloff radius. Render elongated drops along projected velocity.
export function precipitation(world:T.Scene,fx:Effects){
  const n=12400,r=random(6198),attr=new Float32Array(n*4)
  for(let i=0;i<attr.length;i++)attr[i]=r()
  const strip=new T.PlaneGeometry(1,1),geo=new T.InstancedBufferGeometry()
  geo.setIndex(strip.index)
  geo.setAttribute('position',strip.getAttribute('position'))
  geo.setAttribute('seed',new T.InstancedBufferAttribute(attr,4))
  geo.instanceCount=n
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,toneMapped:false,
    uniforms:{...fx.u},
    vertexShader:`
      attribute vec4 seed;
      varying vec2 coords;
      varying float alpha;
      uniform float clockSec, flakes, daylight;
      void main(){
        float snow=flakes;
        float scale=1.+smoothstep(4.,123.,cameraPosition.y)*4.;
        vec3 span=vec3(34.,21.,34.)*scale;
        float t=clockSec*(.7+.67*seed.w);
        vec3 velocity=mix(vec3(-2.5,-15.,.9),vec3(-.54,-1.27,.15),snow);
        vec3 gust=vec3(sin(6.28*seed.x+t*.81),0.,cos(5.*seed.y+t*.72))*snow*.68;
        vec3 d=mod(seed.xyz*span+(velocity*t+gust)*scale-cameraPosition+span*.5,span)-span*.5;
        vec3 pt=cameraPosition+d;
        float dist=length(d/scale);
        alpha=(1.-smoothstep(11.3,17.,dist))*smoothstep(.65,2.2,dist)*smoothstep(.05,.32,pt.y);
        if(pt.y<3.44&&abs(pt.x+58.)<2.51&&abs(pt.z-82.)<55.)alpha=0.;
        alpha*=mix(.31,.91,snow)*(.48+.52*seed.w)*(.78+.22*daylight);
        vec4 v=viewMatrix*vec4(pt,1.);
        vec2 streak=(viewMatrix*vec4(velocity,0.)).xy;
        vec2 along=normalize(mix(streak,vec2(0.,1.),snow)+vec2(.0001));
        float w=scale*(.012+.042*seed.w)*mix(.44,1.32,snow);
        float h=mix((.17+.32*seed.w)*scale,w,snow);
        v.xy+=vec2(along.y,-along.x)*position.x*w+along*position.y*h;
        coords=position.xy*2.;
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`
      varying vec2 coords;
      varying float alpha;
      uniform float flakes;
      void main(){
        float a=1.-smoothstep(.26,1.,length(coords));
        gl_FragColor=vec4(mix(vec3(.75,.88,.98),vec3(.97,.99,1.),flakes),alpha*a);
      }`
  })
  const mesh=new T.Mesh(geo,mat)
  mesh.name='weather:precipitation'
  mesh.renderOrder=15
  mesh.frustumCulled=false
  mesh.visible=false
  world.add(mesh)
  return (weather:Climate['weather'])=>{mesh.visible=weather==='rain'||weather==='snow'}
}

export const skyFragment=`
  uniform sampler2D cloudMap;
  varying vec3 worldRay;
  uniform float daylight,clouds,sunset,clockSec;
  uniform vec3 sunDir;
  float starNoise(vec2 p){
    vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
  }
`
export const skyPaint=`
  vec3 d=normalize(worldRay);
  vec2 coord=vec2(vMapUv.x+clockSec*.00032*(.1+clouds),.537+max(0.,vMapUv.y-.5)*.89);
  vec3 photo=texture2D(map,coord).rgb;
  float l=dot(photo,vec3(.25,.67,.08));
  float above=smoothstep(-.16,.55,d.y);
  float alongSun=max(dot(d,sunDir),0.);
  vec3 sky=mix(vec3(.78,.87,.95),vec3(.12,.38,.78),above)*(.39+1.05*l);
  sky=mix(sky,photo*vec3(1.26,1.19,1.12),.54);
  // Keep the high-frequency cloud detail from the linear panorama. The
  // sun disk follows the same astronomical direction as the shadow pass.
  vec3 cloud=texture2D(cloudMap,vec2(coord.x+.203,max(.505,vMapUv.y))).rgb;
  float lum=dot(cloud,vec3(.213,.715,.072));
  cloud*=min(1.,1.65/max(.001,lum));
  vec3 daySky=mix(cloud*vec3(.75,.962,1.18),vec3(.51,.66,.81),.28*exp(-8.*max(0.,d.y)));
  sky=mix(sky,daySky,.94*daylight*(1.-sunset*.92));
  sky=mix(sky,vec3(.34,.43,.52)*(.48+1.1*l),clouds);
  sky=mix(vec3(.014,.032,.085)*(.32+.68*l),sky,daylight);
  sky=mix(sky,vec3(1.,.379,.132),sunset*(.18+.58*pow(alongSun,4.))*(1.-above));
  float solar=pow(alongSun,24.)*.33+pow(alongSun,570.)*.66+smoothstep(.99978,.99993,alongSun)*2.;
  sky+=vec3(1.,.74,.47)*solar*daylight*(1.-clouds);
  if(daylight<.9){
    vec2 v=vMapUv*vec2(1580.,790.);
    float star=starNoise(floor(v));
    sky+=vec3(.69,.85,1.)*smoothstep(.997,1.,star)*(1.-smoothstep(.07,.52,length(fract(v)-.5)))*(1.-daylight)*(1.-clouds)*above;
  }
  diffuseColor.rgb=mix(mix(vec3(.012,.023,.05),vec3(.50,.61,.72),daylight),sky,smoothstep(-.11,.13,d.y));
`
