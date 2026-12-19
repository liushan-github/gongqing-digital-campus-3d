import bpy
from pathlib import Path
dst=Path.cwd()/'.dashboard-workflow/blender/structure.glb'
res=bpy.ops.export_scene.gltf(filepath=str(dst),export_format='GLB',export_animations=False,export_yup=True,
    export_normals=True,export_texcoords=True,export_vertex_color='ACTIVE',export_all_vertex_colors=False,
    export_materials='EXPORT',export_cameras=False,export_lights=False,export_attributes=False,export_apply=True)
if 'FINISHED' not in res: raise RuntimeError('Failed to export')
print('Exported',dst.name,dst.stat().st_size)

