"""Render alpha-cutout distance LODs from the same trees as the foreground."""
from pathlib import Path
import bpy,math
from mathutils import Vector
from site_import import _prototype
root=Path.cwd()
cache=root/'.dashboard-workflow/blender'
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=12
scene.cycles.max_bounces=4
scene.cycles.transparent_max_bounces=16
scene.render.film_transparent=True
scene.render.resolution_x=1024
scene.render.resolution_y=512
scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG'
scene.render.image_settings.color_mode='RGBA'
scene.world=bpy.data.worlds.new('Woodland')
scene.world.use_nodes=True
scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value=1.45
scene.world.node_tree.nodes['Background'].inputs['Color'].default_value=(.80,.92,1.,1.)
def add(name,data,point):
    ob=bpy.data.objects.new(name,data)
    ob.location=point
    scene.collection.objects.link(ob)
    return ob
for i,name in enumerate(('plane-tree','sugar-maple')):
    group,lo,h=_prototype(bpy,cache,name)
    scale=9.4/h
    obj=add(name,None,(i*10-5,0,-lo*scale))
    obj.instance_type='COLLECTION'
    obj.instance_collection=group
    obj.scale=(scale,scale,scale)
    obj.rotation_euler.z=i*1.39
lamp=bpy.data.lights.new('Sun','SUN')
lamp.energy=4.4;lamp.angle=.12;lamp.color=(1,.83,.65)
light=add('Sun',lamp,(-15,-9,15))
light.rotation_euler=(-light.location).to_track_quat('-Z','Y').to_euler()
scene.camera=add('View',bpy.data.cameras.new('Ortho'),(0,-64,4.76))
scene.camera.rotation_euler[0]=math.pi/2
scene.camera.data.type='ORTHO'
scene.camera.data.ortho_scale=20
scene.render.filepath=str(root/'public/images/environment/gongqing-campus-forest.png')
bpy.ops.render.render(write_still=True)

