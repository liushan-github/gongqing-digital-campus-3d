"""Transfer the Three.js site plan to a separate Cycles landscape collection."""

from array import array
from math import cos, sin, tau
from pathlib import Path
from random import Random
import json


# Texture tile length in metres, linear colour correction and normal intensity.
_PAVEMENT = {
    "road-diffuse": (2.1, (1., 1., 1.), 1.1),
    "lawn-diffuse": (2.2, (.29, .73, .32), .48),
    "paving-diffuse": (1.8, (1.6, 1.6, 1.6), 1.45),
}
_TREE_FILES = ("plane-tree", "ginkgo-tree", "sugar-maple")
_TINT = "SiteTint"


def _geometry(item):
    """One mesh per source batch. Bake instance matrices and colour into vertices."""
    pos, rgb, uv = item["vertices"], item["color"], item["uv"]
    count = len(pos) // 3
    index = item["faces"] or range(count)
    if (len(pos) % 3 or len(index) % 3 or (rgb and len(rgb) != len(pos))
            or (uv and len(uv) != count * 2) or min(index) < 0 or max(index) >= count):
        raise ValueError("Invalid site geometry: " + item["name"])
    pavement = _PAVEMENT.get(item["texture"])
    correction = pavement[1] if pavement else (1., 1., 1.)
    vertices, faces = [], []
    tints, texcoords = array("f"), array("f")
    for matrix, tint in item["instances"]:
        # Three.Matrix4 stores four columns. The rotation X,Y,Z -> X,-Z,Y
        # has positive determinant, so only reflected instances reverse winding.
        a,b,c,_,d,e,f,_,g,h,i,_,tx,ty,tz,_ = matrix
        mirrored = a*(e*i-f*h)-d*(b*i-c*h)+g*(b*f-c*e) < 0
        base = len(vertices)
        r,green,blue = (u*v for u,v in zip(tint,correction))
        for k in range(0,len(pos),3):
            x,y,z = pos[k:k+3]
            vertices.append((a*x+d*y+g*z+tx, -(c*x+f*y+i*z+tz), b*x+e*y+h*z+ty))
            if rgb:
                tints.extend((r*rgb[k],green*rgb[k+1],blue*rgb[k+2],1.))
            else:
                tints.extend((r,green,blue,1.))
        for k in range(0,len(index),3):
            p,q,s = index[k:k+3]
            if mirrored:
                q,s = s,q
            if p==q or q==s or p==s:
                continue
            face = (base+p,base+q,base+s)
            faces.append(face)
            if pavement:
                tile = pavement[0]
                for idx in face:
                    u,v,_ = vertices[idx]
                    texcoords.extend((u/tile,v/tile))
            elif uv:
                for idx in (p,q,s):
                    texcoords.extend(uv[idx*2:idx*2+2])
    return vertices, faces, tints, texcoords


def _water(nodes, links, shader):
    # Low-frequency ripples in world metres, with short wind-driven wavelets.
    shader.inputs["Base Color"].default_value = (.006, .062, .082, 1.)
    shader.inputs["Roughness"].default_value = .155
    shader.inputs["Metallic"].default_value = .12
    shader.inputs["IOR"].default_value = 1.333
    shader.inputs["Coat Weight"].default_value = .35
    shader.inputs["Coat Roughness"].default_value = .085
    position = nodes.new("ShaderNodeNewGeometry")
    position.location = (-1060,40)
    stretch = nodes.new("ShaderNodeVectorMath")
    stretch.operation = "MULTIPLY"
    stretch.inputs[1].default_value = (.55,2.2,1.)
    stretch.location = (-840,40)
    links.new(position.outputs["Position"],stretch.inputs[0])
    noise = nodes.new("ShaderNodeTexNoise")
    noise.location = (-620,40)
    noise.inputs["Scale"].default_value = 1.9
    noise.inputs["Detail"].default_value = 3.5
    noise.inputs["Roughness"].default_value = .57
    noise.inputs["Distortion"].default_value = .38
    links.new(stretch.outputs[0],noise.inputs["Vector"])
    bump = nodes.new("ShaderNodeBump")
    bump.location = (-360,40)
    bump.inputs["Strength"].default_value = .24
    bump.inputs["Distance"].default_value = .074
    links.new(noise.outputs["Fac"],bump.inputs["Height"])
    links.new(bump.outputs["Normal"],shader.inputs["Normal"])


