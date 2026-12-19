import bpy,hashlib,json
from pathlib import Path
root=Path.cwd()
src=root/'model/blender/campus.blend'
bpy.ops.wm.open_mainfile(filepath=str(src),load_ui=False,use_scripts=False)
scene=bpy.context.scene
images=[i for i in bpy.data.images if i.source=='FILE' and i.users]
missing=[i.name for i in images if not i.packed_file or not i.size[0] or not i.size[1]]
check={'sha256':hashlib.sha256(src.read_bytes()).hexdigest(),'cameras':[x.name for x in scene.objects if x.type=='CAMERA'],
    'renderEngine':scene.render.engine,'packedTextures':len(images),'missing':missing,
    'lights':len([o for o in scene.objects if o.type=='LIGHT']),
    'objects':len(scene.objects),'collections':len(bpy.data.collections)}
print(check)
assert check['lights']>60 and len(check['cameras'])==5 and not missing and len(images)>25
(root/'.dashboard-workflow/blender/check.json').write_text(json.dumps(check,ensure_ascii=False,indent=2))

