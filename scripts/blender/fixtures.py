"""Campus fixtures in metres. Input points use the campus (X, height, Z) frame."""
import math
from random import Random

import bpy


# sRGB, roughness, metallic, optional emission strength.
FINISHES = {
    'Ashlar': ('c5b9a6', .73, 0), 'Coping': ('e8e3d8', .66, 0),
    'Granite': ('726f69', .64, 0), 'Basalt': ('444c4d', .74, 0),
    'Sandstone': ('ac9b83', .81, 0), 'Bronze': ('ac7540', .36, .52),
    'Steel': ('35505b', .39, .51), 'Aluminium': ('bdcbd1', .38, .38),
    'Window': ('315361', .19, .36), 'Reflection': ('57808b', .23, .28),
    'Lantern': ('ffe5ab', .36, 0, 1.65), 'LED': ('fff9eb', .27, 0, 2.5),
    'Timber': ('774128', .69, 0), 'Teak': ('b17b4e', .70, 0),
    'Cedar': ('995d37', .68, 0), 'Tile': ('344654', .60, .06),
    'Ridge': ('5a7280', .53, .12), 'Leaf': ('59723a', .88, 0),
    'Reed': ('96a24e', .86, 0), 'Bloom': ('d45240', .66, 0),
    'Floret': ('ffb04c', .63, 0), 'Seat': ('236598', .48, 0),
    'Sky': ('519bb8', .49, 0), 'Ivory': ('e6e3d3', .55, 0),
    'Membrane': ('e4eaeb', .52, .08),
}


def _material(key):
    colour, roughness, metallic, *glow = FINISHES[key]
    mat = bpy.data.materials.new('FX / ' + key)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get('Principled BSDF')
    rgb = [n / 255 for n in bytes.fromhex(colour)]
    linear = tuple(v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in rgb) + (1.,)
    mat.diffuse_color = linear
    bsdf.inputs['Base Color'].default_value = linear
    bsdf.inputs['Roughness'].default_value = roughness
    bsdf.inputs['Metallic'].default_value = metallic
    if glow:
        bsdf.inputs['Emission Color'].default_value = linear
        bsdf.inputs['Emission Strength'].default_value = glow[0]
    mat.use_backface_culling = key not in ('Leaf', 'Reed', 'Bloom', 'Floret', 'Tile', 'Membrane')
    return mat


def _unit(v):
    length = math.hypot(*v)
    return tuple(a / length for a in v)


def _cross(a, b):
    return (a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0])


class Batch:
    """One indexed mesh per subsystem. glTF splits these by material slot."""
    def __init__(self, name):
        self.name, self.vertices, self.faces, self.keys = name, [], [], []

    def part(self, key, points, faces):
        offset = len(self.vertices)
        self.vertices.extend((x, -z, y) for x, y, z in points)
        for face in faces:
            self.faces.append(tuple(i + offset for i in face))
            self.keys.append(key)

    def prism(self, key, low, high, caps=True):
        # Rings wind counterclockwise when viewed from the high end.
        n = len(low)
        sides = [(i, (i+1) % n, (i+1) % n+n, i+n) for i in range(n)]
        if caps:
            sides.extend((tuple(reversed(range(n))), tuple(range(n, n*2))))
        self.part(key, low + high, sides)

    def panel(self, key, xy, z, depth):
        self.prism(key, *[[(x, y, z + s*depth/2) for x, y in xy] for s in (-1, 1)])

    def box(self, key, x, y, z, w, h, d):
        self.panel(key, [(x+i*w/2, y+j*h/2) for i, j in
                         ((-1, -1), (1, -1), (1, 1), (-1, 1))], z, d)

    def rod(self, key, a, b, r, end=None, n=6, caps=True):
        v = _unit([j-i for i, j in zip(a, b)])
        u = _unit(_cross(v, (0, 0, 1) if abs(v[2]) < .9 else (1, 0, 0)))
        w = _cross(v, u)
        def ring(center, radius):
            points = []
            for i in range(n):
                angle = i * math.tau / n
                points.append(tuple(center[k] + radius*(u[k]*math.cos(angle)+w[k]*math.sin(angle))
                                    for k in range(3)))
            return points
        self.prism(key, ring(a, r), ring(b, r if end is None else end), caps)

    def export_mesh(self, collection, palette):
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.vertices, [], self.faces)
        slots = {}
        for key in dict.fromkeys(self.keys):
            slots[key] = len(slots)
            if key not in palette:
                palette[key] = _material(key)
            mesh.materials.append(palette[key])
        mesh.polygons.foreach_set('material_index', [slots[k] for k in self.keys])
        mesh.update()
        collection.objects.link(bpy.data.objects.new(self.name, mesh))