def _material(bpy, root, cache, item):
    name, texture = item["name"], item["texture"]
    mat = bpy.data.materials.new("Site / "+name)
    mat.use_nodes = True
    mat.use_backface_culling = False
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    shader = next(n for n in nodes if n.type=="BSDF_PRINCIPLED")
    if name == "floor:water":
        _water(nodes,links,shader)
        return mat
    shader.inputs["Roughness"].default_value = .68 if texture=="road-diffuse" else .85
    tint = nodes.new("ShaderNodeVertexColor")
    tint.layer_name = _TINT
    tint.location = (-820,360)
    colour = tint.outputs["Color"]

    def image_node(path, y, normal=False):
        node = nodes.new("ShaderNodeTexImage")
        node.location = (-820,y)
        node.image = bpy.data.images.load(str(path),check_existing=True)
        node.extension = "REPEAT" if texture in _PAVEMENT else "CLIP"
        if normal:
            node.image.colorspace_settings.name = "Non-Color"
        return node

    if texture:
        if texture in _PAVEMENT:
            env = root/"public"/"images"/"environment"
            colour_file = env/("gongqing-campus-"+texture+".jpg")
            normal_file = env/("gongqing-campus-"+texture.replace("diffuse","normal")+".jpg")
            normal = image_node(normal_file,-310,True)
            bump = nodes.new("ShaderNodeNormalMap")
            bump.location = (-440,-310)
            bump.inputs["Strength"].default_value = _PAVEMENT[texture][2]
            links.new(normal.outputs["Color"],bump.inputs["Color"])
            links.new(bump.outputs["Normal"],shader.inputs["Normal"])
        elif texture.startswith("print") and texture[5:].isdigit():
            colour_file = cache/(texture+".png")
        else:
            raise ValueError("Unknown site texture: "+texture)
        tex = image_node(colour_file,120)
        mix = nodes.new("ShaderNodeMixRGB")
        mix.location = (-440,160)
        mix.blend_type = "MULTIPLY"
        mix.inputs[0].default_value = 1.
        links.new(colour,mix.inputs[1])
        links.new(tex.outputs["Color"],mix.inputs[2])
        colour = mix.outputs[0]
        if texture.startswith("print"):
            links.new(tex.outputs["Alpha"],shader.inputs["Alpha"])
        if name=="南昌大学" or name=="校园导视":
            links.new(colour,shader.inputs["Emission Color"])
            shader.inputs["Emission Strength"].default_value = .46 if name=="南昌大学" else .14
    links.new(colour,shader.inputs["Base Color"])
    return mat


def _site_meshes(bpy, root, cache, group, items):
    for part in items:
        vertices, faces, tints, uv = _geometry(part)
        mesh = bpy.data.meshes.new("Site / "+part["name"])
        mesh.from_pydata(vertices,[],faces)
        attr = mesh.color_attributes.new(name=_TINT,type="FLOAT_COLOR",domain="POINT")
        attr.data.foreach_set("color",tints)
        mesh.color_attributes.active_color = attr
        if uv:
            layer = mesh.uv_layers.new(name="UVMap",do_init=False)
            layer.uv.foreach_set("vector",uv)
        mesh.materials.append(_material(bpy,root,cache,part))
        if part["name"] in ("Feature","cylinder:"):
            mesh.polygons.foreach_set("use_smooth",[True]*len(faces))
        mesh.update()
        obj = bpy.data.objects.new(mesh.name,mesh)
        obj["instances"] = len(part["instances"])
        group.objects.link(obj)


def _prototype(bpy, cache, name):
    """Import one decoded glTF into a non-displayed, instanced collection."""
    file = cache/"trees"/(name+"-lod2.glb")
    previous = {obj.as_pointer() for obj in bpy.data.objects}
    result = bpy.ops.import_scene.gltf(filepath=str(file))
    if "FINISHED" not in result:
        raise RuntimeError("Tree import failed for "+file.name)
    bpy.context.view_layer.update()
    added = [obj for obj in bpy.data.objects if obj.as_pointer() not in previous]
    keep = [obj for obj in added if obj.type=="MESH"
            and "autumn" not in obj.name.lower() and "tree_grate" not in obj.name.lower()]
    if len(keep)!=3:
        raise ValueError("Expected trunk, branches and green foliage for "+name)
    # Detach imported scene parents while preserving glTF node transforms.
    transforms = [(obj,obj.matrix_world.copy()) for obj in keep]
    group = bpy.data.collections.new("Tree source / "+name)
    extents = []
    for obj,world in transforms:
        row = world[2]
        extents.extend(row[0]*x+row[1]*y+row[2]*z+row[3] for x,y,z in obj.bound_box)
        obj.parent = None
        obj.matrix_world = world
        for source in list(obj.users_collection):
            source.objects.unlink(obj)
        group.objects.link(obj)
    for obj in added:
        if obj not in keep:
            bpy.data.objects.remove(obj,do_unlink=True)
    return group, min(extents), max(extents)-min(extents)


