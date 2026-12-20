import * as T from 'three'

export type StudentAction='jump'|'wave'
export type Seat='lesson'|'read'|'rest'|'clap'
type Gait='idle'|'walk'|'run'
export const speeds={walk:1.55,run:4.65}
export const actionSeconds={jump:1.08,wave:2.2}
const {cos,sin,PI,sqrt,max,min}=Math,cycle=PI*2
const V=T.Vector3,Q=T.Quaternion
const X=new V(1,0,0),Y=new V(0,1,0),Z=new V(0,0,1),down=new V(0,-1,0)
const mix=T.MathUtils.lerp,smooth=T.MathUtils.smoothstep
const spin=(axis:T.Vector3,angle:number)=>new Q().setFromAxisAngle(axis,angle)
const rot=(pitch:number,yaw=0,roll=0)=>spin(Y,yaw).multiply(spin(X,pitch)).multiply(spin(Z,roll))
const envelope=(t:number,inEnd:number,outStart:number,end:number)=>smooth(t,0,inEnd)*(1-smooth(t,outStart,end))
type Fade={at:number,age:number}
type Phase={
  name:Gait,position:number,seat?:Seat|null,floorOffset?:number,second?:number,fade?:Fade,move?:number,run?:number,clock?:number,action?:StudentAction,elapsed?:number
  slip?:number,slipSpeed?:number,sideSlip?:number,slipTarget?:number,sideTarget?:number
  tail?:number,tailSpeed?:number
}

