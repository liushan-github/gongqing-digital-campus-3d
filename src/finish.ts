// Metric UV projections keep the grain and masonry scale consistent between
// Blender's long wall strips, narrow piers and bevelled corners.
export const wallUV=/* glsl */`
  vec3 axis=abs(normalize(mat3(modelMatrix)*objectNormal));
  vec2 wallPlane=axis.y>.74?vCampus.xz:vec2(axis.x>.74?vCampus.z:vCampus.x,-vCampus.y);
  #ifdef USE_MAP
    #ifdef BRICK
      vMapUv=wallPlane*.81;
    #else
      vMapUv=wallPlane*.412;
    #endif
  #endif
  #ifdef USE_NORMALMAP
    vNormalMapUv=vMapUv;
  #endif
  #ifdef USE_ROUGHNESSMAP
    vRoughnessMapUv=vMapUv;
  #endif
`

export const finishRoughness=/* glsl */`
  #if defined(ROAD) || defined(PAVING)
    vec2 poolUv=vCampus.xz;
    float poolMask=pavingLevel(poolUv);
    roughnessFactor=mix(roughnessFactor,.18+.24*poolMask-.14*puddles,max(wetness,ice));
    diffuseColor.rgb*=1.-wetness*(.48-.11*poolMask);
  #endif
  #if defined(WALL) || defined(BRICK)
    roughnessFactor=clamp(roughnessFactor+.07-wetness*.19,.32,.96);
  #endif
`

