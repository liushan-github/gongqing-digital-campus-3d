import * as T from 'three'
import type {Effects} from './materials'
import {paint,random} from './surfaces'
import {drawNationalFlag,field,hoistX,mast,flagBounds} from './nationalFlag'
import {createFlagCloth,cols,rows} from './flagCloth'

// A tile of alternating warp/weft bundles. Store their slope in RG and
// uneven yarn density in A. Mipmaps prefilter both as the flag recedes.
function ripstop(){
  const n=256,r=random(501),data=new Uint8Array(n*n*4)
  const index=(x:number,y:number)=>(x&255)+n*(y&255)
  const yarn=Float32Array.from({length:n*2},()=>r()-.5)
  // Slubs vary more slowly than the weave and remain just visible from a
  // few metres away, without a screen-space grain pattern.
  const slub=Float32Array.from({length:32*32},()=>r()-.5)
  const height=new Float32Array(n*n)
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const k=index(x,y)
    const u=x*Math.PI/8,v=y*Math.PI/8
    const over=.5+.5*Math.cos(u)*Math.cos(v)
    const grain=slub[(x>>3)+32*(y>>3)]
    const streak=yarn[x>>4]+yarn[n+(y>>4)]
    height[k]=over*Math.cos(2*u)+(1-over)*Math.cos(2*v)+.1*r()+.37*grain
    data[k*4+3]=Math.round(128+31*height[k]+29*(yarn[x]+yarn[n+y])+56*grain+23*streak)
  }
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const k=4*index(x,y)
    data[k]=128+64*(height[index(x-1,y)]-height[index(x+1,y)])
    data[k+1]=128+64*(height[index(x,y-1)]-height[index(x,y+1)])
    data[k+2]=255
  }
  const weave=new T.DataTexture(data,n,n)
  weave.wrapS=weave.wrapT=T.RepeatWrapping
  weave.magFilter=T.LinearFilter;weave.minFilter=T.LinearMipmapLinearFilter
  weave.repeat.set(30,20)
  weave.generateMipmaps=true;weave.anisotropy=4;weave.needsUpdate=true
  return weave
}

function clothMaterial(fx:Effects){
  const print=paint(960,640,drawNationalFlag)
  print.name='五星红旗'
  const mat=new T.MeshPhysicalMaterial({
    map:print,normalMap:ripstop(),normalScale:new T.Vector2(.21,.21),
    roughness:.78,side:T.DoubleSide,sheen:.34,sheenColor:0xffc7af,sheenRoughness:.72
  })
  // Keep the flag opaque in the depth buffer. Transmitted light is diffuse
  // sunlight through the fibres, not a transparent view of the background.
  mat.onBeforeCompile=s=>{
    s.uniforms.flagDay=fx.u.daylight
    s.uniforms.flagWet=fx.u.wetness
    s.vertexShader='attribute float foldDepth; varying float vFold;\n'+s.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvFold=foldDepth;')
    s.fragmentShader='uniform float flagDay,flagWet; varying float vFold;\n'+s.fragmentShader
      .replace('#include <map_fragment>',`
        #include <map_fragment>
        vec4 yarn=texture2D(normalMap,vNormalMapUv);
        vec2 edgeMetres=min(vMapUv,1.-vMapUv)*vec2(${field.width.toFixed(3)},${field.height.toFixed(3)});
        float edge=min(edgeMetres.x,edgeMetres.y);
        float aa=max(.0006,fwidth(edge));
        float hem=1.-smoothstep(.018-aa,.018+aa,edge);
        float stitch=1.-smoothstep(0.,.002+aa,abs(edge-.014));
        stitch*=min(1.,.0025/aa);
        // Fade the thread pitch before it drops below two pixels.
        float stitchAlong=(edgeMetres.x<edgeMetres.y?vMapUv.y*1.92:vMapUv.x*2.88);
        float thread=sin(570.*stitchAlong)*(1.-smoothstep(.002,.0055,aa));
        float density=(yarn.a-.5)*.66;
        float pocket=smoothstep(.002,.059,vFold*(gl_FrontFacing?1.:-1.));
        diffuseColor.rgb*=(.87+density)*(1.-.075*hem-(.31+.19*thread)*stitch-.32*pocket-.07*flagWet);
      `)
      .replace('#include <normal_fragment_maps>',`
        normal=normalize(tbn*vec3((yarn.xy*2.-1.)*normalScale,1.));
      `)
      .replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        roughnessFactor-=.14*flagWet+.08*density;
      `)
      .replace('#include <opaque_fragment>',`
        #if NUM_DIR_LIGHTS > 0
          // Light 0 is the campus sun, including its cloud attenuation and
          // warm/cool tint. Its direction and the double-sided normal are in
          // view space. A folded hem has multiple layers of dyed fabric.
          vec3 L=directionalLights[0].direction;
          float back=saturate(-dot(normal,L));
          float forward=pow(saturate(dot(-L,normalize(vViewPosition))),4.);
          float through=back*(.155+.18*forward)*(1.-.79*hem)*(1.-.62*pocket);
          outgoingLight+=diffuseColor.rgb*directionalLights[0].color*flagDay*
            through*(1.-.21*flagWet)*(1.-.6*density);
        #endif
        #include <opaque_fragment>
      `)
  }
  mat.customProgramCacheKey=()=>'campus-fabric-v2'
  return mat
}

export function campusFlag(world:T.Scene,fx:Effects){
  const cloth=createFlagCloth()
  const geo=new T.PlaneGeometry(field.width,field.height,cols,rows)
  const dynamic=(data:Float32Array,size:number)=>new T.BufferAttribute(data,size).setUsage(T.DynamicDrawUsage)
  const position=dynamic(cloth.positions,3),normal=dynamic(cloth.normals,3),fold=dynamic(cloth.curvature,1)
  geo.setAttribute('position',position)
  geo.setAttribute('normal',normal)
  geo.setAttribute('foldDepth',fold)
  geo.boundingSphere=new T.Sphere(new T.Vector3(),Math.hypot(field.width/2,
    field.height/2+flagBounds.drop,flagBounds.sway))
  const mesh=new T.Mesh(geo,clothMaterial(fx))
  mesh.name='五星红旗'
  mesh.position.set(hoistX+field.width/2,mast.top-field.height/2,mast.z)
  mesh.receiveShadow=true
  world.add(mesh)
  return ()=>{
    if(cloth.update(fx.u.clockSec.value,fx.u.wind.value)){
      position.needsUpdate=normal.needsUpdate=fold.needsUpdate=true
    }
    return cloth.state
  }
}
