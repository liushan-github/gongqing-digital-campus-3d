import * as T from 'three'

// Scene-linear, before ACES. A quarter-size bright buffer keeps very small
// specular sources from changing intensity as they cross a texel boundary.
const vertexShader=`
  varying vec2 uvFilm;
  void main(){uvFilm=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}
`
const shared=`
  varying vec2 uvFilm;
  uniform sampler2D image;
  uniform vec2 pixel;
  const vec3 Y=vec3(.2126,.7152,.0722);
`
const extract=shared+`
  uniform float threshold;
  vec3 highlight(vec2 offset){
    vec3 rgb=texture2D(image,uvFilm+pixel*offset).rgb;
    // A degenerate surface normal can produce an invalid half-float on
    // some drivers. Do not propagate that value across the bloom kernel.
    if(any(isnan(rgb))||any(isinf(rgb)))return vec3(0.);
    rgb=clamp(rgb,0.,16.);
    float y=dot(rgb,Y);
    return rgb*max(0.,y-threshold)/max(.0001,y);
  }
  void main(){
    gl_FragColor=vec4(.25*(highlight(vec2(-1.))+highlight(vec2(1.))+
      highlight(vec2(1.,-1.))+highlight(vec2(-1.,1.))),1.);
  }
`
const blur=shared+`
  void main(){
    vec3 v=texture2D(image,uvFilm).rgb*.227027;
    v+=(texture2D(image,uvFilm+pixel*1.384615).rgb+texture2D(image,uvFilm-pixel*1.384615).rgb)*.316216;
    v+=(texture2D(image,uvFilm+pixel*3.230769).rgb+texture2D(image,uvFilm-pixel*3.230769).rgb)*.070270;
    gl_FragColor=vec4(v,1.);
  }
`
const output=shared+`
  uniform sampler2D bloom,depth;
  uniform vec4 lens;
  uniform float scale;
  float diopters(vec2 uv){return mix(lens.x,lens.y,texture2D(depth,uv).r);}
  void main(){
    vec3 rgb=texture2D(image,uvFilm).rgb;
    float z=diopters(uvFilm);
    // A small coverage reconstruction for distant foliage and subpixel
    // painted lines. Leave skin, books and other in-focus close-ups alone.
    float edge=fwidth(dot(rgb,Y));
    if(z<.20&&edge>.029){
      vec2 axis=vec2(.68,0.)*pixel.x;
      vec2 across=vec2(0.,.68)*pixel.y;
      vec3 surround=texture2D(image,uvFilm-axis).rgb+texture2D(image,uvFilm+axis).rgb+
        texture2D(image,uvFilm-across).rgb+texture2D(image,uvFilm+across).rgb;
      rgb=mix(rgb,surround*.25,.34*smoothstep(.029,.17,edge)*(1.-smoothstep(.14,.20,z)));
    }
    // Inverse perspective depth is affine across a planar surface. Compare
    // neighbouring samples to its local tangent and reject depth discontinuities.
    vec2 slope=vec2(dFdx(z),dFdy(z));
    if(z>.05&&lens.w>0.){
      float occlusion=0.;
      float stepPx=clamp(scale*z*.37,5.,46.);
      vec2 dir=vec2(.643,.766);
      for(int j=0;j<8;j++){
        float f=(float(j)+1.)/8.;
        vec2 delta=round(dir*stepPx*(.055+.945*f*f));
        float along=max(.01,z+dot(slope,delta));
        float nearSample=diopters(uvFilm+delta*pixel);
        float dz=(nearSample-along)/(along*nearSample);
        float radius=length(delta)/(scale*z);
        float dist=abs(z-nearSample)/(z*nearSample);
        occlusion+=smoothstep(.003+radius*.105,.011+radius*1.32,dz)*(1.-smoothstep(.095,.65,dist));
        dir=mat2(-.737369,.67549,-.67549,-.737369)*dir;
      }
      rgb*=1.-.077*occlusion*(1.-smoothstep(.12,.65,length(slope)/z))*smoothstep(.05,.09,z);
    }
    float coc=clamp(abs(z-lens.z)*lens.w-.22,0.,4.2);
    // Reject taps across a depth edge to protect a focused silhouette.
    if(coc>.48){
      vec2 p=vec2(.94,.342);
      float weight=1.;
      for(int i=0;i<8;i++){
        vec2 uv=uvFilm+pixel*p*sqrt((float(i)+.5)*.125)*coc;
        float d=diopters(uv);
        float k=1.-smoothstep(.045,.24,abs(z-d));
        rgb+=texture2D(image,uv).rgb*k;
        weight+=k;
        p=mat2(-.737369,.67549,-.67549,-.737369)*p;
      }
      rgb/=weight;
    }
    vec2 center=uvFilm*2.-1.;
    if(any(isnan(rgb))||any(isinf(rgb)))rgb=vec3(.15);
    rgb=clamp(rgb,0.,32.)+texture2D(bloom,uvFilm).rgb*.105;
    float value=dot(rgb,Y);
    rgb=mix(vec3(value),rgb,.941);
    rgb*=mix(vec3(.974,.996,1.032),vec3(1.035,1.002,.953),smoothstep(.03,.73,value));
    rgb*=1.-.059*dot(center,center);
    gl_FragColor=vec4(rgb,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

export function film(renderer:T.WebGLRenderer,host:HTMLElement){
  const available=renderer.extensions.has('EXT_color_buffer_float')
  const threshold=.90
  const samples=Math.min(4,renderer.capabilities.maxSamples)
  const scene=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,samples,depthTexture:new T.DepthTexture(1,1)})
  const small=()=>new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false})
  const shine=small(),tmp=small()
  const make=(fragmentShader:string)=>new T.ShaderMaterial({vertexShader,fragmentShader,
    uniforms:{image:{value:scene.texture},pixel:{value:new T.Vector2()},threshold:{value:threshold},
      bloom:{value:shine.texture},scale:{value:1},depth:{value:scene.depthTexture},lens:{value:new T.Vector4()}},
    depthTest:false,depthWrite:false,toneMapped:fragmentShader===output})
  const bright=make(extract),gaussian=make(blur),present=make(output)
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
  const tri=new T.Mesh(geometry,bright),screen=new T.OrthographicCamera(-1,1,1,-1,0,1)
  tri.frustumCulled=false
  const size=new T.Vector2()
  // The camera is unchanged when the GPU budget tightens. Keep overlays
  // native and choose a resolution once at the start of a slow pan.
  let ema=22,lastTime=0,panScale=1,wasMoving=false
  function trackPan(moving:boolean,ts:number){
    if(ts>lastTime&&lastTime>0&&ts-lastTime<130)ema+=.083*(ts-lastTime-ema)
    lastTime=ts
    if(!moving)panScale=1
    else if(!wasMoving&&ema>36)panScale=ema>48?.73:.84
    wasMoving=moving
  }
  function draw(mat:T.ShaderMaterial,rt:T.WebGLRenderTarget|null){
    tri.material=mat
    renderer.setRenderTarget(rt)
    renderer.render(tri,screen)
  }
  function render(world:T.Scene,camera:T.PerspectiveCamera,focus:number,aperture:number,enabled=true){
    const info=renderer.info.render
    if(!enabled||!available){
      host.dataset.pipeline='direct'
      renderer.render(world,camera)
      return
    }
    renderer.getDrawingBufferSize(size)
    const ratio=size.x>=1900?panScale:1
    const w=Math.round(size.x*ratio),h=Math.round(size.y*ratio)
    host.dataset.hdrScale=String(ratio)
    const qw=Math.ceil(w/4),qh=Math.ceil(h/4)
    scene.setSize(w,h);shine.setSize(qw,qh);tmp.setSize(qw,qh)
    host.dataset.pipeline='hdr'
    host.dataset.bloom=String(threshold)
    host.dataset.focus=focus.toFixed(3)
    renderer.setRenderTarget(scene)
    renderer.render(world,camera)
    const {calls,triangles}=info
    bright.uniforms.pixel.value.set(1/w,1/h)
    draw(bright,shine)
    gaussian.uniforms.image.value=shine.texture
    gaussian.uniforms.pixel.value.set(1/qw,0)
    draw(gaussian,tmp)
    gaussian.uniforms.image.value=tmp.texture
    gaussian.uniforms.pixel.value.set(0,1/qh)
    draw(gaussian,shine)
    present.uniforms.pixel.value.set(1/w,1/h)
    present.uniforms.scale.value=h*.5*camera.projectionMatrix.elements[5]
    present.uniforms.lens.value.set(1/camera.near,1/camera.far,1/focus,aperture*h/1080)
    draw(present,null)
    info.calls=calls+4;info.triangles=triangles+4
  }
  function dispose(){
    for(const item of [geometry,scene,shine,tmp,bright,gaussian,present])item.dispose()
  }
  return {render,dispose,trackPan}
}