export const finishLight=/* glsl */`
  #if defined(WALL) || defined(BRICK)
    {
      vec2 m=vMapUv;
      float drift=breeze(m*.58)+.38*breeze(m*1.78);
      float runOff=breeze(m*vec2(24.,.97));
      float dirt=(1.-smoothstep(.12,.95+drift*.41,wp.y))*.29;
      float mineral=breeze(m*6.9)+.38*breeze(m*15.7);
      float fine=1.-smoothstep(.012,.165,length(fwidth(m)));
      float patina=1.+drift*.17+fine*(mineral*.13+runOff*(.073+.08*wetness))-dirt;
      outgoingLight*=mix(vec3(.944,.91,.85),vec3(1.02,1.02,1.),.65+.46*drift);
      #ifdef WALL
        // Hairline joints, a recessed bevel and a thin sun-facing edge.
        vec2 q=m*vec2(2.05,3.42);
        vec2 gap=abs(fract(q+.5)-.5);
        vec2 aa=max(fwidth(q),vec2(.001));
        vec2 seam=(1.-smoothstep(vec2(.002),aa*.84+.007,gap))*(1.-smoothstep(vec2(.024),vec2(.28),aa));
        vec2 panel=floor(q);
        float variation=hash21(panel);
        float joint=max(seam.x,seam.y);
        patina*=1.+(variation-.5)*.067*fine-.29*joint;
        patina+=.037*(1.-smoothstep(.002,.04,gap.y))*step(.5,fract(q.y))*(1.-smoothstep(.02,.13,aa.y));
        outgoingLight*=vec3(1.92,2.01,2.11);
      #else
        outgoingLight*=vec3(1.68,1.52,1.37);
      #endif
      outgoingLight*=patina*(1.-wetness*.085);
    }
  #endif
  #ifdef ROOF
    {
      float stain=breeze(wp.xz*.34)+.48*breeze(wp.xz*1.8);
      outgoingLight*=1.21+.45*stain;
    }
  #endif
  #ifdef GLASS_PANE
    {
      // The specular lobe stays live, even when the room behind it goes dark.
      vec3 sight=normalize(cameraPosition-wp);
      vec3 planeNormal=inverseTransformDirection(normal,viewMatrix);
      vec3 reflectedRay=reflect(-sight,planeNormal);
      float fresnel=pow(1.-clamp(dot(planeNormal,sight),0.,1.),3.);
      float warm=smoothstep(.052,.32,diffuseColor.r-diffuseColor.b);
      float tint=hash21(floor(vec2((wp.x+wp.z)*.24,wp.y*.273)));
      float curtains=smoothstep(.33,.85,tint);
      if(windowSeed>=0.){
        // With the room lights off, warm blinds are darker than the
        // reflected sky. Give each pane a different blind height and tint.
        float roomSide=fract(windowSeed*37.671);
        float occupied=step(.44,fract(windowSeed*7.31+roomSide));
        float blindHeight=.96*pow(fract(windowSeed*4.3),1.18);
        float sideFold=abs(fract(vMapUv.x+windowSeed)-.5);
        float drape=smoothstep(.24,.30,sideFold)*step(.64,roomSide);
        outgoingLight*=mix(.56,1.,occupied);
        warm*=.22+.78*occupied;
        float filterPx=max(fwidth(vMapUv.y),.004);
        float shade=1.-smoothstep(blindHeight-filterPx,blindHeight+filterPx,vMapUv.y);
        float slats=.93+.07*cos(vMapUv.y*177.)*(1.-smoothstep(.008,.037,filterPx));
        vec3 blind=mix(vec3(.056,.065,.069),vec3(.177,.175,.151),roomSide)*slats;
        float frame=1.-smoothstep(.011,.042,abs(fract(vMapUv.x*6.+.5)-.5));
        shade=max(shade,drape)*(1.-frame);
        outgoingLight*=mix(vec3(.69,.80,.89),vec3(1.16,1.05,.88),windowSeed);
        outgoingLight*=1.-warm*daylight*(.39+.42*roomSide);
        outgoingLight=mix(outgoingLight,blind*(.09+.91*daylight),shade*.77);
        curtains=max(curtains,roomSide);
        warm*=1.-.78*shade;
      }
      float room=.03+.062*daylight+lampStrength*(.89+2.01*tint);
      outgoingLight=outgoingLight*(.46+.43*tint)+diffuseColor.rgb*warm*room;
      outgoingLight=mix(outgoingLight,dot(outgoingLight,vec3(.2126,.7152,.0722))*vec3(.74,.87,1.08),curtains*warm*.58*daylight);
      float skyMask=smoothstep(-.07,.46,reflectedRay.y);
      // Reproject a row of crowns beyond the reflected facade. Use the
      // original tree atlas, and only modulate window panes, never mullions.
      vec3 axis=abs(planeNormal);
      float depth=17./max(.45,abs(dot(planeNormal,reflectedRay)));
      vec3 backdrop=wp+reflectedRay*depth;
      float row=mix(backdrop.x,backdrop.z,step(axis.z,axis.x))*.138;
      float y=backdrop.y*(.093+.018*hash21(vec2(floor(row),1.)));
      float grad=max(fwidth(row),fwidth(y));
      vec2 sampleUv=vec2((fract(row)+step(.5,hash21(vec2(floor(row),9.))))*.5,clamp(y,0.,1.));
      vec4 crown=textureGrad(reflectedTrees,sampleUv,vec2(.46*grad,0.),vec2(0.,grad));
      float cover=crown.a*(1.-smoothstep(.86,1.01,y))*smoothstep(-.08,.08,y);
      float treeline=1.-smoothstep(.07,.45,grad);
      float dirtGlass=breeze(vec2((wp.x+wp.z)*6.7,wp.y*.8));
      float steel=smoothstep(.37,.48,diffuseColor.b);
      vec3 glazing=mix(vec3(.011,.026,.026),vec3(.12,.236,.33),skyMask);
      float reflectance=(.52+.87*fresnel)*(1.-steel*.83)*(1.-warm*.65);
      glazing=mix(glazing,vec3(.15,.20,.22),.43*clouds);
      glazing=mix(glazing,crown.rgb*.34+vec3(.012,.024,.025),cover*treeline*.78);
      outgoingLight*=1.-.24*cover*treeline*daylight*reflectance;
      outgoingLight+=glazing*(daylight+.045)*reflectance*(1.+dirtGlass*.055*treeline);
      float glint=pow(max(dot(reflectedRay,sunDir),0.),82.);
      outgoingLight+=vec3(.85,.62,.44)*glint*daylight*(1.-clouds)*reflectance;
      outgoingLight*=.76+.24*smoothstep(.0,.18,1.-vMapUv.y);
    }
  #endif
  #ifdef LUMINAIRE
    outgoingLight-=totalEmissiveRadiance*(.94-lampStrength*1.13);
  #endif
  #ifdef AURA
    diffuseColor.a*=lampStrength*.86;
  #endif
  #if defined(PAVING) || defined(ROAD)
    if(max(wetness,ice)>.001&&!(abs(wp.x+58.)<2.47&&abs(wp.z-82.)<55.)){
      #ifndef STANDARD
        float poolMask=pavingLevel(wp.xz);
      #endif
      vec3 viewRay=normalize(cameraPosition-wp);
      vec4 mirrored=mirrorVP*vec4(wp,1.);
      vec2 uv=mirrored.xy/mirrored.w*.5+.5;
      vec2 pixel=wp.xz*9.;
      float grain=breeze(pixel)+.49*breeze(pixel*2.61);
      vec2 distortion=vec2(grain,breeze(pixel*.55))*(.005+.021*poolMask);
      // Macro grade, micro-relief and a shallow crown across the main avenue.
      float lowSpot=poolMask*.56+.20+relief(wp.xz*.25)*.34;
      #ifdef ROAD
        if(abs(wp.x)<8.&&wp.z>36.)lowSpot+=.096-.27*pow(abs(wp.x)/8.,3.);
      #endif
      float edgeLevel=.12+.51*max(puddles,ice);
      float standing=(1.-smoothstep(edgeLevel-.025,edgeLevel+.025,lowSpot))*smoothstep(.0,.26,max(puddles,ice));
      float drops=0.;
      if(rain>.01&&length(cameraPosition-wp)<53.){
        vec2 cell=wp.xz*1.91;
        float seed=hash21(floor(cell));
        float t=fract(clockSec*(1.32+seed*.82)+seed*4.);
        float d=length(fract(cell)-.5+vec2(sin(seed*43.),cos(seed*43.))*.23);
        drops=(1.-smoothstep(.004,.036,abs(d-t*.3)))*(1.-t)*(.16+.84*standing)*rain;
        distortion.y+=drops*.015;
      }
      vec4 footWave=vec4(0.);
      if(clockSec-lastImpact<1.65&&puddles>.001&&standing>.001&&length(cameraPosition-wp)<25.){
        footWave=surfaceWaves(wp.xz,grain)*standing*smoothstep(.01,.22,puddles)*(1.-smoothstep(.24,.70,ice));
        vec3 bend=mat3(viewMatrix)*vec3(footWave.x,0.,footWave.y);
        uv+=bend.xy*.061;
      }
      vec3 reflection=texture2D(mirrorMap,clamp(uv+distortion*(1.-.78*standing),.003,.997)).rgb;
      float edge=pow(1.-clamp(viewRay.y,.0,1.),3.);
      float strength=(.035+.12*edge)*wetness+(.23+.47*edge)*standing;
      float perimeter=1.-smoothstep(.0,.018,abs(edgeLevel-lowSpot));
      outgoingLight=mix(outgoingLight,reflection*vec3(.76,.87,.95),strength);
      outgoingLight*=1.+.37*footWave.z;
      outgoingLight+=vec3(.25,.39,.54)*footWave.w*(.27+.73*daylight);
      outgoingLight+=perimeter*puddles*vec3(.026,.036,.046)*(.2+daylight);
      if(ice>.01){
        float veins=texture2D(iceMap,wp.xz*.16+grain*.003).r;
        outgoingLight+=vec3(.24,.36,.46)*ice*standing*(.35+.57*grain+.66*veins)*(.13+daylight);
      }
      outgoingLight+=drops*wetness*vec3(.065,.08,.094)*(.15+.85*daylight);
    }
  #endif
  #if !defined(LAKE) && !defined(AURA) && !defined(GLASS_PANE)
    if(snowCover>.001){
      vec3 axisSnow=inverseTransformDirection(normal,viewMatrix);
      float slope=axisSnow.y;
      float coat=smoothstep(.25,.93,slope);
      float drift=breeze(wp.xz*.67)+.49*breeze(wp.xz*2.9);
      float snowAmount=coat*clamp(.91+drift*.4,.55,1.);
      #ifdef ROAD
        // Wheel tracks follow the centre lines and stop at cross streets.
        float route=abs(wp.x)<8.&&wp.z>35.?wp.x:abs(wp.x-57.)<4.5?wp.x-57.:wp.z;
        float driftX=route+.038*sin(wp.z*.88)+drift*.069;
        float tyreMask=1.-smoothstep(.07,.17,abs(mod(driftX+1.35,2.7)-1.35));
        snowAmount*=clamp(.68+.49*drift-.47*tyreMask,.06,.98);
      #endif
      #if defined(ROAD) || defined(PAVING)
        // A glazed pool remains visible through a thin layer of wind-blown snow.
        snowAmount*=1.-.36*ice*(1.-smoothstep(.19,.69,pavingLevel(wp.xz)));
      #endif
      #ifdef CANOPY
        snowAmount=smoothstep(-.26,.38,vLocal.y)*(.39+.24*drift);
      #endif
      #if defined(FOLIAGE) || defined(HEDGE)
        snowAmount=clamp(.08+.62*coat+.25*drift,0.,.86);
      #endif
      if(wp.y<.17){
        // Partial shelter close to trunks and walls. Coat the edges last.
        snowAmount*=1.-groundLight.r*.47;
        if(abs(wp.x+58.)<2.47&&abs(wp.z-82.)<55.)snowAmount=0.;
        #if defined(ROAD) || defined(LAWN) || defined(PAVING) || defined(COMMON)
          vec2 imprint=(wp.xz-trackCentre)*vec2(.0625,-.0625)+.5;
          if(max(abs(imprint.x-.5),abs(imprint.y-.5))<.498)
            snowAmount*=1.-.79*texture2D(soleMap,imprint).a;
        #endif
      }
      float lit=dot(outgoingLight,vec3(.23,.72,.05));
      vec3 frost=vec3(.76,.865,.97)*(.043+.39*daylight+min(.73,sqrt(max(.0,lit)))*.69);
      frost*=1.-groundLight.r*closeGround*.61;
      float snowLine=smoothstep(.0,.80,snowCover+.25*drift-.11);
      outgoingLight=mix(outgoingLight,frost,snowAmount*(.45*snowCover+.55*snowLine));
    }
  #endif
`
