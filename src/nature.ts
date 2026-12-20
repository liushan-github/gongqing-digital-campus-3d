import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'
import cloudImage from '../model/environment/kloofendal_48d_partly_cloudy_puresky_2k.hdr?url'
import {skyFragment,skyPaint} from './weather'
import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {loadGLB} from './walker'
import maple from '../model/environment/sugar-maple-lod2.glb?url'
import ginkgo from '../model/environment/ginkgo-tree-lod2.glb?url'
import tree from '../model/environment/plane-tree-lod2.glb?url'
import {textureURL} from './resources'
import type {Effects} from './materials'
import {avenueSpecies,plantMotion} from './botany'

export function vegetation(){
  const loader=new T.TextureLoader()
  const foliage=loader.load(textureURL('forest'))
  foliage.colorSpace=T.SRGBColorSpace
  foliage.anisotropy=4
  const maple=foliage.clone()
  foliage.repeat.x=maple.repeat.x=.5;maple.offset.x=.5
  return {oak:foliage,linden:maple}
}
export function skyDome(fx:Effects){
  const skyTex=new T.TextureLoader().load(textureURL('dusk'))
  // Wrap in the sampler, so screen-space LOD stays continuous across the seam.
  skyTex.wrapS=T.RepeatWrapping
  skyTex.colorSpace=T.SRGBColorSpace
  const dome=new T.Mesh(new T.SphereGeometry(1180,80,48),new T.MeshBasicMaterial({map:skyTex,fog:false,color:0xd6e4ff,side:T.BackSide}))
  // DataTextureLoader assigns its own default wrap after decoding.
  const cloudMap=new HDRLoader().load(cloudImage,map=>{
    map.wrapS=T.RepeatWrapping
    map.needsUpdate=true
  })
  dome.material.addEventListener('dispose',()=>cloudMap.dispose())
  dome.scale.x=-1;dome.rotation.y=.8;dome.material.toneMapped=false
  // Draw only sky pixels left uncovered by opaque terrain and buildings.
  dome.renderOrder=9;dome.material.depthWrite=false
  // Only sample sky above the photographed horizon. Sky below the skyline
  // fades into aerial haze as the pilot climbs.
  dome.material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,fx.u,{cloudMap:{value:cloudMap}})
    shader.vertexShader='varying vec3 worldRay;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n worldRay=mat3(modelMatrix)*position;')
    shader.fragmentShader=skyFragment+shader.fragmentShader.replace('#include <map_fragment>',skyPaint)
  }
  return dome
}
// Close the far edge of the site without pinning the hills to the camera.
export function horizon(fx:Effects){
  const group=new T.Group()
  // Three separate ridgelines, with valley folds and a blue haze that
  // increases with distance. Join both ends at the same periodic sample.
  for(let k=0;k<3;k++){
    const seg=1416,layers=8
    const ring=new T.PlaneGeometry(1,1,seg,layers)
    const v=ring.attributes.position
    const colors=new T.BufferAttribute(new Float32Array(v.count*3),3)
    const low=new T.Color([0x314c3f,0x496157,0x70817b][k])
    const high=new T.Color([0x5a7650,0x718265,0x8e9480][k])
    const fog=new T.Color(0x93abbc)
    for(let j=0;j<=layers;j++){
      const t=j/layers,peak=Math.sin(Math.PI*t)
      for(let i=0;i<=seg;i++){
        const a=i*Math.PI*2/seg
        const s=(f:number)=>Math.sin(f*a+k*3.4+f*.41+t*3.5)
        const d=395+132*k+24*s(7)+j*9.5
        const fold=8*s(16)+3.3*s(47)+1.65*s(92)+.85*s(151)+.7*s(257)+.42*s(433)+.35*s(619)
        const height=21+k*19+12*s(5)+10*s(3)+fold+.33*s(683)+.21*s(919)
        const point=j*(seg+1)+i
        v.setXYZ(point,d*Math.cos(a),-5+peak*height,d*Math.sin(a))
        const tint=low.clone().lerp(high,Math.max(0,.49*peak+.21*s(28)+.21*s(65)+.08*s(183)))
        tint.multiplyScalar(.95+.075*s(73)+.058*s(197)+.061*s(419)).lerp(fog,.14*k+.17*(1.-peak))
        colors.setXYZ(point,tint.r,tint.g,tint.b)
      }
    }
    ring.setAttribute('color',colors)
    ring.computeVertexNormals()
    const mat=fx.prepare(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:0x091419}))
    group.add(new T.Mesh(ring,mat))
  }
  return group
}
// Split the longest span in half. Clusters stay compact along roads and
// around the lake. Three independently culls them for eye, sun and reflection.
function clusters(trees:number[][]):number[][][]{
  const x=trees.map(t=>t[0]),z=trees.map(t=>t[1])
  const dx=Math.max(...x)-Math.min(...x),dz=Math.max(...z)-Math.min(...z)
  if(Math.max(dx,dz)<=72||trees.length<6)return [trees]
  const axis=dx>dz?0:1
  const row=axis===0?x:z
  const mid=(Math.max(...row)+Math.min(...row))*.5
  return [...clusters(trees.filter(t=>t[axis]<mid)),...clusters(trees.filter(t=>t[axis]>=mid))]
}
export async function avenue(renderer:T.WebGLRenderer,fx:Effects,trees:number[][]){
  const group=new T.Group()
  group.name='行道树和庭院树'
  for(const [index,path] of [tree,ginkgo,maple].entries()){
    const points=trees.filter(([x,z,,,original])=>avenueSpecies(x,z,original)===index)
    if(points.length)group.add(await species(renderer,fx,path,points,index))
  }
  return group
}