def _entrance(b):
    # Two side pavilions, each within the 12 × 3.5 m security-office footprint.
    for side in (-1, 1):
        x = side * 17
        for y, w, h, d, key in (
            (.215, 11.96, .29, 3.48, 'Granite'), (.425, 11.77, .13, 3.34, 'Coping'),
            (.75, 11.29, .525, 2.84, 'Ashlar'), (1.055, 11.41, .105, 2.98, 'Coping'),
            (2.09, 11.24, 1.965, 2.76, 'Window'), (3.145, 11.48, .15, 2.98, 'Bronze'),
            (3.34, 11.56, .245, 3.03, 'Ashlar'), (3.52, 11.94, .135, 3.47, 'Coping'),
            (3.70, 11.85, .235, 3.39, 'Steel'), (3.86, 11.98, .09, 3.5, 'Bronze')):
            b.box(key, x, y, 211, w, h, d)
        # Raised standing seams run over a shallow hip roof.
        b.prism('Tile', *[[(x+a*w,y,211+c*d) for a,c in ((-1,1),(1,1),(1,-1),(-1,-1))]
                          for w,d,y in ((5.88,1.63,3.9),(5.41,.072,4.223))])
        for s in (-1, 1):
            z = 211 + s*1.418
            for i in range(-4, 5):
                xx = x + i * 1.15
                b.box('Steel', xx, 2.10, z, .062, 2.04, .09)
                b.box('Reflection', xx+.575, 2.76, 211+s*1.386, 1.10, .46, .014)
            b.box('Steel', x, 2.495, z, 10.72, .065, .094)
            door = x - side*3.45
            b.box('Steel', door, 1.51, 211+s*1.508, 1.22, 2.32, .047)
            b.box('Reflection', door, 1.58, 211+s*1.536, 1.065, 1.98, .021)
            b.box('Bronze', door+.39, 1.44, 211+s*1.595, .035, .67, .078)
            for j in (-1, 1):
                xx = x+j*5.39
                b.box('Ashlar', xx, 1.956, 211+s*1.42, .522, 3.08, .38)
                b.box('Granite', xx, .73, 211+s*1.45, .586, .57, .39)
                b.box('Bronze', xx, 2.31, 211+s*1.623, .236, .96, .068)
                b.box('Lantern', xx, 2.31, 211+s*1.664, .154, .82, .05)
                b.box('Lantern', x+j*1.58, 3.451, 211+s*1.597, 2.58, .035, .091)
            for j in (-1, 0, 1):
                b.box('Steel', x+s*5.638, 2.092, 211+j*.86, .06, 1.975, .074)
            for j in range(-9, 10):
                b.rod('Ridge', (x+j*.575,3.91,211+s*1.63),
                      (x+j*.575,4.22,211+s*.071),.024,n=4,caps=False)
        b.box('Ridge', x, 4.285, 211, 11.16, .16, .18)
    # Ground plinth and split-faced granite with a single flat, polished face.
    for y, w, h, d, key in ((.19, 11.98, .20, 3.96, 'Basalt'), (.34, 11.81, .10, 3.75, 'Coping'),
                            (.51, 11.49, .25, 3.39, 'Granite')):
        b.box(key, 0, y, 207, w, h, d)
    outline = [(-5.68,.69), (-3.33,.53), (2.12,.55), (5.25,.64), (5.63,1.16),
               (5.41,2.08), (4.56,2.78), (2.72,3.23), (1.02,3.76), (-.31,3.71),
               (-1.16,3.48), (-3.97,3.18), (-5.16,2.58), (-5.83,1.43)]
    front = [(x*.91, 1.82+(y-1.82)*.88, 208.813) for x,y in outline]
    mid = [(x, y, 207.99 + .21*math.sin(1.71*i)) for i,(x,y) in enumerate(outline)]
    back = [(x*.87, 1.82+(y-1.82)*.82, 205.37) for x,y in outline]
    b.prism('Sandstone', back, mid, False)
    b.prism('Ashlar', mid, front, False)
    b.part('Ashlar', front, [tuple(range(len(front)))])
    b.part('Sandstone', back, [tuple(reversed(range(len(back))))])
    # Runtime lettering sits on z=208.87, clear of this sign face.
    for s in (-1, 1):
        b.box('Bronze', 0, 1.82+s*.676, 208.826, 7.93, .019, .021)
        b.box('Basalt', s*3.7, .42, 208.84, .87, .21, .224)
        b.box('Lantern', s*3.7, .534, 208.84, .77, .03, .149)