export function studentAnimation(mesh:T.SkinnedMesh,animations:T.AnimationClip[],k:number,drape?:T.Vector4){
  // All constraints run in metres in the character's unrotated local frame.
  // Both supplied skeletons use bone +Y along the limb, with different rolls.
  const bones=mesh.skeleton.bones
  function joint(name:string){
    const bone=bones.find(x=>x.name==='mixamorig'+name)
    if(!bone)throw Error('缺少关节 '+name)
    const bind=bone.getWorldQuaternion(new Q()).normalize()
    const position=bone.getWorldPosition(new V()).multiplyScalar(k)
    const straight=new Q().setFromUnitVectors(Y.clone().applyQuaternion(bind),down).multiply(bind)
    return {bone,bind,straight,position,local:bone.quaternion.clone(),pose:bind.clone()}
  }
  type Joint=ReturnType<typeof joint>
  function set(j:Joint,parent:Joint|null,orientation:T.Quaternion){
    j.pose.copy(orientation).normalize()
    j.bone.quaternion.copy(j.pose)
    if(parent)j.bone.quaternion.premultiply(parent.pose.clone().invert())
  }
  const hips=joint('Hips'),spine=joint('Spine'),middle=joint('Spine1'),chest=joint('Spine2')
  const neck=joint('Neck'),head=joint('Head')
  const joints=['Left','Right'].map((side,i)=>{
    const thigh=joint(side+'UpLeg'),shin=joint(side+'Leg'),foot=joint(side+'Foot')
    const arm=joint(side+'Arm'),forearm=joint(side+'ForeArm'),hand=joint(side+'Hand')
    const sign=i===0?1:-1
    const a=shin.bone.position.length()*k,b=foot.bone.position.length()*k
    return {sign,a,b,thigh,shin,foot,arm,forearm,hand,shoulder:joint(side+'Shoulder'),ankle:new V(),pitch:0,
      hip:thigh.bone.position.clone().multiplyScalar(k),start:new V(),sole:new Float32Array(81),
      grid:new Map<number,number>(),samples:[] as {index:number,p:T.Vector3}[]}
  })
  // A support function of the actual outsole, precomputed once per character.
  // Heel strike and toe-off therefore have different ankle heights.
  const attr=mesh.geometry.getAttribute('position')
  const pitchAngles=Array.from({length:joints[0].sole.length},(_,j)=>(j-20)*.025)
  const sinPitch=pitchAngles.map(sin),cosPitch=pitchAngles.map(cos)
  for(let i=0;i<attr.count;i++){
    const y=attr.getY(i)*k
    if(y>.123)continue
    const limb=joints[attr.getX(i)>0?0:1],sole=limb.sole
    // Keep the lowest real skinned vertex in each 2 cm patch of the outsole.
    // This includes the toe and heel, which flex separately on these rigs.
    const cell=Math.floor(attr.getX(i)*k*50)*1024+Math.floor(attr.getZ(i)*k*50)
    const old=limb.grid.get(cell)
    if(old===undefined||attr.getY(old)>attr.getY(i))limb.grid.set(cell,i)
    const dy=limb.foot.position.y-y,dz=attr.getZ(i)*k-limb.foot.position.z
    for(let j=0;j<sole.length;j++){
      sole[j]=max(sole[j],dy*cosPitch[j]+dz*sinPitch[j])
    }
  }

  for(const l of joints){
    for(const index of l.grid.values())l.samples.push({index,p:new V()})
    l.grid.clear()
  }
  // Caller updates the body's world matrices after placing it on the terrain.
  // Average the footprint within 4 mm of its low point so it doesn't jitter
  // between individual tread vertices while the shoe is flat on the ground.
  function contactPoint(l:typeof joints[number]){
    let low=Infinity
    for(const {index,p} of l.samples){
      mesh.getVertexPosition(index,p).applyMatrix4(mesh.matrixWorld)
      low=min(low,p.y)
    }
    const point=new V()
    let sum=0
    for(const {p} of l.samples){
      const w=1-smooth(p.y-low,0,.004)
      point.addScaledVector(p,w)
      sum+=w
    }
    return point.divideScalar(sum).setY(low)
  }
  function soles(){
    return {left:contactPoint(joints[0]),right:contactPoint(joints[1])}
  }

  // Preserve the recorded breathing, shoulder movement and finger articulation.
  // The original clips contain two strides and their first heel strikes differ.
  const motions=(['idle','walk','run'] as const).map(name=>{
    const clip=animations.find(c=>c.name===name)
    if(!clip)throw Error('人物缺少动作 '+name)
    const tracks=new Map(clip.tracks.filter(t=>t.name.endsWith('.quaternion')).map(t=>[t.name,t]))
    return {clip,tracks}
  })
  const captures=[spine,middle,chest,neck,head,...joints.map(l=>l.shoulder),
    ...bones.filter(b=>/Hand(Index|Middle|Pinky|Ring|Thumb)/.test(b.name)).map(b=>joint(b.name.slice(9)))]
    .map(j=>({j,samples:motions.map(m=>{
      const track=m.tracks.get(j.bone.name+'.quaternion')
      return track?new T.QuaternionLinearInterpolant(track.times,track.values,4):undefined
    })}))
  const clockScale=k/1.819
  let clock=0,position=0,second=0,move=0,run=0,name:Gait='idle'
  let extra:StudentAction|undefined,elapsed=0,altitude=0
  let fade:Fade|undefined,seated:Seat|null=null,floorOffset=0
  let slip=0,slipSpeed=0,sideSlip=0,slipTarget=0,sideTarget=0
  let tail=0,tailSpeed=0
  // Closed-form pendulum response, including the residual swing after a stop.
  // Keep its phase on character switches, independently of the display rate.
  function followHead(target:number,dt:number){
    const drag=5.6,frequency=10.8,offset=tail-target
    const falloff=Math.exp(-drag*dt),c=cos(frequency*dt),s=sin(frequency*dt)/frequency
    tail=target+falloff*(offset*c+(tailSpeed+drag*offset)*s)
    tailSpeed=falloff*(tailSpeed*c-(drag*tailSpeed+(drag*drag+frequency*frequency)*offset)*s)
    return T.MathUtils.clamp(tail,-1.15,1.15)
  }
  // The direction of the skid is in the character's local X axis (+ left).
  function balance(strength:number,lateral:number){
    if(seated)return
    slipTarget=T.MathUtils.clamp(strength,0,1)
    sideTarget=T.MathUtils.clamp(lateral,-1,1)
  }
  function action(id:StudentAction){
    if(seated||extra==='jump'||extra===id)return false
    if(extra)fade={at:elapsed,age:0}
    extra=id;elapsed=0
    return true
  }

  // Solve a chain in the student's own frame. The pole fixes which way the
  // knee or elbow bends, so no camera or world transform can reverse it.
  function solve(origin:T.Vector3,end:T.Vector3,pole:T.Vector3,a:number,b:number){
    const axis=end.clone().sub(origin),dist=axis.length()
    axis.normalize()
    pole.addScaledVector(axis,-pole.dot(axis)).normalize()
    const along=(a*a-b*b+dist*dist)/(2*dist)
    const upper=axis.clone().multiplyScalar(along).addScaledVector(pole,sqrt(max(0,a*a-along*along)))
    const lower=end.clone().sub(origin).sub(upper)
    return {upper:upper.normalize(),lower:lower.normalize()}
  }
  function point(j:Joint,parent:Joint,start:T.Vector3){
    return j.bone.position.clone().multiplyScalar(k).applyQuaternion(parent.pose).add(start)
  }
  function aim(j:Joint,parent:Joint,dir:T.Vector3){
    set(j,parent,new Q().setFromUnitVectors(down,dir).multiply(j.straight))
  }
  function legs(l:typeof joints[number],origin:T.Vector3,pole:T.Vector3){
    const {upper,lower}=solve(origin,l.ankle,pole,l.a,l.b)
    aim(l.thigh,hips,upper)
    aim(l.shin,l.thigh,lower)
    set(l.foot,l.shin,spin(X,l.pitch).multiply(l.foot.bind))
  }

  function sit(kind:Seat,dt=0){
    altitude=0
    const reading=kind==='read',rest=kind==='rest',clap=kind==='clap'
    const breath=sin(clock*1.65),scan=sin(clock*1.13)
    const tall=k>1.75
    // The shorter rig sits slightly nearer the front of a 46 cm seat.
    // Its thigh skin has greater clearance at the back of the cushion.
    // On a deeper wooden bench the feet have another 32 mm to travel.
    // Move the pelvis forward to clear the front slats as the shin descends.
    const bench=rest?T.MathUtils.clamp(-floorOffset/.032,0,1):0
    const root=new V(0,mix(tall?.619:.625,tall?.638:.632,bench),mix(tall?.006:.095,tall?.119:.162,bench))
    hips.bone.position.copy(root).divideScalar(k)
    set(hips,null,rot(.07).multiply(hips.bind))
    const lean=(reading?.244:rest?.152:.112)+.009*breath
    set(spine,hips,rot(.51*lean).multiply(spine.bind))
    set(middle,spine,rot(.78*lean).multiply(middle.bind))
    set(chest,middle,rot(lean,.009*scan).multiply(chest.bind))
    set(neck,chest,rot(reading?.366:.07,.016*scan).multiply(neck.bind))
    const pitch=reading?.59+.013*breath:.005+.029*sin(clock*.73)
    const yaw=reading?.082*scan:rest?.39*sin(clock*.62)+.048*scan:.08*sin(clock*.62)+.014*scan
    drape?.set(0,0,0,followHead(.36*yaw,dt))
    set(head,neck,rot(pitch,yaw,.012*sin(clock*.79)).multiply(head.bind))
    const chestPoint=point(chest,middle,point(middle,spine,point(spine,hips,root)))
    for(const {j} of captures)if(j.bone.name.includes('Hand'))j.bone.quaternion.copy(j.local)
    // Brief palm contact and recoil at approximately 140 bpm.
    const open=clap?Math.abs(sin(clock*PI*2.33))**1.25:0
    for(const l of joints){
      // Law of cosines for 91° and 95.5° seated knees respectively.
      // Both outsoles stay horizontal without changing the shin length.
      const side=l.sign,hip=point(l.thigh,hips,root)
      const x=side*.121,y=l.sole[20]+floorOffset
      const extension=mix(tall?1:5.5,tall?7:12,bench)
      l.pitch=0
      l.ankle.set(x,y,hip.z+sqrt(max(0,l.a*l.a+l.b*l.b+2*l.a*l.b*sin(extension*PI/180)-(hip.x-x)**2-(hip.y-y)**2)))
      legs(l,hip,new V(side*.04,0,1))
      set(l.shoulder,chest,chest.pose.clone().multiply(l.shoulder.local))
      const shoulder=point(l.arm,l.shoulder,point(l.shoulder,chest,chestPoint))
      // The 35.4 × 24.6 cm open book is centred at (0, .925, .419), tilted
      // -.62 radians about X. The thumbs face up and fingers curl behind it.
      const wrist=reading?(tall?new V(side*.2266,.8623,.3026):new V(side*.2169,.8326,.2912))
        :rest?new V(side*.148,mix(tall?.685:.657,tall?.676:.642,bench),mix(tall?.217:.274,tall?.328:.343,bench))
        :clap?new V(side*((tall?.044:.0394)+.107*open),.928+.011*open,.301-.043*open)
        :new V(side*.138,tall?.802:.807,.321+.011*side)
      const a=l.forearm.bone.position.length()*k,b=l.hand.bone.position.length()*k
      const elbow=.39+(tall?0:.51*bench)
      const {upper,lower}=solve(shoulder,wrist,new V(elbow*side,-1,-.58),a,b)
      aim(l.arm,l.shoulder,upper)
      aim(l.forearm,l.arm,lower)
      const palm=reading?rot(tall?-2.006:-1.927,0,side*(tall?-.032:-.153))
        :rest?rot(-1.455,0,-side*.142)
        :clap?rot(-2.32,0,side*(.114-.28*open))
        :rot(-1.54,0,-side*.22)
      const twist=reading?(tall?.093:.237):clap?.02:-1.38
      set(l.hand,l.forearm,palm.multiply(spin(Y,side*twist)).multiply(l.hand.straight))
    }
  }

  function pose(dt=0){
    const t=extra==='jump'?elapsed:0
    const takeoff=.24,land=.82,u=T.MathUtils.clamp((t-takeoff)/(land-takeoff),0,1)
    const jump=envelope(t,.177,land+.065,actionSeconds.jump)
    const crouch=smooth(t,0,.14)*(1-smooth(t,.14,takeoff))+.78*smooth(t,land,land+.095)*(1-smooth(t,land+.095,1.08))
    const tuck=sin(PI*u)**2
    altitude=.5*9.81*(land-takeoff)**2*u*(1-u)
    const waveTime=extra==='wave'?elapsed:fade?fade.at+fade.age:0
    const release=fade?1-smooth(fade.age,0,.34):0
    const wave=envelope(waveTime,.42,1.78,actionSeconds.wave)*(extra==='wave'?1:release)
    // Shorten the stride and widen the base of support before the shoulders
    // and arms counter the lateral slide. Action poses take precedence.
    const brace=slip*(1-jump)*(1-.25*wave)
    const lateral=brace*sideSlip
    const breathe=sin(clock*1.77),phase=position*cycle,travel=move*(1-jump)*(1-.46*brace)
    const drive=travel*run,angle=cos(phase),weight=sin(phase+.18)
    // Two slower rhythms vary the free limbs without changing step length
    // or moving the planted foot relative to the ground.
    const sway=.63*sin(clock*2.03+.54)+.37*sin(clock*3.13-1.28)
    const strideBias=.61*sin(clock*1.79)+.39*sin(clock*2.59+.81)
    const lag=phase-.73-.23*run-.13*sway
    const swing=travel*(.74*sin(lag+.13)+.14*strideBias+.09*sin(phase*2-.76))
      +.15*(1-move)*sin(clock*.82)+.37*lateral-.23*wave+.15*tuck
    drape?.set(
      travel*(sin(lag)+.19*strideBias)+.19*wave+.22*lateral,
      travel*(cos(2*lag-.42)+.25*sway)+.68*jump*sin(PI*u)-.46*crouch,
      travel*(cos(lag+.22)+.21*sway)-.28*wave+.14*lateral,
      followHead(swing,dt)
    )
    const times=[clock%motions[0].clip.duration,(((position+second)*.5+.353)%1)*motions[1].clip.duration,
      (((position+second)*.5+.192)%1)*motions[2].clip.duration]
    const q=new Q(),q1=new Q(),q2=new Q()
    for(const {j,samples} of captures){
      const read=(i:number,tmp:T.Quaternion)=>samples[i]?tmp.fromArray(samples[i]!.evaluate(times[i])):tmp.copy(j.local)
      read(0,q).slerp(read(1,q1).slerp(read(2,q2),run),travel)
      const finger=j.bone.name.includes('Hand')
      const openHand=(1-(j.bone.name.includes('Right')?wave:0))*(1-.72*brace)
      const retain=finger?.68*openHand:.35-.25*drive
      j.bone.quaternion.copy(j.local).slerp(q,retain)
    }
    // Keep one foot slightly forward. The hips can settle over either leg
    // without feeding the breathing or weight cycle into either ankle.
    const stance=(1-move)*(1-brace),bias=k>1.75?1:-1
    const quiet=stance*(1-jump)*(1-.82*wave)
    const load=quiet*(.73*sin(clock*.69+1.15*bias)+.18*sin(clock*.35)+.09*bias)
    const inhale=quiet*(.79*breathe+.21*sin(clock*1.39+.73))
    const hipYaw=-angle*(.098+.038*run+.018*sway)*travel+.057*load+.025*bias*quiet
    const shift=travel*(.026-.014*run+.004*strideBias)*weight+.043*load
    const root=hips.position.clone()
    root.x+=shift-.038*lateral
    root.z-=.096*crouch+.047*drive+.067*brace-.012*load*bias
    root.y+=altitude-.007-.003*breathe-.178*crouch-.095*tuck-.089*brace
    root.y-=travel*mix(.022+.024*cos(phase*2-.60),.092+.037*cos(phase*2-1.78),run)
    set(hips,null,rot(.058*drive+.054*brace,hipYaw,-.033*weight*travel+.045*lateral+.055*load).multiply(hips.bind))
    for(const l of joints){
      const f=(position+(l.sign<0?.5:0))%1
      const contact=mix(.568,.296,run)
      const swing=T.MathUtils.clamp((f-contact)/(1-contact),0,1)
      const stride=mix(.917*speeds.walk,.664*speeds.run,run)*clockScale
      const front=.333*clockScale
      const end=front-contact*stride
      const reach=f<contact?front-stride*f:
        mix(end,front,smooth(swing,0,1))-stride*(1-contact)*swing*(1-swing)*(1-2*swing)*Math.exp(-swing*(1-swing)*9)
      // Roll over the forefoot first, then flex the knee. Peak plantar
      // flexion follows release, and the toe clears before heel strike.
      const effort=l.sign*.035+.065*sway+.045*l.sign*strideBias
      const push=smooth(f,contact*(.665-.17*effort),contact+.032)
      const toe=mix(.888+effort,.96+.48*effort,run)*push*(1-smooth(swing,.132,.699))
      const heel=.205*(1-.68*run)*(1-smooth(f,0,.14)+smooth(swing,.71,1))
      l.pitch=(toe-heel)*travel+.34*sin(PI*u)
      const soleIdx=20+l.pitch*40,n=Math.floor(soleIdx)
      // Some heel vertices also have shin weights. Allow for their extra
      // descent just before contact, then ease back to the flat tread.
      const strike=(1-smooth(f,0,.049)+smooth(swing,.85,.975))*travel
      const heelFlex=(k>1.75?.0023:.00135)*(1+.86*run)
      const y=mix(l.sole[n],l.sole[n+1],soleIdx-n)+strike*heelFlex+.00018
      const flight=sin(PI*swing)**2
      const pass=flight*mix(.077+.043*cos(PI*swing)+.099*effort,.247+.135*cos(PI*swing),run)*clockScale
      const air=.059*drive*sin(PI*T.MathUtils.clamp(((f%.5)-contact)/max(.01,.5-contact),0,1))**2
      const roll=.107*sin(l.pitch)+(l.pitch>0?.15:-.065)*(1-cos(l.pitch))
      l.ankle.set(l.foot.position.x*(.91-.20*travel)+l.sign*(.056*brace+.011*stance)+.022*lateral,
        y+altitude+pass*travel+air+tuck*(l.sign<0?.053:0),
        l.foot.position.z+travel*reach+roll+(.084*l.sign-.095)*tuck+.052*l.sign*bias*stance)
      l.start.copy(l.hip).applyQuaternion(hips.pose)
      // Let the pelvis settle before a knee locks.
      const dx=l.ankle.x-root.x-l.start.x,dz=l.ankle.z-root.z-l.start.z
      root.y=min(root.y,l.ankle.y-l.start.y+sqrt(max(0,(l.a+l.b-.0006)**2-dx*dx-dz*dz)))
    }
    hips.bone.position.copy(root).divideScalar(k)
    for(const l of joints){
      legs(l,l.start.add(root),new V(.072*l.sign,0,1))
    }
    // Counter-rotation travels from pelvis through ribs. Keep the eyes level.
    const lean=.036*travel+.105*drive+.32*crouch+.096*tuck+.009*breathe+.204*brace+.014*inhale
    const chestYaw=-hipYaw*.76+.04*wave-.105*lateral
    const sideBend=.18*lateral-.046*load+.031*travel*sin(lag+.85)
    const glance=quiet*(.17*sin(clock*.82+1.26*bias)+.059*sin(.41*clock+.38))
    function torso(j:Joint,parent:Joint,pitch:number,yaw:number,roll:number){
      const residual=j.local.clone().invert().multiply(j.bone.quaternion)
      set(j,parent,rot(pitch,yaw,roll).multiply(j.bind).multiply(residual))
    }
    torso(spine,hips,lean*.45,hipYaw*.66,sideBend*.36)
    torso(middle,spine,lean*.78,hipYaw*.07,sideBend*.68)
    torso(chest,middle,lean,chestYaw,sideBend)
    torso(neck,chest,lean*.58,chestYaw*.63+.45*glance,sideBend*.72)
    torso(head,neck,lean*.24+.035*wave+.034*quiet*sin(clock*1.17),glance-.115*wave,sideBend*.55+.049*wave)

    for(const l of joints){
      const side=l.sign,greet=side<0?wave:0
      const elbowSwing=sin(phase-.5*PI-.1+.07*strideBias)*side*(1+.093*sway+.06*side*strideBias)
      const pump=elbowSwing*travel
      const flap=sin((waveTime-.42)*9.5)
      const reach=brace*(1-.25*side*sideSlip+.057*side*sin(clock*6))
      const raise=.155*greet+.13*reach*(1-greet)+.041*inhale-.052*side*load
      const shoulder=l.shoulder
      set(shoulder,chest,spin(Z,side*raise).multiply(chest.pose).multiply(shoulder.bone.quaternion))
      const upstroke=smooth(t,.092,.405)*(1-smooth(t,.54,.95))
      let upper=-.10+.025*sin(clock*1.62+side)+pump*mix(.323,.666,run)-.07*drive
      upper+=upstroke*1.2-.44*crouch+.076*tuck*side+.051*side*load-.048*quiet
      let fore=upper+.261+.089*pump+drive*1.11+.32*upstroke+.125*quiet+.118*side*load
      fore+=travel*(.083*side*sin(lag)+.061*strideBias)
      upper=mix(upper,.38+.15*side*sideSlip+.12*pump,brace)
      fore=mix(fore,.94+.18*side*sideSlip+.16*pump,brace)
      let hand=fore-.079-.062*drive-.11*brace
      upper=mix(upper,1.4,greet)
      fore=mix(fore,2.82+.056*flap,greet)
      hand=mix(hand,2.934+.109*flap,greet)
      const out=.241+.04*travel+.083*jump+.835*reach+.031*side*load-.012*quiet
      const abduct=mix(out,.787,greet)
      // The shorter rig has a wider jacket hem relative to its shoulders.
      const foreOut=mix(.111-.045*pump+.77*reach+(k<1.75?.096:.012)*quiet,.028+.247*flap,greet)
      const wrist=mix(.056+.89*reach,.02+.44*sin((waveTime-.45)*9.5),greet)
      function armPose(j:Joint,parent:Joint,elevation:number,spread:number,twist:number){
        const target=rot(-elevation,.58*chestYaw,spread*side).multiply(spin(Y,twist)).multiply(j.straight)
        set(j,parent,target)
      }
      const pronation=-side*(brace+.24*quiet)*(1-greet)
      armPose(l.arm,shoulder,upper,abduct,.29*greet)
      armPose(l.forearm,l.arm,fore,foreOut,.96*greet+.33*pronation)
      armPose(l.hand,l.forearm,hand,wrist,1.42*greet+.58*pronation)
    }
  }
  function step(moving:boolean,sprint:boolean,dt:number){
    clock+=dt
    if(seated){sit(seated,dt);return seated}
    name=moving?(sprint?'run':'walk'):'idle'
    if(fade&&(fade.age+=dt)>=.34)fade=undefined
    if(extra){
      elapsed+=dt
      if(elapsed>=actionSeconds[extra]){extra=undefined;elapsed=0}
    }
    // A released key can still leave the student coasting on ice.
    const target=slipTarget
    // Analytic critically damped response prevents a one-frame arm snap
    // on crossing the boundary between dry pavement and ice.
    const omega=20,decay=Math.exp(-omega*dt),impulse=(slipSpeed+omega*(slip-target))*dt
    slip=target+(slip-target+impulse)*decay
    slipSpeed=(slipSpeed-omega*impulse)*decay
    sideSlip=T.MathUtils.damp(sideSlip,target>0?sideTarget:0,15,dt)
    move=T.MathUtils.damp(move,moving?1:0,moving?19:16,dt)
    run=T.MathUtils.damp(run,sprint&&moving?1:0,12,dt)
    const next=position+dt*(moving?1:move)/(mix(.917,.664,run)*clockScale)
    second=(second+Math.floor(next))%2
    position=next%1
    pose(dt)
    return extra??name
  }
  function phase():Phase{return {name,position,seat:seated,floorOffset,second,slip,slipSpeed,sideSlip,slipTarget,sideTarget,tail,tailSpeed,fade:fade&&{...fade},move,run,clock,action:extra,elapsed}}
  function sync(s?:Phase){
    name=s?.name??'idle';position=s?.position??0;second=s?.second??0
    fade=s?.fade&&{...s.fade}
    seated=s?.seat??null;floorOffset=s?.floorOffset??0
    slip=s?.slip??0;slipSpeed=s?.slipSpeed??0;sideSlip=s?.sideSlip??0
    slipTarget=s?.slipTarget??0;sideTarget=s?.sideTarget??0
    tail=s?.tail??0;tailSpeed=s?.tailSpeed??0
    move=s?.move??Number(name!=='idle');run=s?.run??Number(name==='run')
    clock=s?.clock??0;extra=s?.action;elapsed=s?.elapsed??0
    if(seated)sit(seated)
    else pose()
  }
  function seat(kind:Seat|null,offset=0){
    const floor=kind?T.MathUtils.clamp(offset,-.032,.02):0
    if(seated!==kind||floorOffset!==floor)sync({name:'idle',position:0,seat:kind,floorOffset:floor,clock})
  }
  sync()
  return {step,phase,sync,action,lift:()=>altitude,soles,balance,seat}
}