// The scan marks a spray's stiff central vein and flexible outer tips.
// Fold just the tips around the original joint. The index buffer, UVs,
// wind weights and corresponding shadow geometry are all shared.
function curlSprays(g:T.BufferGeometry,species:number){
  const xyz=g.getAttribute('position'),wind=g.getAttribute('_wind')
  if(!wind)return
  const color=g.getAttribute('color'),normals=g.getAttribute('normal')
  const p=new T.Float32BufferAttribute(new Float32Array(xyz.count*3),3)
  const n=new T.Vector3()
  // Each atlas spray has a separate stiff joint. Keep it fixed, but cup
  // the two sides of each spray around that joint instead of bending a
  // whole sheet of leaves in one direction. Both window and outdoor
  // instances share these positions, including their shadow passes.
  const joints=new Map<number,T.Vector3>()
  for(let i=0;i<xyz.count;i++)if(wind.getZ(i)<.5)
    joints.set(wind.getY(i),new T.Vector3().fromBufferAttribute(xyz,i))
  for(let i=0;i<xyz.count;i++){
    const x=xyz.getX(i),y=xyz.getY(i),z=xyz.getZ(i)
    const phase=wind.getY(i)*62.83
    const flex=T.MathUtils.smoothstep(wind.getZ(i),.4,.98)
    const rim=T.MathUtils.smoothstep(Math.hypot(x,z),.18,.77)
    const fold=Math.sin(phase+6*x-4*z)*Math.cos(5*y+3*z)
    const pitch=Math.sin(phase*.731+3.6*z-1.4*y)
    // Fans of ginkgo foliage tend to hang down at the ends. Raise a
    // few individual tufts toward daylight to break up horizontal rows.
    // Do not lower the pruned edge above pedestrian head height.
    const clearance=T.MathUtils.smoothstep(y,-.73,-.29)
    const strength=(species===1?.128:.101)*flex*(.31+.69*rim)*clearance
    const joint=joints.get(wind.getY(i))
    const across=joint ? (x-joint.x)*Math.sin(phase)+(z-joint.z)*Math.cos(phase) : 0
    const roll=Math.tanh(7*across)
    const cup=roll*roll-.44
    const drop=(.61*fold+.39*pitch+.44*roll+.51*cup-(species===1?.24:.08))*strength
    p.setXYZ(i,x+strength*(.43*pitch-.24*x-.24*roll),y+drop,z+strength*(.39*fold-.25*z+.21*cup))
    n.fromBufferAttribute(normals,i)
    n.set(n.x+(fold*.16+.27*roll)*flex,n.y+(pitch*.22+.24*cup)*flex,n.z-(pitch*.11+.18*roll)*flex).normalize()
    normals.setXYZ(i,n.x,n.y,n.z)
    if(color){
      // Bake the occlusion transition into the existing vertex colour.
      const light=.69+.17*rim+.17*flex+.15*fold+.107*pitch+.15*roll
      color.setXYZ(i,color.getX(i)*light*(1+.105*pitch),color.getY(i)*light,color.getZ(i)*light*(1-.12*pitch))
    }
  }
  g.setAttribute('position',p)
  g.computeBoundingBox()
  g.computeBoundingSphere()
}

