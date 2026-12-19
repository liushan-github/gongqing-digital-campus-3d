"""Build the structural asset, in metres, independently of the browser renderer."""
import bpy,sys,json,hashlib,time,math
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import importlib
from datetime import datetime,timedelta,timezone
from array import array

root=Path.cwd()
cache=root/'.dashboard-workflow/blender'
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.name='共青学院 · 校园建筑与场地'
scene.unit_settings.system='METRIC'
scene.render.engine='CYCLES'
scene.cycles.samples=48
scene.cycles.use_denoising=True
scene.cycles.max_bounces=5
scene.cycles.transparent_max_bounces=10
scene.render.resolution_x=1920
scene.render.resolution_y=1080
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.render.image_settings.file_format='PNG'
scene.render.resolution_percentage=100
scene['accuracy']='Visual reconstruction from published photographs. Inferred dimensions, not surveyed.'
report={'version':bpy.app.version_string,'units':'metres','axes':'Web (x,y,z) to Blender (x,-z,y)','timeZone':'Asia/Shanghai','steps':[]}
now=lambda:datetime.now(timezone(timedelta(hours=8))).isoformat(timespec='seconds')
for name in ['architecture','fixtures','avenue']:
    module=importlib.import_module(name)
    path=Path(module.__file__)
    step={'script':path.relative_to(root).as_posix(),'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'start':now()}
    module.build()
    step.update(end=now(),objects=len(scene.objects),collections=len(bpy.data.collections),status='通过')
    report['steps'].append(step)
bpy.context.view_layer.update()
parts=[o for o in scene.objects if o.type=='MESH']
# Bake contact occlusion into a separate vertex colour attribute. Sample a
# hemisphere in world space. Preserve the unmodified base materials in Blender.
verts,faces=[],[]
for o in parts:
    off=len(verts)
    verts.extend(o.matrix_world@v.co for v in o.data.vertices)
    faces.extend(tuple(off+i for i in p.vertices) for p in o.data.polygons)
tree=BVHTree.FromPolygons(verts,faces)
report['structure']={'meshCount':len(parts),'vertices':len(verts),'faces':len(faces)}
directions=[]
for i in range(14):
    z=(i+.5)/14
    phi=i*2.399963
    radius=math.sqrt(1-z*z)
    directions.append(Vector((radius*math.cos(phi),radius*math.sin(phi),z)))
samples=0
for o in parts:
    me=o.data
    if me.color_attributes:continue
    colors=me.color_attributes.new(name='Ambient',type='BYTE_COLOR',domain='POINT')
    values=array('f')
    cache_ao={}
    for v in me.vertices:
        p=o.matrix_world@v.co
        key=tuple(round(t*40) for t in p)
        if key not in cache_ao:
            total=0
            for d in directions:
                hit=tree.ray_cast(p+d*.042,d,2.6)[-1]
                if hit is not None:total+=1-hit/2.6
            cache_ao[key]=max(.44,min(1.0,1.07-total*.046))
            samples+=1
        k=cache_ao[key]
        values.extend((k,k,k,1))
    colors.data.foreach_set('color',values)
    me.color_attributes.active_color=colors
report['structure']['aoSamples']=samples*len(directions)
(cache/'build.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
print(report)