// The teacher is a SkeletonUtils clone of the standing student. Cache its
// neutral, body-relative joint frames once and pose from them on every tick.
// This leaves the shared geometry and the player's own skeleton untouched.
const teachers=new WeakMap<T.Object3D,(seconds:number)=>void>()
function lecture(body:T.Object3D){
  body.updateWorldMatrix(true,true)
  const inverse=body.getWorldQuaternion(new Q()).invert()
  function control(name:string){
    const bone=body.getObjectByName('mixamorig'+name)
    if(!bone?.parent)throw Error('讲师缺少关节 '+name)
    const initial=inverse.clone().multiply(bone.getWorldQuaternion(new Q())).normalize()
    const base=inverse.clone().multiply(bone.parent.getWorldQuaternion(new Q())).normalize().invert()
    return (delta:T.Quaternion,parent:T.Quaternion)=>{
      bone.quaternion.copy(base).multiply(parent.clone().invert()).multiply(delta).multiply(initial).normalize()
      return delta
    }
  }
  const identity=new Q(),spine=control('Spine'),chest=control('Spine2')
  const neck=control('Neck'),head=control('Head')
  const arms=['Left','Right'].map((name,i)=>({
    side:i===0?1:-1,arm:control(name+'Arm'),fore:control(name+'ForeArm'),hand:control(name+'Hand')
  }))
  return (t:number)=>{
    const phase=t%13.6
    const point=envelope(phase-6.35,.95,3.04,4.06)
    const address=envelope(phase-.45,1.06,3.32,4.26)+envelope(phase-10.17,.62,1.57,2.46)
    const beat=sin(t*5.07)*.096+sin(t*2.83)*.072
    const nod=envelope(phase-3.8,.37,1.06,1.56)*sin(t*7.4)*.105
    const yaw=sin(.77*t)*.142+.072*sin(1.31*t)+point*.71
    const breath=sin(t*1.71)*.012
    // From the left of the screen face the centre rows. Glance over to the
    // presentation during the pointing phrase without pivoting the feet.
    body.rotation.y=.32
    const mid=spine(rot(.022+breath,.047*point),identity)
    const upper=chest(rot(.038+breath,.16*point+.027*sin(t),.025*point),mid)
    const collar=neck(rot(.025+nod*.5,yaw*.57),upper)
    head(rot(.039+nod+.027*sin(t*1.38)-.116*point,yaw,.024*sin(t*.84)),collar)
    for(const {side,arm,fore,hand} of arms){
      const indicate=side>0?point:0
      const explain=side<0?address:address*.48
      const gesture=explain*(1-indicate)
      const elbow=.06+.29*gesture+.028*sin(t*1.84+side)
      const lift=.82+gesture*(.79+beat)+.082*sin(t*2.2+side)
      const angle=indicate*.64
      const a=arm(rot(-elbow,angle,side*(.09+.113*gesture+.92*indicate)),upper)
      const f=fore(rot(-mix(lift,1.62+beat,indicate),angle,side*(-.17+.25*gesture+1.50*indicate)),a)
      hand(rot(-mix(lift+.12+.08*gesture,1.68+beat,indicate),angle,side*(-.27+.21*gesture+1.63*indicate)),f)
    }
  }
}
export function teach(instructor:T.Object3D,seconds:number){
  let animate=teachers.get(instructor)
  if(!animate){animate=lecture(instructor);teachers.set(instructor,animate)}
  animate(seconds)
}