// Growth profiles bend the stem and rotate the scaffold limbs together.
// Bake once in model space so leaf cards, bark and depth passes agree.
// The lower 4% stays fixed in the original tree grate.
function treeForm(source:T.BufferGeometry,node:T.Matrix4,height:number,form:number,leaf:boolean){
  const g=source.clone(),positions=source.getAttribute('position')
  const out=new T.Float32BufferAttribute(new Float32Array(positions.count*3),3)
  const v=new T.Vector3(),inv=node.clone().invert()
  const normals=g.getAttribute('normal')
  const [bend,twist,lift,spread,tilt]=[
    [.041,.83,.11,.86,.16],[-.035,-.72,.047,.98,-.12],[.026,-.52,.145,.76,-.19],
    [.013,.37,.178,.94,-.078]
  ][form-1]
  for(let i=0;i<positions.count;i++){
    v.fromBufferAttribute(positions,i).applyMatrix4(node).multiplyScalar(1/height)
    const {x,y,z}=v,t=T.MathUtils.smoothstep(y,.04,.63)
    // Branches from the same fork differ in spread and inclination.
    // Weight the polar warp to zero at the trunk and crown apex.
    const radial=Math.hypot(x,z)
    const azimuth=Math.atan2(x,z)
    const arm=T.MathUtils.smoothstep(radial,.022,.156)*(1-T.MathUtils.smoothstep(y,.71,.99))
    const fork=arm*Math.sin(azimuth*2+form*1.93+y*3.4)
    const w=Math.sin(Math.max(0,y)*Math.PI),a=twist*t+.23*fork
    const c=Math.cos(a),s=Math.sin(a)
    // Pruning raises the lowest fork, compressing the upper canopy.
    // Young replacements are crown-raised above head height. The taper
    // preserves the planting level and the measured upper canopy height.
    const rise=form===4
      ? lift*T.MathUtils.smoothstep(y,.033,.182)*(1-T.MathUtils.smoothstep(y,.185,.92))
      : lift*w*T.MathUtils.smoothstep(y,.04,.30)
    const reach=T.MathUtils.smoothstep(y,.10,.37)
    // A slightly bowed stem, rather than parallel vertical cylinders.
    const bow=bend*Math.sin(y*Math.PI*2.4)*T.MathUtils.smoothstep(y,.04,.31)*.68
    const width=(1+(spread-1)*T.MathUtils.smoothstep(y,.14,.35))*(1-.12*Math.max(0,fork))
    // Lower scaffold limbs curve toward daylight at different rates.
    // Apply the same height correction to bark, twig and leaf positions.
    const liftSide=(.21+.16*Math.sin(3*azimuth+form*2.15))*radial
      *T.MathUtils.smoothstep(radial,.018,.18)*(1-T.MathUtils.smoothstep(y,.39,.69))
    v.set((x*c-z*s)*width+bend*t+bow,
          y+rise+tilt*(x-.7*z)*reach+liftSide+.041*fork*T.MathUtils.smoothstep(y,.31,.53),
          (z*c+x*s)*(1-.16*t)+bend*w*t*.6)
    // Curl the outer ends of a spray in three dimensions. Coordinates
    // shared at the seam of two triangles receive the exact same offset.
    if(leaf){
      const tip=T.MathUtils.smoothstep(radial,.09,.29)
      const tipBend=Math.sin(41*x+23*z+form)*Math.sin(32*y-16*z)*tip
      v.y+=.014*tipBend
      v.x+=.009*tipBend
      v.z+=.007*tipBend
    }
    v.multiplyScalar(height).applyMatrix4(inv)
    out.setXYZ(i,v.x,v.y,v.z)
    if(leaf){
      // Preserve the scan's soft leaf normals as each branch turns.
      v.fromBufferAttribute(normals,i)
      normals.setXYZ(i,c*v.x-s*v.z,v.y,s*v.x+c*v.z)
    }
  }
  g.setAttribute('position',out)
  if(!leaf){
    g.deleteAttribute('normal')
    g.computeVertexNormals()
  }
  g.computeBoundingBox()
  g.computeBoundingSphere()
  return g
}