def _planters(b, rng):
    for sign in (-1, 1):
        x, z = sign*10.15, 22.1
        for y,w,h,d,key in ((.151,1.403,.173,4.52,'Granite'), (.392,1.36,.332,4.45,'Ashlar'),
                             (.61,1.48,.114,4.60,'Coping'), (.677,1.201,.036,4.32,'Leaf')):
            b.box(key, x, y, z, w, h, d)
        for s in (-1,1):
            for j in range(-2,3):
                b.box('Granite', x+s*.683, .393, z+j*.78, .009, .315, .013)
            b.box('Bronze', x, .374, z+s*2.227, .671, .135, .023)
            b.box('Lantern', x, .374, z+s*2.245, .627, .064, .018)
        for j in range(13):
            for i in range(-1, 2):
                cx, cz = x+i*.37+rng.uniform(-.08,.08), z+(j-6)*.32+rng.uniform(-.07,.07)
                y = rng.uniform(.86,.98) + (.10 if i == 0 else 0)
                b.rod('Leaf', (cx,.66,cz), (cx,y,cz), .268, .147, 6)
                for k in range(6):
                    a = k*math.pi/3 + .4*rng.random()
                    dx,dz = .22*math.sin(a), .22*math.cos(a)
                    b.part('Reed' if rng.random() < .33 else 'Leaf', [
                        (cx,y-.13,cz), (cx+dx*.6+dz*.45,y-.02,cz+dz*.6-dx*.45),
                        (cx+dx,y+.07,cz+dz), (cx+dx*.6-dz*.45,y-.06,cz+dz*.6+dx*.45)],
                        [(0,1,2),(0,2,3)])
                for k in range(2):
                    xx, zz = cx+rng.uniform(-.11,.11), cz+rng.uniform(-.11,.11)
                    b.rod('Bloom' if i else 'Floret', (xx,y-.02,zz), (xx,y+.08,zz), .025, .083, 5)
                    b.rod('Floret', (xx,y+.078,zz), (xx,y+.105,zz), .036, .013, 4)


def _lake(b, rng):
    # Granite riprap follows all four edges, inside the existing shoreline railing.
    for x0,z0,dx,dz,length in ((-61.6,-20,0,1,172), (-254.7,152,0,-1,172),
                                (-254.7,-20.23,1,0,193), (-61.6,152.17,-1,0,193)):
        t = 0
        while t < length:
            s = rng.uniform(.64,1.27)
            t += s*1.58
            x, z = x0+t*dx, z0+t*dz
            if (z < -19 and abs(x+93)<2.7) or t >= length:
                continue
            x += rng.uniform(-.18,.13)
            z += rng.uniform(-.2,.2)
            angle = rng.random()*math.tau
            h = rng.uniform(.18,.62)
            base, crown = [], []
            for j in range(5):
                a = angle+j*math.tau/5
                radius = s*rng.uniform(.91,1.21)
                u,v = radius*math.cos(a)*(1 if dx else .57), radius*math.sin(a)*(1 if dz else .57)
                if x > -63:
                    u *= .59
                base.append((x+u,-.11,z+v))
                crown.append((x+u*.69,h*rng.uniform(.50,1.23),z+v*.73))
            b.prism(rng.choice(('Basalt','Granite','Granite','Sandstone')), base[::-1], crown[::-1])
            if rng.random() > .234:
                continue
            # Reed clumps have bent, tapering blades and occasional seed heads.
            for j in range(9):
                xx,zz = x-dz*.64+rng.uniform(-.3,.3), z+dx*.64+rng.uniform(-.27,.27)
                a = rng.random()*math.tau
                u,v = math.cos(a),math.sin(a)
                top = rng.uniform(.48,1.34)
                b.part('Reed' if j%3 else 'Leaf', [
                    (xx-v*.033,0,zz+u*.033),(xx+v*.033,0,zz-u*.033),
                    (xx+u*.11+v*.042,top*.62,zz+v*.11-u*.042),
                    (xx+u*.11-v*.042,top*.62,zz+v*.11+u*.042),
                    (xx+u*.34,top,zz+v*.34)], [(0,1,2,3),(3,2,4)])
                if j == 0:
                    b.rod('Timber', (xx,0,zz),(xx,top+.12,zz), .015,.012,4,False)
                    b.rod('Cedar', (xx,top+.12,zz),(xx,top+.31,zz), .04,.025,4)