def _plantings(site):
    for row in site["trees"]:
        x,z,h,angle = row[:4]
        yield x,z,h,angle,(row[4] if len(row)>4 else 0),False

    # The exchange script omits crossed billboard crowns. Restore solid foliage
    # at the recorded distant trunk transforms, retaining all site geometry.
    rng = Random(3550)
    pads = [s for s in site["solids"] if s.get("id")]
    def clear(x,z):
        if -164 < x < -51 and -207 < z < -54:
            return False
        if -264 < x < -54 and -29 < z < 161:
            return False
        return all(abs(x-s["x"]) > .5*s["w"]+4 or abs(z-s["z"]) > .5*s["d"]+4 for s in pads)
    for item in site["meshes"]:
        if item["name"]!="cylinder:":
            continue
        for transform,tint in item["instances"]:
            x,z = transform[12],transform[14]
            if (x*x+z*z<200**2 or abs(transform[0]*.32-transform[5]*.041)>.001
                    or tint[0]<=tint[1] or not clear(x,z)):
                continue
            yield x,z,transform[5]/.32,rng.random()*tau,rng.choice((0,0,2)),True

    # Broken, staggered bands soften the far shore without hiding the main axis.
    for radius,count in ((221,198),(251,226),(285,247),(336,282),(398,341)):
        for i in range(count):
            theta = tau*(i+rng.random())/count
            r = radius+rng.uniform(-19,19)
            x,z = r*cos(theta),r*sin(theta)
            if (z>152 and abs(x)<36) or not clear(x,z):
                continue
            yield x,z,rng.uniform(13.,28.),rng.random()*tau,rng.choice((0,0,2,2)),True


def _trees(bpy, cache, site, close, distant):
    layer = bpy.context.view_layer
    active = layer.objects.active
    selection = list(bpy.context.selected_objects)
    try:
        sources = [_prototype(bpy,cache,name) for name in _TREE_FILES]
    finally:
        for obj in list(bpy.context.selected_objects):
            obj.select_set(False)
        for obj in selection:
            obj.select_set(True)
        layer.objects.active = active

    for i,(x,z,h,angle,species,far) in enumerate(_plantings(site),1):
        prototype,lo,height = sources[species]
        scale = h/height
        obj = bpy.data.objects.new(f"{_TREE_FILES[species]} {i:04}",None)
        obj.instance_type = "COLLECTION"
        obj.instance_collection = prototype
        obj.empty_display_size = .16
        obj.location = (x,-z,-.10-lo*scale)
        obj.rotation_euler[2] = angle
        obj.scale = (scale,scale,scale)
        (distant if far else close).objects.link(obj)


def build():
    """Keep the render-only landscape separate from the exported structural GLB."""
    import bpy

    root = Path(__file__).resolve().parents[2]
    cache = root/".dashboard-workflow"/"blender"
    site = json.loads((cache/"site.json").read_text(encoding="utf-8"))
    landscape = bpy.data.collections.new("Landscape | 校园场地")
    bpy.context.scene.collection.children.link(landscape)
    ground = bpy.data.collections.new("Site | 路网、场地和标牌")
    close = bpy.data.collections.new("Planting | 校内乔木")
    distant = bpy.data.collections.new("Woodland | 远景林带")
    for group in (ground,close,distant):
        landscape.children.link(group)
    _site_meshes(bpy,root,cache,ground,site["meshes"])
    _trees(bpy,cache,site,close,distant)
    bpy.context.view_layer.update()
    print("Site meshes:",len(ground.objects),"Campus trees:",len(close.objects),
          "Distant trees:",len(distant.objects))
    return landscape