async function species(renderer:T.WebGLRenderer,fx:Effects,path:string,trees:number[][],index:number){
  const {scene}=await loadGLB(renderer,path)
  scene.updateMatrixWorld(true)
  const bounds=new T.Box3().setFromObject(scene,true),height=bounds.max.y-bounds.min.y
  const group=new T.Group(),p=new T.Object3D(),tx=new T.Matrix4(),tone=new T.Color()
  const anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),4)
  // Use a single transform per tree, including its bark and leaf submeshes.
  const variants:number[][][]=[[],[],[],[],[]]
  for(const tree of trees){
    const [x,z,,a]=tree
    const avenue=Math.abs(x)===10.8||Math.abs(x+13.2)<.54
    const form=!avenue ? 0 : index!==0 ? 4
      : Math.floor(4*T.MathUtils.euclideanModulo(a*89.7+z*.307+x*.6,1))
    variants[form].push(tree)
  }
  const batches=variants.flatMap((trees,form)=>trees.length
    ?clusters(trees).map(rows=>({form,rows})) : [])
    .map(({form,rows})=>({form,instances:rows.map(([x,z,h,angle])=>{
    const seed=Math.sin(x*8.81+z*19.56+angle*3.11)
    const crown=Math.cos(3.71*angle+z*.79)
    const warmth=Math.sin(x*.35+z*.31)*.61+seed*.39
    const scale=h/height
    // A little more exposed stem on the young replacements. The
    // variation is applied only to larger trees with ample clearance.
    const burial=form===4 ? .82*T.MathUtils.smoothstep(h,8.15,12.15)*(.85+.45*crown) : 0
    p.position.set(x,-.10-burial,z)
    p.rotation.y=angle+(Math.abs(x)===10.8 ? 2.58*seed : 0)
    if(form===4){
      // Stay inside the original crown proxy and clear the lamp heads.
      const width=index===2?.811:Math.abs(x)===10.8?1.21:.96
      p.scale.set((width+.045*crown)*scale,scale+burial/height,(width+.056*seed)*scale)
    }else p.scale.set((1.047+.107*crown)*scale,scale,(1.08+.13*seed)*scale)
    p.updateMatrix()
    return {matrix:p.matrix.clone(),seed,warmth}
  })}))
  const bark:T.BufferGeometry[]=[]
  let wood:T.MeshStandardMaterial|undefined
  scene.traverse(o=>{
    if(!(o instanceof T.Mesh))return
    const src=o.material as T.MeshStandardMaterial
    if(/autumn|grate/.test(o.name+' '+o.parent?.name)){
      src.dispose()
      return
    }
    if(src.alphaTest>0){
      curlSprays(o.geometry,index)
      plant(o.geometry,src,o.matrixWorld,true)
      return
    }
    // Both woody parts share UVs and bark material. Decode the quantised
    // positions before baking node transforms, preserving colours and wind.
    const geometry=o.geometry as T.BufferGeometry
    const attr=geometry.getAttribute('position')
    const xyz=new T.Float32BufferAttribute(new Float32Array(attr.count*3),3)
    for(let i=0;i<attr.count;i++)xyz.setXYZ(i,attr.getX(i),attr.getY(i),attr.getZ(i))
    geometry.setAttribute('position',xyz)
    geometry.applyMatrix4(o.matrixWorld)
    if(index===0&&/branches/i.test(o.name)){
      // Preserve the collar at the trunk and the thin twigs in the canopy.
      // Only taper the thick low lateral limbs, along their own scan normals.
      const normal=geometry.getAttribute('normal')
      for(let i=0;i<xyz.count;i++){
        const x=xyz.getX(i),y=xyz.getY(i),z=xyz.getZ(i)
        const scale=.047*T.MathUtils.smoothstep(Math.hypot(x,z),.53,2.4)
          *(1-T.MathUtils.smoothstep(y,7.65,9.4))
        xyz.setXYZ(i,x-normal.getX(i)*scale,y-normal.getY(i)*scale,z-normal.getZ(i)*scale)
      }
    }
    bark.push(geometry)
    wood=src
  })
  if(wood)plant(mergeGeometries(bark),wood,new T.Matrix4(),false)
  return group

  function plant(geometry:T.BufferGeometry,src:T.MeshStandardMaterial,node:T.Matrix4,leaf:boolean){
    for(const map of [src.map,src.normalMap])if(map)map.anisotropy=anisotropy
    const options={
      map:src.map,normalMap:src.normalMap,side:src.side,
      vertexColors:!!geometry.getAttribute('color'),
      normalScale:src.normalScale.clone().multiplyScalar(leaf ? .48 : index===0 ? .92 : .79)
    }
    const mat=leaf
      ?fx.prepare(new T.MeshLambertMaterial({...options,alphaTest:.444,alphaToCoverage:true}),0,'foliage')
      :fx.prepare(new T.MeshStandardMaterial({...options,roughness:.92,metalness:0,envMapIntensity:.44}))
    plantMotion(mat,fx,leaf?'leaf':'bark')
    const forms=[geometry]
    batches.forEach(({instances,form},cell)=>{
      const shape=forms[form]??=treeForm(geometry,node,height,form,leaf)
      const mesh=new T.InstancedMesh(shape,mat,instances.length)
      mesh.name=['悬铃木','银杏','糖枫'][index]+' / '+(leaf?'树冠':'树干')+' / '+cell
      mesh.castShadow=true;mesh.receiveShadow=true
      // Interior window trees borrow the same scanned mesh and atlas.
      if(cell===0&&index<2)mesh.userData.roomTree={index,leaf,node:node.clone(),height}
      instances.forEach(({matrix,seed,warmth},i)=>{
        if(!leaf){
          const value=(index===0 ? .49 : .86)+.114*seed
          tone.setRGB(value*(1+.076*warmth),value*.95,value*(.9-.09*warmth))
        }else if(index===1){
          if(form===4)tone.setRGB(.065+.019*warmth,.285+.046*seed,1.47-.16*warmth)
          else tone.setRGB(.56+warmth*.16,.77+.12*seed,.97-.11*warmth)
        }else if(form===4){
          tone.setRGB(.82+.21*warmth,.94+.095*seed,1.33-.21*warmth)
        }else{
          tone.setRGB(1.18+warmth*.42,1.13+.23*seed,1.66-.52*warmth)
        }
        mesh.setColorAt(i,tone)
        mesh.setMatrixAt(i,tx.multiplyMatrices(matrix,node))
      })
      // The stock incremental union grows with planting order. Also fit
      // around the centre of the grove and keep the tighter enclosure.
      mesh.computeBoundingSphere()
      const envelope=new T.Box3(),bounds=instances.map(({matrix})=>{
        const sphere=shape.boundingSphere!.clone().applyMatrix4(tx.multiplyMatrices(matrix,node))
        envelope.expandByPoint(sphere.center)
        return sphere
      })
      const centre=envelope.getCenter(new T.Vector3())
      const extent=Math.max(...bounds.map(b=>centre.distanceTo(b.center)+b.radius))
      if(extent<mesh.boundingSphere!.radius)mesh.boundingSphere!.set(centre,extent)
      mesh.boundingSphere!.radius+=.3 // wind at the crown
      group.add(mesh)
    })
    src.dispose()
  }
}
