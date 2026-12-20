import * as T from 'three'
import {paint} from './surfaces'
import type {Effects} from './materials'
import type {buildCampus} from './campus'

type Site=ReturnType<typeof buildCampus>
// Red stores static contact occlusion. Green stores the summed footprint of
// warm light sources. The two terms act on the physical surface in linear RGB.
export function irradiance(site:Site){
  const t=paint(2048,2048,c=>{
    c.fillStyle='#000';c.fillRect(0,0,2048,2048)
    c.translate(1024,1024);c.scale(4,4)
    c.globalCompositeOperation='lighter'
    function pool(x:number,z:number,w:number,d:number,amount:number,lamp=false){
      c.save();c.translate(x,z);c.scale(w,d)
      const g=c.createRadialGradient(0,0,0,0,0,1)
      for(const [k,a] of [[0,1],[.21,.82],[.51,.37],[.83,.06],[1,0]]){
        g.addColorStop(k,'rgba('+(lamp?'0,255':'255,0')+',0,'+a*amount+')')
      }
      c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
    }
    for(const {x,z,w,d,h} of site.solids){
      if(w<.6||h<1.39)continue
      for(const s of [1,2,4,7,13,20]){
        const pad=s*(h>8?.35:.088)
        c.fillStyle='rgba(255,0,0,'+(h>8?.099:.126)+')'
        c.beginPath()
        c.roundRect(x-w/2-pad,z-d/2-pad,w+pad*2,d+pad*2,pad);c.fill()
      }
    }
    for(const [x,z,h] of site.avenueTrees){
      pool(x,z,h*.59,h*.54,.53)
      pool(x,z,1.31,1.31,.54)
    }
    for(const [x,z,h] of site.lamps){
      pool(x,z,h*1.36,h*1.36,.79,true)
      pool(x,z,.78,.78,.64)
    }
    for(const [x,z] of [[0,18],[13,-92],[101,132],[101,76],[105,18]]){
      pool(x,z,10,7,.89,true)
    }
  })
  t.colorSpace=T.NoColorSpace
  return t
}

// Planar reflection of the actual buildings, trees and evening sky.
// The virtual eye is below the lake and looks back through its surface.
export function reservoir(renderer:T.WebGLRenderer,scene:T.Scene,sky:T.Mesh,fx:Effects){
  const target=new T.WebGLRenderTarget(768,432,{depthBuffer:true})
  const vp=fx.u.mirrorVP.value,mirror=new T.PerspectiveCamera()
  const frustum=new T.Frustum(),view=new T.Matrix4(),old=new T.Matrix4().multiplyScalar(0)
  const lake=new T.Box3(new T.Vector3(-255,0,-20.5),new T.Vector3(-61,.02,152.5))
  let lastMirror=-10,valid=false
  const oldEye=new T.Vector3(),oldForward=new T.Vector3()
  const dir=new T.Vector3()
  const hide=scene.children.filter(o=>o.name.startsWith('floor:')||o.name.startsWith('lamp:')||o.name.startsWith('weather:')||
    o instanceof T.Mesh&&/^(road|paving)-diffuse$/.test(o.material.map?.name))
  fx.u.mirrorMap.value=target.texture
  function refresh(camera:T.PerspectiveCamera){
    if(fx.u.hologram.value>.96)return
    view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    const wet=fx.u.wetness.value>.001||fx.u.ice.value>.001
    if(!wet&&!frustum.setFromProjectionMatrix(view).intersectsBox(lake))return
    // The surface waves remain live in the main pass. A stationary reflection
    // only needs refreshes for moving actors, wind and the cloud layer.
    const now=fx.u.clockSec.value
    camera.getWorldDirection(dir)
    // The shader projects world positions through the last reflected view.
    // Reuse that exact pair for a small translation, not a screen-space copy.
    // Large pans and changes in light, zoom or camera mode refresh immediately.
    const distant=!wet&&lake.distanceToPoint(camera.position)>19
    const localActor=wet&&fx.u.avatar.value>.5
    const lifetime=distant?.23:localActor?.049:.11
    const age=now-lastMirror
    if(valid&&age>=0&&age<lifetime&&oldEye.distanceToSquared(camera.position)<(distant?.42:localActor?.011:.0484)&&
      oldForward.dot(dir)>(distant?.99967:.99996)&&mirror.projectionMatrix.elements[5]===camera.projectionMatrix.elements[5]&&
      Math.abs(mirror.projectionMatrix.elements[8]+camera.projectionMatrix.elements[8])<1e-5)return
    if(valid&&old.equals(view)&&age>=0&&age<(localActor?.049:distant?.28:.18))return
    valid=true
    oldEye.copy(camera.position);oldForward.copy(dir)
    lastMirror=now
    old.copy(view)
    mirror.position.copy(camera.position);mirror.position.y=.03-mirror.position.y
    dir.y*=-1
    mirror.up.set(0,-1,0)
    mirror.lookAt(dir.add(mirror.position));mirror.updateMatrixWorld()
    mirror.projectionMatrix.copy(camera.projectionMatrix)
    mirror.projectionMatrix.elements[8]*=-1
    mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert()
    vp.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
    sky.position.copy(mirror.position)
    const visible=hide.filter(o=>o.visible)
    for(const o of visible)o.visible=false
    const saved=renderer.getRenderTarget()
    try{
      renderer.setRenderTarget(target)
      renderer.render(scene,mirror)
    }finally{
      renderer.setRenderTarget(saved)
      sky.position.copy(camera.position)
      for(const o of visible)o.visible=true
    }
  }
  return {refresh,dispose:()=>target.dispose(),invalidate:()=>{valid=false}}
}

// A short-range second shadow map follows the active skinned mesh. This
// keeps fingers and shoes defined without re-rendering the campus shadow map.
export function walkerShadow(renderer:T.WebGLRenderer,scene:T.Scene,sun:T.DirectionalLight,fx:Effects){
  const pass=new T.OrthographicCamera(-2.6,2.6,2.6,-2.6,.08,14)
  const target=new T.WebGLRenderTarget(192,192,{depthBuffer:false})
  const caster=new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide,depthTest:false,toneMapped:false})
  const dir=sun.position.clone().normalize(),saved=new T.Color()
  const u=fx.u
  u.silhouette.value=target.texture
  pass.layers.set(6)
  let prev=-1
  const oldPosition=new T.Vector3(),oldSun=new T.Vector3()
  function update(active:boolean,player:T.Vector3,still=false){
    u.avatar.value=Number(active)
    if(!active){prev=-1;return}
    const now=u.clockSec.value
    if(still&&now-prev<.092&&player.equals(oldPosition)&&oldSun.equals(sun.position))return
    prev=now;oldPosition.copy(player);oldSun.copy(sun.position)
    dir.copy(sun.position).sub(sun.target.position).normalize()
    pass.position.copy(player).addScaledVector(dir,7)
    pass.lookAt(player);pass.updateMatrixWorld()
    u.shadowVP.value.multiplyMatrices(pass.projectionMatrix,pass.matrixWorldInverse)
    const bg=scene.background,old=renderer.getRenderTarget(),oldOverride=scene.overrideMaterial
    renderer.getClearColor(saved)
    try{
      scene.background=null;scene.overrideMaterial=caster
      renderer.setClearColor(0x000000);renderer.setRenderTarget(target)
      renderer.render(scene,pass)
    }finally{
      scene.overrideMaterial=oldOverride;scene.background=bg
      renderer.setRenderTarget(old);renderer.setClearColor(saved)
    }
  }
  return {update,dispose:()=>{caster.dispose();target.dispose()}}
}
