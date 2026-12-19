// Check the exported site plan, using the same coordinates as the player.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const path='.dashboard-workflow/blender/'
const site=JSON.parse(readFileSync(path+'site.json'))
const pads=site.solids.filter(b=>b.id&&b.h>6&&b.w>10).map(b=>[b.x,b.z,b.w,b.d])
const group=key=>site.meshes.find(m=>m.name==='floor:'+key).instances.map(([t])=>[t[12],t[14],t[0],-t[6]])
const streets=group('road'),play=[...group('pitch'),...group('basket')]
const trees=site.trees.map(([x,z])=>[x,z,.31,.31])
const lamps=site.lamps.map(([x,z])=>[x,z,.24,.24])
const counts={}
function check(key,a,b){
 const collisions=[]
 for(const [x,z,w,d] of a)for(const [u,v,l,h] of b){
   if(Math.abs(x-u)<(w+l)/2&&Math.abs(z-v)<(h+d)/2)collisions.push([x,z,u,v])
 }
 counts[key]=a.length*b.length
 assert.deepEqual(collisions,[],key)
}
check('road-building',streets,pads)
check('sports-building',play,pads)
check('sports-road',play,streets)
check('tree-road',trees,streets)
check('tree-building',trees,pads)
check('tree-sports',trees,play)
check('lamp-road',lamps,streets)
check('lamp-building',lamps,pads)
check('lamp-sports',lamps,play)
writeFileSync(path+'footprints.json',JSON.stringify({status:'通过',checks:counts,trees:trees.length,lamps:lamps.length}))
console.log(counts)

