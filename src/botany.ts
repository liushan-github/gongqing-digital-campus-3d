import type * as T from 'three'
import type {Effects} from './materials'

// Applied in linear space, after direct lights and before tone mapping. The
// small-scale albedo and normals come from the original scanned surfaces.
export const botanicalLight=/* glsl */`
  #ifdef LAWN
    {
      // Sample two unrelated orientations of the dry-grass scan to break up
      // repetition. The coarser layer describes uneven irrigation and mowing.
      mat2 twist=mat2(.8,.6,-.6,.8);
      vec2 field=twist*wp.xz;
      float patchTone=texture2D(map,field*.023+vec2(.13,.75),3.6).g;
      float stalks=texture2D(map,twist*field*.163,1.2).r;
      float shade=smoothstep(.146,.301,patchTone*.69+stalks*.225);
      float growth=.77+.28*shade+.12*clamp((stalks-.18)*3.,0.,1.);
      vec3 pigment=mix(vec3(.202,.485,.338),vec3(.352,.642,.32),shade);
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
      // Distant cutouts are crossed, so their planar normals do not describe
      // a real crown. Light them with the height of each leaf above its roots.
      float exposure=smoothstep(-.36,.49,vLocal.y);
      float tint=.86+.13*sin(wp.x*.18+wp.z*.25)+.055*cos(wp.z*.47);
      outgoingLight=mix(outgoingLight*.33,
        diffuseColor.rgb*vec3(.80,.93,.92)*(.14+.83*daylight)*tint*(.56+.56*exposure),.91);
    }
  #endif
  #ifdef FOLIAGE
    {
      vec3 viewDirPlant=normalize(cameraPosition-wp);
      vec3 leafNormal=inverseTransformDirection(normal,viewMatrix);
      float back=max(0.,dot(viewDirPlant,-sunDir));
      float thin=.31+.69*max(0.,dot(leafNormal,-sunDir));
      float sunThrough=daylight*thin*(.19+.94*pow(back,3.5));
      float skyFill=.68+.32*smoothstep(1.,9.,wp.y);
      vec3 scatter=vec3(.37,.48,.42)*skyFill*(.116+.884*daylight);
      scatter+=vec3(1.18,.88,.40)*sunThrough*(1.-.46*wetness);
      // KTX atlas colours are multiplied by per-leaf ambient occlusion.
      outgoingLight=outgoingLight*1.06+diffuseColor.rgb*scatter;
      float gloss=pow(max(0.,dot(reflect(-sunDir,leafNormal),viewDirPlant)),24.);
      outgoingLight+=gloss*daylight*(.007+.053*wetness)*vec3(1.,.93,.7);
    }
  #endif
  #ifdef HEDGE
    {
      float topLeaf=smoothstep(-.04,.97,wp.y);
      float colour=.87+.095*sin(wp.x*2.32+wp.z*.92)+.08*sin(wp.z*3.14);
      outgoingLight*=mix(vec3(.56,.57,.57),vec3(.77,.79,.70),topLeaf)*colour;
      outgoingLight+=diffuseColor.rgb*vec3(.13,.21,.092)*topLeaf*daylight;
    }
  #endif
  #ifdef TREE_BARK
    {
      float detail=1.-smoothstep(8.,32.,length(vViewPosition));
      float fissure=texture2D(map,vMapUv*vec2(3.73,1.48)+.036).g;
      outgoingLight*=1.+clamp(2.35*(fissure-.152),-.29,.37)*detail;
      float damp=1.-smoothstep(.04,.62+fissure*.89,wp.y);
      outgoingLight*=mix(vec3(1.),vec3(.58,.77,.65),damp);
      outgoingLight+=diffuseColor.rgb*vec3(.06,.078,.066)*daylight;
    }
  #endif
  #ifdef GRASS_BLADE
    {
      float tip=smoothstep(-.105,.068,wp.y);
      vec3 grassRay=normalize(wp-cameraPosition);
      float facingSun=max(0.,dot(grassRay,sunDir));
      outgoingLight*=.78+.30*tip;
      outgoingLight+=diffuseColor.rgb*vec3(.62,.67,.34)*daylight*tip*
        (.3+.56*facingSun*facingSun)*(1.-.65*groundLight.r);
    }
  #endif
`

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
    if(kind==='grass')shader.fragmentShader='#define GRASS_BLADE\n'+shader.fragmentShader
    if(kind==='bark')shader.fragmentShader='#define TREE_BARK\n'+shader.fragmentShader
    const sway=kind==='grass'?/* glsl */`
      vec3 rootPlant=instanceMatrix[3].xyz;
      float plantRange=length(rootPlant-cameraPosition);
      float reveal=(1.-smoothstep(8.6,13.3,plantRange))*(1.-plantSnow*.58);
      float gust=sin(plantClock*2.16+rootPlant.x*.91+rootPlant.z*.57)
          +.54*sin(plantClock*3.68+rootPlant.z*1.8-rootPlant.x*.68);
      float bend=transformed.y*transformed.y*(.44+plantWind*1.16*gust);
      transformed.xz+=vec2(dot(instanceMatrix[0].xz,vec2(.89,.45)),
                            dot(instanceMatrix[2].xz,vec2(.89,.45)))*bend;
      transformed*=reveal;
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