def _pier(b):
    x = -93
    # Piled walkway and timber apron. Leave a three-metre entry into the pavilion.
    for i in range(124):
        b.box(('Teak','Cedar','Teak')[i%3], x,.568,-21.7+i*.2,3.10,.105,.193)
    for i in range(40):
        b.box('Teak' if i%4 else 'Cedar', x,.568,3.1+i*.2,8,.105,.193)
    for i in range(4):
        b.box('Granite', x, .029+i*.156, -22.945+i*.334,3.10,.265+i*.001,.345)
    for s in (-1,1):
        xx = x+s*1.422
        b.box('Timber', xx,.407,-9.4,.18,.238,24.8)
        for j in range(12):
            zz = -21.61+j*2.23
            b.box('Timber', xx,.732,zz,.165,1.943,.165)
            b.box('Bronze', xx,1.69,zz,.201,.073,.201)
            if j%3 == 0:
                b.box('Lantern', xx,1.788,zz,.144,.143,.144)
                b.box('Timber', xx,1.88,zz,.195,.045,.195)
        for y,w in ((.86,.048),(1.27,.048),(1.59,.11)):
            b.box('Cedar', xx,y,-9.35,w,w,24.65)
        for j in range(3):
            b.box('Timber',x+s*3.82,.152,3.25+j*3.75,.247,.806,.247)
        for y in (.42,.91,1.52):
            b.box('Timber',x+s*3.91,y,7,.14,.134,7.96)
            if s>0:
                b.box('Timber',x,y,10.91,7.96,.132,.142)
            b.box('Timber',x+s*2.74,y,3.09,2.39,.133,.14)
        for j in range(5):
            b.box('Cedar',x+s*3.91,1.07,3.09+j*1.955,.16,1.088,.16)
            if j < 2:
                b.box('Cedar',x+s*(1.55+j*1.2),1.07,3.09,.16,1.088,.16)
                b.box('Cedar',x+s*(1.28+j*1.31),1.07,10.91,.16,1.088,.16)
    b.box('Cedar',x,1.07,10.91,.16,1.088,.16)
    for j in range(5):
        b.box('Timber',x-3.7+j*1.85,.392,7,.21,.244,7.94)
    # Octagonal timber frame with raised hip corners, curved eaves and ridge crest.
    def polar(i, radius, y):
        angle = (i+.5)*math.pi/4
        return (x+radius*math.sin(angle), y, 7+radius*math.cos(angle))
    for i in range(8):
        for y0,y1,r0,r1,key in ((.617,.81,.237,.209,'Granite'),(.81,3.61,.157,.135,'Timber'),
                                (3.32,3.48,.202,.209,'Bronze'),(3.48,3.68,.234,.27,'Cedar')):
            b.rod(key, polar(i,3.19,y0),polar(i,3.19,y1),r0,r1,8)
        b.rod('Timber',polar(i,3.19,3.716),polar(i+1,3.19,3.716),.172,n=4)
        for side in (-1,1):
            b.rod('Cedar',polar(i,3.19,2.969),polar(i+side*.34,2.99,3.69),.087,n=4)
        if i != 3:
            b.rod('Cedar',polar(i,3.19,1.066),polar(i+1,3.19,1.066),.196,n=4)
            b.rod('Timber',polar(i,3.285,1.46),polar(i+1,3.285,1.46),.081,n=4)
        rings = ((4.72,3.90,.39),(3.84,3.98,.20),(2.62,4.37,.09),(1.41,5.05,.025),(.186,6.061,0))
        def roof(t, level):
            radius,y,lift = rings[level]
            a,c = polar(i,radius,y),polar(i+1,radius,y)
            return (a[0]*(1-t)+c[0]*t,y+lift*(2*t-1)**2,a[2]*(1-t)+c[2]*t)
        for level in range(4):
            b.rod('Ridge', roof(0,level),roof(0,level+1),.096,.081,6,False)
            for k in range(6):
                a,c = k/6,(k+1)/6
                p,q,r,s = roof(a,level),roof(c,level),roof(c,level+1),roof(a,level+1)
                b.part('Tile', [p,q,r,s], [(0,1,2),(0,2,3)])
                if level==0:
                    b.rod('Timber',p,q,.113,n=6,caps=False)
                if k and level<3:
                    b.rod('Ridge',p,s,.025,n=4,caps=False)
        b.rod('Bronze',roof(0,0),polar(i,4.91,4.52),.085,.015,7)
    for r,d,y,h,key in ((.24,.27,5.99,.15,'Tile'),(.31,.082,6.14,.18,'Bronze'),(.092,.019,6.32,.43,'Bronze')):
        b.rod(key,(x,y,7),(x,y+h,7),r,d,12)
    b.rod('Timber',(x,4.38,7),(x,6.06,7),.034)
    b.rod('Lantern',(x,3.86,7),(x,4.38,7),.227,.266,8)


