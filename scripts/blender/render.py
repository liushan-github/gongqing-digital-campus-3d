import bpy,os
from pathlib import Path
root=Path.cwd()
scene=bpy.context.scene
cam=os.environ.get('CAMPUS_CAMERA','Campus')
scene.camera=next(ob for ob in scene.objects if ob.type=='CAMERA' and ob.name.startswith(cam+' |'))
scene.render.resolution_percentage=int(os.environ.get('CAMPUS_SCALE','75'))
scene.cycles.samples=int(os.environ.get('CAMPUS_SAMPLES','12'))
scene.cycles.use_denoising=True
scene.cycles.max_bounces=4
scene.render.filepath=str(root/'qa'/('cycles-'+cam.lower()+'.png'))
bpy.ops.render.render(write_still=True)

