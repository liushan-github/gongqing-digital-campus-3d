import {field,mast} from './nationalFlag'

export const cols=72,rows=48
const stride=cols+1,count=stride*(rows+1),step=field.width/cols
const {sin,exp,sqrt,min,max}=Math

// Wind-driven strips. UVs are measured on the unbent cloth. Integrate the
// tangent of each strip instead of pushing vertices through a flat rectangle:
// each horizontal yarn keeps its length as the projected span shortens.
export function createFlagCloth(){
  const positions=new Float32Array(count*3),normals=new Float32Array(count*3)
  const curvature=new Float32Array(count)
  const state={wind:0,phase:0,tip:0}
  let last:number|undefined
  const pleat=new Float32Array(count),gather=new Float32Array(count)
  const rib=new Float32Array(count)
  const flex=new Float32Array(stride),sag=new Float32Array(stride)
  for(let i=0;i<=cols;i++){
    const u=i/cols
    flex[i]=u*(.46+.54*u)
    sag[i]=u**1.48
    for(let j=0;j<=rows;j++){
      const k=j*stride+i,v=j/rows
      // Creases fan out from the two corners under tension. They are in
      // material coordinates, so the printed stars follow every gather.
      const a=v/(.19+u),b=(1-v)/(.24+u)
      pleat[k]=min(1,u*12)*exp(-2.85*u)*
        (.039*sin(10*a+.7)*exp(-1.3*a)+.029*sin(12*b)*exp(-1.5*b))
      gather[k]=u*(1-u)*(.086*sin(15*v-5*u+.8)+.049*sin(24*v+6*u))
      // Narrow diagonal puckers between the long tension lines die off
      // toward the fly. Keep their placement fixed in the weave.
      const bias=31*v-12*u+1.4*sin(9*v+5*u)
      rib[k]=min(1,u*16)*(1-u)*(.008*sin(bias)+.004*sin(1.82*bias+4*u))
    }
  }
  function update(time:number,target:number){
    if(time===last)return false
    const dt=last===undefined?0:max(0,time-last)
    target=max(0,min(1,target))
    if(last===undefined)state.wind=target
    last=time
    // Integrate the response exactly. Changing weather never multiplies
    // a new speed by the entire elapsed clock or moves paused cloth.
    const before=state.wind,decay=3.4
    const wind=state.wind=target+(before-target)*exp(-decay*dt)
    state.phase+=1.8*dt+5.5*(target*dt+(before-wind)/decay)
    const motion=min(1,wind/.18)
    const phase=state.phase
    // Same travelling gust used by the avenue canopies in botany.ts.
    const gust=sin(time*1.38+mast.x*.18+mast.z*.29)
    const breeze=wind*(1+.17*gust+.085*sin(.73*time+1.9))
    const wave=phase+.35*gust+.19*sin(.61*phase)
    const drop=.095+.81*(1-wind)**2-.06*breeze*gust
    const lift=.13*breeze*sin(.78*wave-1.7)
    const lean=.12*breeze*(.75+.6*sin(.54*phase))
    for(let j=0;j<=rows;j++){
      const v=j/rows,loose=v*v
      const y0=field.height*(.5-v)
      const delay=1.05*v+.20*sin(4*v+.58*phase)+.20*loose*sin(.73*phase)
      let x=-field.width/2,y=y0,z=0,prevZ=0,prevY=0
      for(let i=0;i<=cols;i++){
        const k=j*stride+i,u=i/cols,f=flex[i]
        if(i){
          // A pressure wave, diagonal secondary folds and a shorter flutter
          // at the free lower corner travel at different speeds.
          const p=9.1*u-wave+delay+.48*sin(4.2*u-1.7*v-.47*phase)
          const q=17.6*u-1.51*phase-2.2*v+.57*sin(p+2*v)
          const curl=sin(30*u+3*v-2.21*phase)
          const rawZ=pleat[k]+(gather[k]+rib[k]*(.84+.28*motion*sin(p-3*v)))*(1-.52*wind)+lean*u+
            f*((.044*motion+.405*breeze)*sin(p)+(.029*motion+.082*breeze)*sin(q)+
            (.011*motion+.039*breeze)*(.35+loose)*u*curl)+
            motion*u*((1-u)*.057*sin(13.4*u+7.2*v-.83*phase)+
            .010*sin(24*u-13*v-1.23*phase+.7*sin(q)))
          const rawY=-drop*sag[i]+f*(lift+(.014*motion+.047*breeze)*sin(p-1.1)+
            u*(.012*motion+.032*breeze)*sin(q+.7)+loose*u*.021*breeze*curl)
          const dz=rawZ-prevZ,dy=rawY-prevY
          const scale=step/sqrt(step*step+dz*dz+dy*dy)
          x+=step*scale;y+=dy*scale;z+=dz*scale
          prevZ=rawZ;prevY=rawY
        }
        positions[3*k]=x;positions[3*k+1]=y;positions[3*k+2]=z
      }
    }
    state.tip=positions[positions.length-1]
    // Oriented, centred differences include the true droop and edge curl.
    // Signed concavity darkens a trough on one side and a ridge on the other.
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const k=j*stride+i,c=k*3
      const l=i?c-3:c,r=i<cols?c+3:c,t=j?c-3*stride:c,b=j<rows?c+3*stride:c
      const p=positions
      const ax=p[r]-p[l],ay=p[r+1]-p[l+1],az=p[r+2]-p[l+2]
      const bx=p[t]-p[b],by=p[t+1]-p[b+1],bz=p[t+2]-p[b+2]
      const nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx
      const len=1/sqrt(nx*nx+ny*ny+nz*nz+1e-15)
      normals[c]=nx*len;normals[c+1]=ny*len;normals[c+2]=nz*len
      const radius=min(4,i,cols-i)*3
      const dx=p[c-radius]+p[c+radius]-2*p[c]
      const dy=p[c-radius+1]+p[c+radius+1]-2*p[c+1]
      const dz=p[c-radius+2]+p[c+radius+2]-2*p[c+2]
      curvature[k]=(dx*nx+dy*ny+dz*nz)*len
    }
    return true
  }
  return {positions,normals,curvature,state,update}
}