def _grandstand(b):
    # Seat backs lean away from the pitch. The contoured cross section is one
    # closed extrusion, mounted on a continuous steel beam for each seating bank.
    profile = [(.242,.25),(.249,.319),(-.125,.352),(-.221,.794),
               (-.274,.794),(-.193,.238)]
    for row in range(9):
        x = -151.68-row*.81
        y = .493+row*.46
        b.box('Ashlar', x, (y-.13)/2, -130, .81, y+.13, 87)
        b.box('Coping', x+.334, y-.003, -130, .124, .044, 86.98)
        for block in range(8):
            z = -130+(block-3.5)*10.7
            b.box('Steel', x, y+.21, z, .14, .09, 9.26)
            for side in (-1,1):
                b.box('Steel', x, y+.09, z+side*3.68, .126,.181,.142)
            for k in range(16):
                finish = ('Seat','Sky','Ivory','Sky','Seat')[(row + (block%2)*2) % 5]
                b.panel(finish, [(x+u,y+v) for u,v in profile], z+(k-7.5)*.58, .529)
        for aisle in range(9):
            z = -130+(aisle-4)*10.7
            b.box('Granite', x+.605, y-.345, z, .4,.23,1.15)
    # Pitched front lip and gutters along the upper concourse.
    def roof_y(x):
        return 9.46 + (x+159.3)*.062
    for z in [-172.8+i*10.7 for i in range(9)]:
        b.rod('Steel', (-158.71,-.15,z),(-158.71,9.45,z),.185,.145,10)
        b.rod('Steel', (-158.71,6.4,z),(-154.1,8.75,z),.108,.084)
        b.rod('Steel', (-159.5,8.44,z),(-147.21,9.81,z),.108,.067)
        b.rod('Aluminium', (-159.5,9.39,z),(-147.21,10.14,z),.114,.077)
        for i in range(12):
            x = -159.50+i*1.024
            a,c = (x,x+1.024) if i%2 else (x+1.024,x)
            b.rod('Aluminium', (a,8.44+(a+159.5)*.1115,z), (c,roof_y(c)-.06,z), .056,n=5,caps=False)
    for x in (-159.51,-157,-154.51,-152,-149.51,-147.19):
        b.box('Aluminium', x,roof_y(x)+.045,-130,.154,.151,87.31)
    # Eight shallow fabric arches spring from the trusses.
    for block in range(8):
        z = -172.8 + block*10.7
        for j in range(8):
            def end(step):
                zz = z+step*10.7/8
                bulge = .13+.826*math.sin(math.pi*step/8)
                return [(-159.6,roof_y(-159.6)+bulge,zz),(-147.05,roof_y(-147.05)+bulge,zz)]
            a,c = end(j)
            d,e = end(j+1)
            b.part('Membrane',[a,c,e,d],[(0,3,2,1)])
            b.rod('Aluminium', c,e,.088,n=5,caps=False)
            b.rod('Steel', a,d,.079,n=5,caps=False)
        b.box('LED', -148.21,9.695,z+5.35,.19,.094,4.5)
    for x,y in ((-151.223,.51),(-158.91,4.36)):
        for level in (.49,1.04):
            b.box('Steel',x,y+level,-130,.058,.06,86.90)
        for j in range(33):
            b.box('Steel',x,y+.49,-173.41+j*2.715,.06,1.127,.06)


