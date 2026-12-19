"""Bind authored facade maps, camera composition, HDR environment and luminaires."""
from pathlib import Path
import bpy,json,math
from mathutils import Vector
import site_import
root=Path.cwd()
cache=root/'.dashboard-workflow/blender'
scene=bpy.context.scene

for mat in list(bpy.data.materials):
    if not mat.use_nodes:continue
    nt=mat.node_tree
    bsdf=next((n for n in nt.nodes if n.type=='BSDF_PRINCIPLED'),None)
    if bsdf is None:continue
    name=mat.name.split('_')[0]
    filename=cache/(name+'.png')
    if filename.exists():
        tex=nt.nodes.new('ShaderNodeTexImage')
        tex.image=bpy.data.images.load(str(filename),check_existing=True)
        tex.location=(-720,310)
        mix=nt.nodes.new('ShaderNodeMixRGB')
        mix.location=(-320,260)
        mix.blend_type='MULTIPLY';mix.inputs[0].default_value=1
        mix.inputs[2].default_value=bsdf.inputs['Base Color'].default_value
        nt.links.new(tex.outputs['Color'],mix.inputs[1])
        nt.links.new(mix.outputs[0],bsdf.inputs['Base Color'])
        if name.startswith('glass'):
            bsdf.inputs['Metallic'].default_value=.28
            if name in ['glass3','glass4','glass5','glassDoor']:
                nt.links.new(tex.outputs['Color'],bsdf.inputs['Emission Color'])
                bsdf.inputs['Emission Strength'].default_value=1.05
    if name.startswith(('stone','masonry','roofDeck')) or 'Granite' in name:
        noise=nt.nodes.new('ShaderNodeTexNoise')
        noise.location=(-710,-260)
        noise.inputs['Scale'].default_value=31.
        noise.inputs['Detail'].default_value=4
        bump=nt.nodes.new('ShaderNodeBump')
        bump.location=(-320,-260)
        bump.inputs['Distance'].default_value=.004
        bump.inputs['Strength'].default_value=.38
        coords=nt.nodes.new('ShaderNodeTexCoord')
        coords.location=(-1020,-260)
        nt.links.new(coords.outputs['Object'],noise.inputs['Vector'])
        nt.links.new(noise.outputs['Fac'],bump.inputs['Height'])
        nt.links.new(bump.outputs[0],bsdf.inputs['Normal'])

site_import.build()
studio=bpy.data.collections.new('Lighting & cameras | 黄昏光照与镜头')
scene.collection.children.link(studio)
def add(name,data,xyz):
    o=bpy.data.objects.new(name,data)
    studio.objects.link(o)
    o.location=xyz
    return o

world=scene.world=bpy.data.worlds.new('Evening Field / Poly Haven')
world.use_nodes=True
nt=world.node_tree
sky=nt.nodes.new('ShaderNodeTexEnvironment')
sky.location=(-550,240)
sky.image=bpy.data.images.load(str(root/'model/environment/evening-field.hdr'))
bg=nt.nodes.get('Background')
nt.links.new(sky.outputs[0],bg.inputs[0]);bg.inputs[1].default_value=.48
def light(name,kind,pos,energy,color,radius):
    info=bpy.data.lights.new(name,kind)
    info.energy=energy;info.color=color
    if kind=='SUN':info.angle=radius
    else:info.shadow_soft_size=radius
    return add(name,info,pos)
sun=light('Sun | 低角度日光','SUN',(-247,-96,156),2.6,(1,.70,.42),.052)
sun.rotation_euler=(-sun.location).to_track_quat('-Z','Y').to_euler()
for i,(x,z,h) in enumerate(json.loads((cache/'site.json').read_text())['lamps']):
    light(f'Lantern {i+1:02d}','POINT',(x,-z,h-.33),92*(h/5)**1.55,(1.,.49,.17),.24)
for x,z in [(0,16.6),(13,-94),(101,131),(101,75),(105,17)]:
    for d in [-3.,0.,3.]:
        light('Foyer | 入口照明','POINT',(x+d,-z,3.15),124,(1,.51,.22),.46)
def view(name,from_,to,lens):
    data=bpy.data.cameras.new(name)
    data.clip_end=2200;data.lens=lens;data.clip_start=.09
    camera=add(name,data,from_)
    camera.rotation_euler=(Vector(to)-camera.location).to_track_quat('-Z','Y').to_euler()
    return camera
scene.camera=view('Campus | 校园总览',(85.89,-313.76,115.7),(10.19,-67.7,0),43)
view('Portico | 行政大楼',(31,-89,16),(1,0,12),42)
view('Avenue | 林荫路',(-2.4,-95,1.68),(0,-8,10),31)
view('Library | 图书馆正面',(-21,45,9),(11,100,12),36)
view('Lake | 湖岸',(-143,-59,8),(-13,-9,9),39)
# Open the project on its master camera; orbiting immediately frames the grounds.
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type!='VIEW_3D':continue
        space=area.spaces.active
        space.camera=scene.camera
        space.clip_end=2400
        space.overlay.show_overlays=False
        space.shading.color_type='MATERIAL'
        space.shading.show_cavity=True
        region=space.region_3d
        region.view_location=(10,-67,5)
        region.view_distance=306
        region.view_rotation=scene.camera.rotation_euler.to_quaternion()
        region.view_camera_zoom=12
        region.view_perspective='CAMERA'
scene.render.filepath='//campus-render.png'
scene.render.film_transparent=False
bpy.context.preferences.filepaths.save_version=0
for image in bpy.data.images:
    if image.source!='FILE':continue
    if not image.packed_file: image.pack()
    assert image.packed_file,image.name
    image.filepath_raw='//textures/'+(Path(image.filepath).name or image.name+'.png')
dst=root/'model/blender/campus.blend'
bpy.ops.wm.save_as_mainfile(filepath=str(dst),compress=True,relative_remap=False)
print('Packed campus',len(bpy.data.images),'images',len(bpy.data.objects),'objects',dst.stat().st_size)

