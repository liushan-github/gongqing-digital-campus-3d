"""Static campus street details, in metres. No changes to cameras or lighting."""


def build():
    import json
    import math
    from random import Random
    import bpy

    with open('.dashboard-workflow/blender/site.json', encoding='utf-8') as file:
        site = json.load(file)
    rng = Random(8842)
    cos, sin, tau = math.cos, math.sin, math.tau
    # sRGB, roughness, metalness. Warm diffuser is the only luminous surface.
    palette = {
        'Granite': ('b8b6aa', .84, 0), 'Weathered': ('a5a398', .87, 0),
        'Channel': ('747873', .79, 0), 'Iron': ('343937', .64, .41),
        'Shadow': ('1c211e', .96, 0), 'Pole': ('324954', .36, .58),
        'Brass': ('ba9257', .42, .57), 'Diffuser': ('ffe9bd', .31, 0),
        'Mulch': ('534537', .98, 0), 'Sedge': ('466638', .91, 0),
        'Tip': ('7d9149', .89, 0), 'Leaf': ('b48a4c', .95, 0),
    }
    batches = {key: ([], [], []) for key in palette}

    def part(key, points, faces, smooth=False):
        vertices, polygons, shading = batches[key]
        base = len(vertices)
        # Local drafting coordinates are (x, z, elevation).
        vertices.extend((x, -z, y) for x, z, y in points)
        for face in faces:
            polygons.append(tuple(base+i for i in face))
            shading.append(smooth)

    def sweep(key, rings, caps=False, smooth=False):
        n = len(rings[0])
        rows = [point for ring in rings for point in ring]
        faces = []
        for offset in range(0, len(rows)-n, n):
            for i in range(n):
                a, b = offset+i, offset+(i+1) % n
                faces.append((a, b, b+n, a+n))
        part(key, rows, faces, smooth)
        if caps:
            part(key, rings[0], [tuple(reversed(range(n)))])
            part(key, rings[-1], [tuple(range(n))])

    def block(key, x, z, height, width, depth, thickness):
        sweep(key, [[(x+sx*width/2, end, height+sy*thickness/2)
                     for sx, sy in ((-1,-1),(1,-1),(1,1),(-1,1))]
                    for end in (z-depth/2, z+depth/2)], True)

    def lathe(key, x, z, profile, n=12, caps=False, smooth=True):
        ring = [(cos(tau*i/n), -sin(tau*i/n)) for i in range(n)]
        sweep(key, [[(x+dx*radius, z+dz*radius, y) for dx, dz in ring]
                    for y, radius in profile], caps, smooth)

    # Each row of the site plan gives the exact light centre, including garden
    # bollards and the taller basketball court lighting. Keep all poles in place.
    for x, z, h in site['lamps']:
        k = min(1.13, .62 + .07*h)
        lathe('Pole', x, z, [(-.115,.151),(.079,.151),(.105,.135),(.134,.113),
                              (.642,.092),(.694,.083),(.742,.067),(h-.36,.048),
                              (h-.295,.082),(h-.25,.084)], 10)
        lathe('Brass', x, z, [(.625,.093),(.63,.103),(.66,.103),(.666,.093)], 10)
        lathe('Pole', x, z, [(h-.29,.063),(h-.23*k,.122*k),
                              (h-.186*k,.217*k),(h-.161*k,.218*k)], 12, True)
        lathe('Diffuser', x, z, [(h-.17*k,.174*k),(h-.094*k,.216*k),
                                  (h+.141*k,.261*k),(h+.172*k,.254*k)], 12)
        lathe('Brass', x, z, [(h+.14*k,.26*k),(h+.155*k,.291*k),
                               (h+.178*k,.294*k)], 12)
        lathe('Pole', x, z, [(h+.156*k,.308*k),(h+.182*k,.364*k),
                              (h+.21*k,.361*k),(h+.30*k,.143*k),
                              (h+.32*k,.049*k),(h+.359*k,.032*k)], 12, True)
        for j in range(4):
            # Vertical cage members sit directly against the frosted glass.
            a = j*tau/4
            sweep('Pole', [[(x+k*dx, z-k*dz, h+k*elevation)
                            for dx, dz in ((r*cos(a)-.012,r*sin(a)-.012),
                                           (r*cos(a)+.012,r*sin(a)-.012),
                                           (r*cos(a)+.012,r*sin(a)+.012),
                                           (r*cos(a)-.012,r*sin(a)+.012))]
                           for r, elevation in ((.218,-.169),(.271,.168))])

    def inlet(side, z):
        # A recessed tray sits above the continuous asphalt at 0.047 m.
        x = side*7.828
        block('Shadow', x,z,.052,.273,.71,.007)
        for sign in (-1,1):
            block('Iron', x+.127*sign,z,.063,.021,.718,.022)
            block('Iron', x,z+.346*sign,.063,.238,.025,.022)
        for j in range(-6,7):
            block('Iron', x,z+j*.051,.063,.24,.019,.022)
        block('Iron', x,z,.061,.012,.664,.012)

    def curb(side, start, end):
        count = round((end-start)/1.075)
        unit = (end-start)/count
        for i in range(count):
            a, b = start+i*unit+.003, start+(i+1)*unit-.003
            key = 'Granite' if rng.random()>.27 else 'Weathered'
            # Hand-set stone joints, eased arrises, and irregular worn corners.
            wear = rng.uniform(.002,.008)
            sections = []
            for z, bevel in ((a,.009),(a+.038,0),(b-.038,0),(b,.009)):
                ramp = min(1., (z-start)/1.45, (end-z)/1.45)
                y = .078 + .068*ramp - bevel - wear*rng.random()
                chip = rng.uniform(.014,.027)
                profile = [(7.958,.019),(8.143,.019),(8.143-bevel,y-.014),
                           (8.127-bevel,y),(7.965+chip+bevel,y),
                           (7.958+bevel,y-chip)]
                ring = [(side*x,z,e) for x,e in profile]
                sections.append(ring if side>0 else ring[::-1])
            sweep(key, sections, True)
            # Crossfall and a mortar edge down to the planted verge.
            if i%11 == 4:
                inlet(side,(a+b)*.5)
                spans = ((a,(a+b)/2-.36),((a+b)/2+.36,b))
            else:
                spans = ((a,b),)
            for left,right in spans:
                profile = [(7.687,.042),(7.957,.042),(7.957,.065),
                           (7.858,.054),(7.687,.057)]
                sweep('Channel', [[(side*x,z,y) for x,y in profile[::side]]
                                  for z in (left,right)], True)
            block(key,side*9.681,(a+b)/2,-.035,.074,b-a,.14)
            if i%2 == 1:
                block('Channel',side*8.90,a,.029,1.48,.008,.003)

    def blade(key, x, z, y, angle, length, width, rise):
        # Folded leaf with a light-catching ridge and pointed tip.
        dx, dz = length*cos(angle), length*sin(angle)
        px, pz = width*sin(angle), -width*cos(angle)
        part(key, [(x,z,y),
                   (x+.48*dx+px,z+.48*dz+pz,y+rise*.72),
                   (x+.51*dx,z+.51*dz,y+rise*.83+width*.30),
                   (x+.48*dx-px,z+.48*dz-pz,y+rise*.72),
                   (x+dx,z+dz,y+rise)],
             [(0,1,2),(0,2,3),(2,1,4),(2,4,3)])

    def tuft(x,z,y,size):
        for j in range(8):
            angle = j*tau/8 + rng.random()*.6
            blade('Sedge' if j%3 else 'Tip', x,z,y,angle,
                  size*rng.uniform(.32,.81),size*rng.uniform(.042,.108),
                  size*rng.uniform(.37,1.16))

    # Crosswalks at 45 and 174 m stay level. Leave the east branch road,
    # garden walks, seating bays, wayfinders and pole footings clear.
    for side in (-1,1):
        for a,b in ([(47.2,106.1),(115.9,171.8)] if side>0 else [(47.2,171.8)]):
            curb(side,a,b)
        gaps = ([61,70.4,93,109,117,125,157] if side>0 else [61,77,109,141,157,173])
        for i in range(252):
            z = 47.8+i*.49+rng.uniform(-.1,.1)
            if side>0 and 105.9<z<116.1:
                continue
            if min(abs(z-u) for u in gaps)<1.68:
                continue
            if i%3 != 0:
                size = .24+.095*sin(z*.83)+rng.uniform(.02,.16)
                tuft(side*rng.uniform(10.07,10.28),z,-.104,size)
                if i%4 == 1:
                    tuft(side*10.63,z+.11,-.1,size*.86)
            if rng.random()<.44:
                x = side*rng.uniform(8.87,9.49)
                blade('Leaf', x,z,.031,rng.random()*tau,rng.uniform(.062,.13),.023,.009)

    # Porous steel rings and soil beds follow actual avenue trees. Keep
    # a broad opening in the centre so mature trunks are not constricted.
    for x,z,*_ in site['trees']:
        if abs(abs(x)-10.8)>.01 or not 47.8<z<172 or (x>0 and 106<z<116):
            continue
        lathe('Mulch',x,z,[(-.108,.756),(-.056,.744)],16,True,False)
        lathe('Iron',x,z,[(-.108,.795),(-.014,.795),(.008,.767),
                          (.008,.691),(-.007,.682),(-.067,.682)],20,False,False)
        for j in range(12):
            a = j*tau/12
            dx, dz = cos(a), sin(a)
            block('Weathered',x+.73*dx,z+.73*dz,.012,.029,.029,.012)
            if j%2 == 1:
                tuft(x+.54*dx,z+.54*dz,-.06,rng.uniform(.11,.22))
            a += rng.uniform(-.06,.08)
            blade('Leaf', x+.31*cos(a),z+.31*sin(a),-.054,a+.7,.125,.026,.015)

    total = sum(len(face)-2 for _,faces,_ in batches.values() for face in faces)
    if total > 100000:
        raise ValueError(f'Avenue triangle budget exceeded: {total}')
    collection = bpy.data.collections.new('GQ / Avenue')
    bpy.context.scene.collection.children.link(collection)
    for key,(vertices,faces,smooth) in batches.items():
        if not faces:
            continue
        name = 'Avenue / '+key
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(vertices,[],faces)
        mesh.polygons.foreach_set('use_smooth',smooth)
        mesh.update()
        tone,rough,metal = palette[key]
        rgb = (b/255 for b in bytes.fromhex(tone))
        rgba = tuple(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in rgb)+(1.,)
        mat = bpy.data.materials.new(name)
        mat.use_nodes = True
        mat.diffuse_color = rgba
        mat.use_backface_culling = key not in ('Sedge','Tip','Leaf')
        surface = mat.node_tree.nodes.get('Principled BSDF').inputs
        surface['Base Color'].default_value = rgba
        surface['Roughness'].default_value = rough
        surface['Metallic'].default_value = metal
        if key=='Diffuser':
            surface['Emission Color'].default_value = rgba
            surface['Emission Strength'].default_value = 3.0
        mesh.materials.append(mat)
        collection.objects.link(bpy.data.objects.new(name,mesh))
    collection['triangles'] = total
    collection['lamps'] = len(site['lamps'])
    return collection