def _lights(b):
    for x,z in ((-152,-181),(-152,-79),(-51,-171),(-51,-89)):
        # Aim each floodlight bank toward midfield, with a downward rake.
        u,_,v = _unit((-101-x,0,-130-z))
        def at(offset,y,depth):
            return (x+offset*v+depth*u, y, z-offset*u+depth*v)
        for low,hi,r,s,finish in ((-.17,.33,.619,.578,'Granite'),(.33,.44,.493,.493,'Steel'),
                                  (.44,10,.303,.222,'Aluminium'),(10,20.27,.222,.151,'Aluminium')):
            b.rod(finish,(x,low,z),(x,hi,z),r,s,12)
        for y in (.56,9.89,10.09,18.95):
            b.rod('Steel',(x,y,z),(x,y+.075,z),.35 if y<1 else .248,n=10)
        for sign in (-1,1):
            b.rod('Steel',at(0,17.88,0),at(sign*1.67,19.81,0),.076)
            b.rod('Steel',at(sign*1.67,19.81,0),at(sign*1.67,21.86,0),.054)
        for row in range(3):
            y = 20.06 + row*.805
            b.rod('Steel',at(-2.14,y,0),at(2.14,y,0),.113,n=6)
            for k in range(-2,3):
                offset = k*.828
                for material,r1,r2,a,c in (('Steel',.201,.356,.04,.369),
                                           ('Aluminium',.371,.369,.365,.432),
                                           ('LED',.322,.322,.426,.462)):
                    start = at(offset,y-a*.475,a)
                    end = at(offset,y-c*.475,c)
                    b.rod(material,start,end,r1,r2,8,material!='Aluminium')


def _goals(b):
    # Goal frames, tension cords and woven nets. Coordinates match the pitch markings.
    for side in (-1, 1):
        z = -130 + side*46
        for dx in (-3.5, 3.5):
            x = -101+dx
            b.rod('Ivory', (x,.10,z), (x,.10,z+side*1.65),.037)
            b.rod('Ivory', (x,.10,z+side*1.65),(x,2.48,z),.036)
        for i in range(39):
            x=-104.5+7*i/38
            b.rod('Ivory',(x,2.47,z),(x,.12,z+side*1.65),.012,n=3,caps=False)
        for i in range(15):
            t=i/14
            p=(2.47-2.35*t,z+side*1.65*t)
            b.rod('Ivory',(-104.5,*p),(-97.5,*p),.012,n=3,caps=False)
    for j in range(5):
        z=60+j*24
        for s in (-1,1):
            x=-34+s*14.56
            b.rod('Steel',(x+s*.77,2.56,z),(x+s*.34,3.41,z),.056)
            b.rod('Steel',(x+s*.77,3.06,z),(x+s*.15,3.06,z),.034)
            def ring(i, drop=0):
                a=i*math.pi/8
                radius=.235-drop*.097
                return (x+radius*math.sin(a),3.05-drop*.42,z+radius*math.cos(a))
            for i in range(16):
                b.rod('Bloom',ring(i),ring(i+1),.021,n=6,caps=False)
                b.rod('Ivory',ring(i),ring(i+3,1),.006,n=3,caps=False)
                b.rod('Ivory',ring(i),ring(i-3,1),.006,n=3,caps=False)


def build():
    """Create only collections, materials and static mesh objects in the active scene."""
    collection = bpy.data.collections.new('GQ / Fixtures')
    bpy.context.scene.collection.children.link(collection)
    palette = {}
    total = 0
    for name, assemble in (
        ('North gate and inscription stone', _entrance),
        ('Administration planters', lambda b: _planters(b, Random(13))),
        ('Shoreline and reeds', lambda b: _lake(b, Random(51))),
        ('Timber pier and pavilion', _pier),
        ('Athletics grandstand', _grandstand),
        ('Courts and goal nets', _goals),
        ('Stadium floodlights', _lights),
    ):
        batch = Batch('FX / ' + name)
        assemble(batch)
        total += sum(len(face)-2 for face in batch.faces)
        batch.export_mesh(collection, palette)
    if total >= 80000:
        raise ValueError(f'Fixture triangle budget exceeded: {total}')
    return collection
