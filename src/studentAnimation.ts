import * as T from 'three'

export type StudentAction='jump'|'wave'|'stretch'
type Gait='idle'|'walk'|'run'
export const speeds={walk:1.55,run:4.65}
export const actionSeconds={jump:1.08,wave:2.2,stretch:3.6}
const {cos,sin,PI,sqrt,max,min}=Math,cycle=PI*2
const V=T.Vector3,Q=T.Quaternion
const X=new V(1,0,0),Y=new V(0,1,0),Z=new V(0,0,1),down=new V(0,-1,0)
const mix=T.MathUtils.lerp,smooth=T.MathUtils.smoothstep
const spin=(axis:T.Vector3,angle:number)=>new Q().setFromAxisAngle(axis,angle)
const rot=(pitch:number,yaw=0,roll=0)=>spin(Y,yaw).multiply(spin(X,pitch)).multiply(spin(Z,roll))
const envelope=(t:number,inEnd:number,outStart:number,end:number)=>smooth(t,0,inEnd)*(1-smooth(t,outStart,end))
type Fade={gesture:"wave"|"stretch",at:number,age:number}
type Phase={name:Gait,position:number,second?:number,fade?:Fade,move?:number,run?:number,clock?:number,action?:StudentAction,elapsed?:number}

export function studentAnimation(mesh:T.SkinnedMesh,animations:T.AnimationClip[],k:number){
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
      hip:thigh.bone.position.clone().multiplyScalar(k),start:new V(),sole:new Float32Array(81)}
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
    const dy=limb.foot.position.y-y,dz=attr.getZ(i)*k-limb.foot.position.z
    for(let j=0;j<sole.length;j++){
      sole[j]=max(sole[j],dy*cosPitch[j]+dz*sinPitch[j])
    }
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
  let fade:Fade|undefined
  function action(id:StudentAction){
    if(extra==='jump'||extra===id||fade&&id!=='jump')return false
    if(extra)fade={gesture:extra,at:elapsed,age:0}
    extra=id;elapsed=0
    return true
  }

  function pose(){
    const t=extra==='jump'?elapsed:0
    const takeoff=.24,land=.82,u=T.MathUtils.clamp((t-takeoff)/(land-takeoff),0,1)
    const jump=envelope(t,.177,land+.065,actionSeconds.jump)
    const crouch=smooth(t,0,.14)*(1-smooth(t,.14,takeoff))+.78*smooth(t,land,land+.095)*(1-smooth(t,land+.095,1.08))
    const tuck=sin(PI*u)**2
    altitude=.5*9.81*(land-takeoff)**2*u*(1-u)
    const waveTime=extra==='wave'?elapsed:fade?.gesture==='wave'?fade.at+fade.age:0
    const stretchTime=extra==='stretch'?elapsed:fade?.gesture==='stretch'?fade.at+fade.age:0
    const release=fade?1-smooth(fade.age,0,extra==='jump'?.34:.49):0
    const wave=envelope(waveTime,.42,1.78,actionSeconds.wave)*(extra==='wave'?1:release)
    const stretch=envelope(stretchTime,1.12,2.48,actionSeconds.stretch)*(extra==='stretch'?1:release)
    const breathe=sin(clock*1.77),phase=position*cycle,travel=move*(1-jump)
    const drive=travel*run,angle=cos(phase),weight=sin(phase+.18)
    const times=[clock%motions[0].clip.duration,(((position+second)*.5+.353)%1)*motions[1].clip.duration,
      (((position+second)*.5+.192)%1)*motions[2].clip.duration]
    const q=new Q(),q1=new Q(),q2=new Q()
    for(const {j,samples} of captures){
      const read=(i:number,tmp:T.Quaternion)=>samples[i]?tmp.fromArray(samples[i]!.evaluate(times[i])):tmp.copy(j.local)
      read(0,q).slerp(read(1,q1).slerp(read(2,q2),run),travel)
      const finger=j.bone.name.includes('Hand')
      const retain=finger?.68*(1-(j.bone.name.includes('Right')?wave:0))*(1-.8*stretch):.35-.25*drive
      j.bone.quaternion.copy(j.local).slerp(q,retain)
    }
    const hipYaw=-angle*(.098+.038*run)*travel
    const shift=travel*(.026-.014*run)*weight+(1-move)*.012*sin(clock*1.19)
    const root=hips.position.clone()
    root.x+=shift
    root.z-=.096*crouch+.047*drive
    root.y+=altitude-.007-.003*breathe-.178*crouch-.095*tuck
    root.y-=travel*mix(.022+.024*cos(phase*2-.60),.092+.037*cos(phase*2-1.78),run)
    set(hips,null,rot(.058*drive,hipYaw,-.033*weight*travel).multiply(hips.bind))
    for(const l of joints){
      const f=(position+(l.sign<0?.5:0))%1
      const contact=mix(.568,.296,run)
      const swing=T.MathUtils.clamp((f-contact)/(1-contact),0,1)
      const stride=mix(.917*speeds.walk,.664*speeds.run,run)*clockScale
      const front=.333*clockScale
      const end=front-contact*stride
      const reach=f<contact?front-stride*f:
        mix(end,front,smooth(swing,0,1))-stride*(1-contact)*swing*(1-swing)*(1-2*swing)*Math.exp(-swing*(1-swing)*9)
      const toe=mix(.46,.71,run)*smooth(f,contact*.65,contact)*(1-smooth(swing,.16,.70))
      const heel=.15*(1-.64*run)*(1-smooth(f,0,.14)+smooth(swing,.71,1))
      l.pitch=(toe-heel)*travel+.34*sin(PI*u)
      const soleIdx=20+l.pitch*40,n=Math.floor(soleIdx)
      const y=mix(l.sole[n],l.sole[n+1],soleIdx-n)
      const flight=sin(PI*swing)**2
      const pass=flight*mix(.073,.247+.135*cos(PI*swing),run)*clockScale
      const air=.059*drive*sin(PI*T.MathUtils.clamp(((f%.5)-contact)/max(.01,.5-contact),0,1))**2
      const roll=.107*sin(l.pitch)+(l.pitch>0?.15:-.065)*(1-cos(l.pitch))
      l.ankle.set(l.foot.position.x*(.91-.20*travel),
        y+altitude+pass*travel+air+tuck*(l.sign<0?.053:0),
        l.foot.position.z+travel*reach+roll+(.084*l.sign-.095)*tuck)
      l.start.copy(l.hip).applyQuaternion(hips.pose)
      // Let the pelvis settle rather than stretching a locked leg.
      const dx=l.ankle.x-root.x-l.start.x,dz=l.ankle.z-root.z-l.start.z
      root.y=min(root.y,l.ankle.y-l.start.y+sqrt(max(0,(l.a+l.b-.0006)**2-dx*dx-dz*dz)))
    }
    hips.bone.position.copy(root).divideScalar(k)
    for(const l of joints){
      const origin=l.start.add(root)
      const axis=l.ankle.clone().sub(origin),dist=axis.length()
      axis.normalize()
      const pole=new V(.072*l.sign,0,1)
      pole.addScaledVector(axis,-pole.dot(axis)).normalize()
      const along=(l.a*l.a-l.b*l.b+dist*dist)/(2*dist)
      const upper=axis.clone().multiplyScalar(along).addScaledVector(pole,sqrt(max(0,l.a*l.a-along*along)))
      const lower=l.ankle.clone().sub(origin).sub(upper)
      set(l.thigh,hips,new Q().setFromUnitVectors(down,upper.normalize()).multiply(l.thigh.straight))
      set(l.shin,l.thigh,new Q().setFromUnitVectors(down,lower.normalize()).multiply(l.shin.straight))
      set(l.foot,l.shin,spin(X,l.pitch).multiply(l.foot.bind))
    }
    // Counter-rotation travels from pelvis through ribs. Keep the eyes level.
    const lean=.036*travel+.105*drive+.32*crouch+.096*tuck-.046*stretch+.009*breathe
    const chestYaw=-hipYaw*.76+.04*wave
    const sideBend=.095*stretch*sin(stretchTime*2.38)
    function torso(j:Joint,parent:Joint,pitch:number,yaw:number,roll:number){
      const residual=j.local.clone().invert().multiply(j.bone.quaternion)
      set(j,parent,rot(pitch,yaw,roll).multiply(j.bind).multiply(residual))
    }
    torso(spine,hips,lean*.45,hipYaw*.66,sideBend*.36)
    torso(middle,spine,lean*.78,hipYaw*.07,sideBend*.68)
    torso(chest,middle,lean,chestYaw,sideBend)
    torso(neck,chest,lean*.58,chestYaw*.63,sideBend)
    torso(head,neck,lean*.24-.097*stretch+.035*wave,.054*sin(clock*.91)*(1-move)-.115*wave,sideBend*.55+.049*wave)

    for(const l of joints){
      const side=l.sign,greet=side<0?wave:0
      const elbowSwing=sin(phase-.5*PI-.1)*side
      const pump=elbowSwing*travel
      const flap=sin((waveTime-.42)*9.5)
      const raise=.155*greet+.36*stretch
      const shoulder=l.shoulder
      set(shoulder,chest,spin(Z,side*raise).multiply(chest.pose).multiply(shoulder.bone.quaternion))
      const upstroke=smooth(t,.092,.405)*(1-smooth(t,.54,.95))
      let upper=-.10+.025*sin(clock*1.62+side)+pump*mix(.323,.666,run)-.07*drive
      upper+=upstroke*1.2-.44*crouch+.076*tuck*side
      let fore=upper+.261+.089*pump+drive*1.11+.32*upstroke
      let hand=fore-.079-.062*drive
      upper=mix(mix(upper,1.4,greet),2.736,stretch)
      fore=mix(mix(fore,2.82+.056*flap,greet),3.048,stretch)
      hand=mix(mix(hand,2.934+.109*flap,greet),3.075,stretch)
      const out=.241+.04*travel+.083*jump
      const arc=.37*sin(PI*stretch)
      const abduct=mix(mix(out,.787,greet),.28,stretch)+arc
      const foreOut=mix(mix(.111-.045*pump,.028+.247*flap,greet),-.024,stretch)+arc*.75
      const wrist=mix(mix(.056,.02+.44*sin((waveTime-.45)*9.5),greet),-.09,stretch)+arc*.6
      function armPose(j:Joint,parent:Joint,elevation:number,spread:number,twist:number){
        const target=rot(-elevation,.58*chestYaw,spread*side).multiply(spin(Y,twist)).multiply(j.straight)
        set(j,parent,target)
      }
      armPose(l.arm,shoulder,upper,abduct,.29*greet)
      armPose(l.forearm,l.arm,fore,foreOut,.96*greet)
      armPose(l.hand,l.forearm,hand,wrist,1.42*greet)
    }
  }
  function step(moving:boolean,sprint:boolean,dt:number){
    name=moving?(sprint?'run':'walk'):'idle'
    clock+=dt
    if(fade&&(fade.age+=dt)>=.49)fade=undefined
    if(extra){
      elapsed+=dt
      if(elapsed>=actionSeconds[extra]){extra=undefined;elapsed=0}
    }
    move=T.MathUtils.damp(move,moving?1:0,moving?19:16,dt)
    run=T.MathUtils.damp(run,sprint&&moving?1:0,12,dt)
    const next=position+dt*(moving?1:move)/(mix(.917,.664,run)*clockScale)
    second=(second+Math.floor(next))%2
    position=next%1
    pose()
    return extra??name
  }
  function phase():Phase{return {name,position,second,fade:fade&&{...fade},move,run,clock,action:extra,elapsed}}
  function sync(s?:Phase){
    name=s?.name??'idle';position=s?.position??0;second=s?.second??0
    fade=s?.fade&&{...s.fade}
    move=s?.move??Number(name!=='idle');run=s?.run??Number(name==='run')
    clock=s?.clock??0;extra=s?.action;elapsed=s?.elapsed??0
    pose()
  }
  sync()
  return {step,phase,sync,action,lift:()=>altitude}
}
