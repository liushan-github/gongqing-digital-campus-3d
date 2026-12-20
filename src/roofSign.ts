import * as T from 'three'
import {roofPaths} from './roofPaths'
import type {Effects} from './materials'

// The roof of the administration building carries only the first four
// characters. Keep the brush outlines and the gaps between strokes.
export function roofSign(world:T.Scene,fx:Effects){
  const path=new T.ShapePath()
  for(const xy of roofPaths){
    path.moveTo(xy[0],xy[1])
    for(let j=2;j<xy.length;j+=2)path.lineTo(xy[j],xy[j+1])
    path.currentPath!.closePath()
  }
  const metal=new T.ExtrudeGeometry(path.toShapes(false),{
    depth:.21,bevelEnabled:true,bevelSegments:1,bevelSize:.33,bevelThickness:.008
  }).scale(.014,.013,1)
  const sign=new T.Mesh(metal,fx.prepare(new T.MeshStandardMaterial({
    color:0xc22624,metalness:.22,roughness:.38,emissive:0x380807
  })))
  sign.name='南昌大学'
  sign.position.set(0,28.6,.58)
  sign.castShadow=true;sign.receiveShadow=true
  world.add(sign)
  return sign
}
