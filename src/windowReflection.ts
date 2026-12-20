import * as T from 'three'

export function glazingUniforms(){
  return {
    livePane:{value:null as T.Texture|null},paneVP:{value:new T.Matrix4()},
    panePlane:{value:new T.Vector4(0,0,0,1)}
  }
}
type Inputs=ReturnType<typeof glazingUniforms>
export const glazing=new WeakMap<T.Material,Inputs>()

// Render the most prominent bank of windows into one small linear buffer.
// The other panes use the room probe. Project through the last capture's
// exact matrix, so the reflection stays attached between camera updates.
export function roomReflection(renderer:T.WebGLRenderer){
  const target=new T.WebGLRenderTarget(512,288,{
    type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType,
    depthBuffer:true
  })
  const mirror=new T.PerspectiveCamera()
  const dir=new T.Vector3(),normal=new T.Vector3(),eye=new T.Vector3(),forward=new T.Vector3()
  const plane=new T.Plane(),clip=new T.Vector4(),corner=new T.Vector4()
  let last=-1,side=0,previous:T.Scene|undefined,material:T.Material|undefined
  const windows:T.Mesh[]=[]
  function update(scene:T.Scene,camera:T.PerspectiveCamera,library:boolean,clock:number){
    if(previous!==scene){
      previous=scene;side=0;last=-1;material=undefined;windows.length=0
      scene.traverse(o=>{
        if(o instanceof T.Mesh&&glazing.has(o.material)){windows.push(o);material=o.material}
      })
    }
    if(!material)return
    const inputs=glazing.get(material)!
    camera.getWorldDirection(dir)
    const bank=library?(Math.abs(dir.z)+.12>Math.abs(dir.x)?dir.z>0?2:-2:dir.x>0?1:-1):-1
    const same=side===bank
    if(same&&clock-last>=0&&camera.fov===mirror.fov&&eye.distanceToSquared(camera.position)<.055&&forward.dot(dir)>.998&&clock-last<.15)return
    const wall=library?Math.abs(bank)===1?6.08:bank<0?8.08:8:6.055
    normal.set(Math.abs(bank)===1?-Math.sign(bank):0,0,Math.abs(bank)===2?-Math.sign(bank):0)
    if(dir.dot(normal)>.68)return
    side=bank;eye.copy(camera.position);forward.copy(dir);last=clock
    inputs.panePlane.value.set(normal.x,0,normal.z,wall)
    mirror.copy(camera,false)
    mirror.position.copy(eye).addScaledVector(normal,-2*(eye.dot(normal)+wall))
    mirror.up.set(0,1,0).applyQuaternion(camera.quaternion).reflect(normal)
    mirror.lookAt(dir.reflect(normal).add(mirror.position))
    mirror.updateMatrixWorld()
    inputs.paneVP.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
    // Replace the near plane with the inside of the wall. No courtyard
    // tree or outside facade can stand between the reflected eye and room.
    plane.set(normal,wall-.045).applyMatrix4(mirror.matrixWorldInverse)
    clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant)
    const p=mirror.projectionMatrix.elements
    corner.set((Math.sign(clip.x)+p[8])/p[0],(Math.sign(clip.y)+p[9])/p[5],-1,(1+p[10])/p[14])
    clip.multiplyScalar(2/clip.dot(corner))
    p[2]=clip.x;p[6]=clip.y;p[10]=clip.z+1;p[14]=clip.w
    mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert()
    const old=renderer.getRenderTarget(),shadow=renderer.shadowMap.needsUpdate
    const visible=windows.filter(o=>o.visible)
    try{
      for(const o of visible)o.visible=false
      renderer.shadowMap.needsUpdate=false
      renderer.setRenderTarget(target)
      renderer.render(scene,mirror)
      inputs.livePane.value=target.texture
    }finally{
      renderer.setRenderTarget(old)
      renderer.shadowMap.needsUpdate=shadow
      for(const o of visible)o.visible=true
    }
  }
  function clear(){
    windows.length=0;material=undefined;previous=undefined;side=0;last=-1
  }
  return {update,clear,dispose:()=>{clear();target.dispose()}}
}
