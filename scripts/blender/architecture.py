"""Gongqing campus architectural meshes. Coordinates in metres, Y up before export."""

from array import array
from math import cos, sin, pi
from random import Random

_STONE = "stone_e4e3dc"
_LIGHT = "stone_f0f0e9"
_TRIM = "stone_c0c4c3"
_GOLD = "stone_d2c2a6"
_BRICK = "stone_ad6951"
_METAL = "metal_8a979d"
_DARK = "metal_4c5a62"
_BRONZE = "metal_926f51"
_BLANK = "stone_343c44"
_SIDES = (-1, 1)
_QUAD_UV = (0, 0, 1, 0, 1, 1, 0, 1)
_BOX_FACES = ((0,1,2,3), (5,4,7,6), (4,0,3,7), (1,5,6,2), (3,2,6,7), (4,5,1,0))


class _Building:
    """One mesh per building. Shared edge vertices and per-loop UVs."""
    def __init__(self, name, seed):
        self.name = name
        self.rng = Random(seed)
        self.vertices = []
        self.faces = []
        self.slots = {}
        self.indices = array("i")
        self.uv = array("f")

    def pane(self, lit):
        return "glass" + str(self.rng.randrange(3) + (3 if lit else 0))

    def face(self, material, ids, uv=_QUAD_UV):
        self.faces.append(ids)
        self.indices.append(self.slots.setdefault(material, len(self.slots)))
        self.uv.extend(uv)

    def box(self, material, x, y, z, width, height, depth, angle=0, bevel=0):
        # Clockwise perimeter on the horizontal XZ plane has upward normal.
        a, b, d = width*.5, height*.5, depth*.5
        c, s = cos(angle), sin(angle)
        if bevel:
            k = min(bevel, .7*a, .7*d)
            plan = ((-a+k,d),(a-k,d),(a,d-k),(a,-d+k),
                    (a-k,-d),(-a+k,-d),(-a,-d+k),(-a,d-k))
            self.prism(material, [(x+u*c+v*s,z-u*s+v*c) for u,v in plan], y, height)
            return
        base = len(self.vertices)
        self.vertices.extend((x+u*c+v*s, -z+u*s-v*c, y+t)
            for v in (d,-d) for u,t in ((-a,-b),(a,-b),(a,b),(-a,b)))
        for face in _BOX_FACES:
            self.face(material, tuple(base+i for i in face))

    def panel(self, material, x, y, z, width, height, angle=0, tilt=0):
        # The outward side is +Z before yaw. Bottom edge tilts out on awning windows.
        c, s = cos(angle), sin(angle)
        base = len(self.vertices)
        for i,j in ((-1,-1),(1,-1),(1,1),(-1,1)):
            u, v = i*width*.5, (1-j)*tilt*.5
            self.vertices.append((x+u*c+v*s, -z+u*s-v*c, y+j*height*.5))
        self.face(material, (base,base+1,base+2,base+3))

    def prism(self, material, plan, y, height):
        n, base = len(plan), len(self.vertices)
        for level in (y-height*.5, y+height*.5):
            self.vertices.extend((x, -z, level) for x,z in plan)
        for i in range(n):
            a, b = base+i, base+(i+1)%n
            self.face(material, (a,b,b+n,a+n))
        xs, zs = zip(*plan)
        x0, x1, z0, z1 = min(xs), max(xs), min(zs), max(zs)
        cap = [((x-x0)/(x1-x0),(z1-z)/(z1-z0)) for x,z in plan]
        self.face(material,tuple(range(base+n,base+2*n)),[k for pair in cap for k in pair])
        self.face(material,tuple(reversed(range(base,base+n))),[k for pair in reversed(cap) for k in pair])

    def post(self, material, x, y, z, h, radius, n=12):
        self.prism(material, [(x+radius*sin(i*2*pi/n),z+radius*cos(i*2*pi/n))
                              for i in range(n)], y, h)

    def arch(self, material, x, y, z, radius, band, depth):
        # Four continuous strips form the head, intrados, extrados and back.
        start = len(self.vertices)
        for i in range(33):
            a = i*pi/32
            for r, front in ((radius,0),(radius+band,0),(radius+band,-depth),(radius,-depth)):
                self.vertices.append((x+r*cos(a), -z-front, y+r*sin(a)))
            if i:
                b = start+(i-1)*4
                for j in range(4):
                    p, q = b+j, b+(j+1)%4
                    self.face(material, (p,q,q+4,p+4))
        self.face(material, tuple(reversed(range(start,start+4))))
        self.face(material, tuple(range(start+128,start+132)))


def _entry(m, x, z, width, canopy):
    b = m.box
    b(_BLANK,x,1.84,z-.06,width,3.68,.25)
    b(_BRONZE,x,1.85,z+.16,.075,3.66,.08)
    for s in _SIDES:
        cx = x+s*width*.24
        m.panel("glassDoor",cx,1.81,z+.145,width*.476,3.37)
        for j in _SIDES:
            b(_BRONZE,cx+j*.14,1.38,z+.23,.038,.84,.052)
            for y in (1.05,1.71):
                b(_BRONZE,cx+j*.14,y,z+.19,.04,.05,.09)
        for u in (.25,.49):
            b(_BRONZE,x+s*width*u,1.85,z+.16,.075,3.66,.08)
        pier = x+s*(canopy*.5-.64)
        b(_METAL,pier,1.84,z+2.58,.38,3.68,.38,bevel=.035)
        b(_TRIM,pier,.31,z+2.58,.49,.62,.49,bevel=.04)
        for d in (.85,2.81):
            b("lampcore",x+s*width*.33,3.52,z+d,.69,.06,.19)
    b(_BRONZE,x,3.68,z+1.72,canopy,.26,3.98,bevel=.16)
    b(_STONE,x,3.94,z+1.69,canopy+.32,.26,4.17,bevel=.18)
    b(_TRIM,x,4.11,z+1.7,canopy+.43,.08,4.25,bevel=.20)
    for k in range(3):
        b(_TRIM,x,.06+k*.06,z+1,canopy-1-k*.35,.12,4-k*.7)


def _roof(m,x,z,w,d,h,dorm):
    b = m.box
    b("roofDeck",x,h+.031,z,w-.34,.084,d-.34)
    b(_METAL,x,h+.28,z-.71,w*.68,.32,.5)
    for s in _SIDES:
        cx = x+w*.34*s
        b(_TRIM,cx,h+1.2,z-1,4.8,2.4,4,bevel=.09)
        b(_DARK,cx,h+2.41,z-1,5.22,.21,4.38,bevel=.12)
        b(_STONE,cx,h+2.56,z-1,5.26,.12,4.42,bevel=.11)
        b("grille",cx-.79,h+1.08,z+1.04,1.11,2.09,.14)
        b("grille",cx+.82,h+1.64,z+1.07,1.37,.63,.19)
        for k in range(1,4):
            b(_DARK,x+w*.086*s*k,h+.29,z-.71,.08,.352,.53)
    units = 3 if dorm else 5
    for i in range(units):
        cx = x+(i-(units-1)*.5)*2.25
        b(_METAL,cx,h+.22,z-3,1.84,.33,1.75)
        b(_TRIM,cx,h+.86,z-3,1.74,1.04,1.61,bevel=.065)
        b("grille",cx,h+.86,z-2.173,1.47,.82,.06)
        b(_METAL,cx,h+.48,z-1.48,.32,.32,1.39)
        m.post(_DARK,cx,h+1.43,z-3,.11,.62)
        m.post(_TRIM,cx,h+1.5,z-3,.06,.145,8)
        if not dorm:
            for j in range(4):
                b(_METAL,cx,h+1.491,z-3,1.22,.027,.028,j*pi/4)


def _block(m,x,z,w,d,h,kind):
    dorm, admin, lib = kind=="dorm", kind=="admin", kind=="library"
    gold = lib or kind=="lab"
    tone = _BRICK if dorm else _GOLD if gold else _STONE
    trim = _GOLD if dorm else _LIGHT
    frame = _BRONZE if dorm else _TRIM
    wall = "masonryBrick_ad6951" if dorm else "masonry_d2c2a6" if gold else "masonry_e4e3dc"
    storey = h/5
    inset = 2.2 if lib else 0
    m.box(wall,x,h*.5,z-inset/2,w-.74,h,d-.74-inset)
    for face in range(4):
        end, front, angle = face%2==1, face==0, face*pi/2
        width, depth = (d,w) if end else (w,d)
        nx,nz = sin(angle),cos(angle)
        band = tone if end else wall.replace("_", "Band_")
        count = 3 if end else 7 if dorm else 21 if admin else 13 if lib else 15
        pitch = (width-(4.4 if dorm and not end else 1.6))/count

        def part(mat,u,y,out,span,rise,thickness,bevel=0):
            m.box(mat,x+u*nz+nx*(depth/2+out),y,z-u*nx+nz*(depth/2+out),
                  span,rise,thickness,angle,bevel)

        part(frame,0,h-.18,.03,width+.42,.38,.48)
        part(trim,0,h+.4,-.075,width,.84,.24)
        part(_TRIM,0,h+.86,-.074,width+.18,.094,.41)
        if lib and front:
            continue
        if end:
            for s in _SIDES:
                part(_TRIM,s*pitch*.34,h*.5,.04,pitch*.25,h,.54,.043)
        for col in range(count+1):
            u = (col-count*.5)*pitch
            corner = col in (0,count)
            heavy = corner or (not dorm and not end and col%4==0)
            size = (1.62 if dorm and not end else 1.30) if corner else .89 if heavy else .57
            part(trim if corner else tone,u,h/2,.032 if heavy else -.045,size,h,
                 .48 if heavy else .342,.055 if heavy else 0)
            if heavy:
                part(frame,u+size*.5-.09,h*.5,.285,.12,h,.095)
        for level in range(5):
            y = level*storey
            balcony = dorm and front and level>0
            sill, head = (.31 if balcony else 1), storey-.66
            part(band,0,y+storey-.335,-.054,width-.28,.67,.33)
            if level or not front:
                part(band,0,y+sill*.5,-.063,width-.25,sill,.31)
                part(trim,0,y+sill-.052,.077,width-.3,.11,.37)
            else:
                gap = 18 if admin else 6.8
                for s in _SIDES:
                    part(band,s*(width+gap)*.25,sill*.5,-.063,(width-gap)*.5,sill,.31)
            if level:
                part(frame,0,y-.068,.059,width+.16,.19,.27)
                part(trim,0,y+.062,.108,width+.19,.082,.32)
            for col in range(count):
                u = (col-(count-1)*.5)*pitch
                if front and ((admin and level<3 and abs(u)<9) or (not level and abs(u)<4)):
                    continue
                lit = m.rng.random() < (.39 if dorm else .42 if level==0 else .29)
                service = end and col==1
                m.panel("glass0" if service else m.pane(lit),
                        x+u*nz+nx*(depth/2-.171),y+(head+sill)*.5,
                        z-u*nx+nz*(depth/2-.171),pitch-.50,head-sill+.055,angle)
                if service:
                    part("grille",u,y+storey*.37,.13,pitch*.45,storey*.26,.59)
                if balcony:
                    edge = pitch-.23
                    part(trim,u,y+.07,.61,edge,.25,1.65)
                    part(_GOLD,u,y+.55,1.34,edge,.68,.14)
                    part(_DARK,u,y+1.12,1.34,edge,.08,.12)
                    for s in _SIDES:
                        part(_METAL,u+s*(edge*.5-.08),y+.72,1.34,.058,.89,.07)
                    part("grille",u+pitch*.315,y+1.02,.11,.89,1.36,.58)
        for s in _SIDES:
            u = s*(width*.5-.28)
            part(trim,u,h*.5,-.04,.6,h,.49,.04)
            if not end and not dorm:
                part(_METAL,u-s*.68,h*.5,.32,.116,h,.12)
    _roof(m,x,z,w,d,h,dorm)
    if not admin and not lib:
        _entry(m,x,z+d/2,7,9.2 if dorm else 11.6)
    if kind in ("hall","lab"):
        m.box(trim,x,5.37,z+d/2+.22,11.25,2.42,.54,bevel=.11)


def _administration(m):
    b = m.box
    _block(m,0,-9,101,18,20,"admin")
    # Open crown over the wings, with a taller central gantry for the lettering.
    for s in _SIDES:
        b(_LIGHT,s*28.7,23,.06,39.6,.48,.64)
        b(_TRIM,s*28.7,22.91,-3.27,39.6,.29,.42)
        for i in range(3,13):
            b(_LIGHT,s*i*4,21.65,.06,.43,2.68,.58,bevel=.043)
            b(_STONE,s*i*4,22.91,-1.59,.38,.31,3.01)
        for x in (9.12,48.2):
            b(_STONE,s*x,21.58,-3.25,.39,2.74,.39)
        b(_LIGHT,s*8.13,13.27,.07,1.24,26.54,1.12,bevel=.09)
        b(_TRIM,s*8.13,23.41,-6.04,.67,6.22,.71)
        b(_STONE,s*8.13,26.32,-3.07,1.17,.61,6.37)
        b(_TRIM,s*6.82,23.25,-.42,.41,6.18,.58)
        b(_METAL,s*7.27,23.03,-.53,.38,.18,.29)
    b(_LIGHT,0,26.53,-.08,17.68,.6,1.27,bevel=.09)
    b(_TRIM,0,26.45,-6.01,16.45,.44,.72)
    b(_STONE,0,21.18,-.1,14.98,.58,.77)
    b(_TRIM,0,20.91,.28,15.06,.1,.11)
    for i in range(-2,3):
        b(_STONE,i*3.2,26.29,-3.02,.29,.36,5.7)
        m.post(_DARK,4*i,28,.53,3.56,.052,8)
    for y in (27.29,29.12):
        b(_DARK,0,y,.47,16,.064,.082)

    # Warmly lit sheltered vestibule under the white administrative volume.
    b("masonry_e4e3dc",0,7.37,10,18,7.06,18,bevel=.12)
    b("roofDeck",0,10.925,10,17.6,.08,17.6)
    b(_STONE,0,10.98,18.95,18.22,.32,.32)
    b(_METAL,0,10.76,19.07,18.04,.074,.15)
    b(_BRONZE,0,3.84,16.22,13.88,.24,5.78)
    b(_BLANK,0,1.88,7,14,3.77,13)
    for s in _SIDES:
        b(_GOLD,s*7.8,1.93,10,2.15,3.85,18,bevel=.12)
        b(_METAL,s*7.8,.31,18.96,2.28,.57,.21)
        b(_GOLD,s*5.7,1.95,17.67,.62,3.92,2.65,bevel=.065)
        b(_STONE,s*5.7,.39,17.67,.83,.66,2.88,bevel=.08)
        b(_TRIM,s*9.02,7.38,10,.15,7.03,17.94)
        b(_LIGHT,s*8.94,10.99,10,.26,.34,18.12)
        b(_BRONZE,s*7.8,2.53,19.03,.33,1.21,.13)
        b("lampcore",s*7.8,2.53,19.11,.25,1.02,.18)
        for i in range(3):
            m.panel(m.pane(i==2),s*9.13,6.08,5+i*5,4.68,2.15,s*pi/2)
            b(_TRIM,s*9.2,4.97,5+i*5,.42,.14,4.81)
        for i in range(4):
            b(_METAL,s*6.96,8.53+i*.62,19.018,3.76,.024,.05)
        m.panel("glassDoor",s*2.32,1.94,13.57,4.58,3.56)
        for j in _SIDES:
            b(_BRONZE,s*2.32+j*.16,1.54,13.72,.04,.94,.09)
        b(_GOLD,s*5.64,1.9,13.54,1.87,3.7,.22)
        for dz in (14.4,16.6,18.3):
            b("lampcore",s*3.4,3.71,dz,.83,.08,.33)
    for i in range(-2,3):
        m.panel(m.pane(abs(i)==1),i*3.06,6.07,19.033,3.04,2.05)
    for i in range(6):
        b(_TRIM,(i-2.5)*3.06,6.07,19.096,.104,2.23,.18)
    for y in (4.98,7.19):
        b(_TRIM,0,y,19.12,15.68,.16,.48)
    b(_BRONZE,0,4.22,19.13,12,.74,.27)
    b(_GOLD,0,4.06,19.27,11.66,.052,.032)
    for i in range(5):
        b(_STONE,0,.06+i*.112,16.59,11.17-i*.34,.112,5.64-i*.69)


def _bridge(m):
    for j in range(5):
        y = j*4
        m.box(_STONE,75,y+.21,92,6.2,.44,39)
        for x in (72,78):
            m.box(_LIGHT,x,y+.87,92,.22,.91,39)
            m.box(_DARK,x,y+1.51,92,.1,.068,39)
            for z in range(74,112,2):
                m.box(_METAL,x,y+1.4,z,.068,.24,.068)
        for z in range(76,112,6):
            m.box(_TRIM,75,y+3.66,z,5.96,.26,.32)
            m.box("lampcore",75,y+3.5,z,1.1,.062,.18)
    for z in range(73,112,6):
        for x in (72,78):
            m.box(_STONE,x,10,z,.35,20,.35,bevel=.036)
    m.box("roofDeck",75,20,92,6.32,.39,39)
    for x in (71.92,78.08):
        m.box(_STONE,x,20.14,92,.21,.7,39)


def _library(m):
    b = m.box
    _block(m,14,-111,66,24,21,"library")
    # Curved west reading room and stone pier for the vertical library sign.
    cx, cz, radius = -4.8, -116, 17.38
    count, half = 16, .52
    step = 2*half/count
    angles = [i*step-half for i in range(count+1)]

    def curve(theta, r):
        return cx+r*sin(theta),cz+r*cos(theta)

    def rim(mat,height,thickness,outer,inner):
        plan = [curve(t,outer) for t in angles]+[curve(t,inner) for t in reversed(angles)]
        m.prism(mat,plan,height,thickness)

    for k in range(5):
        y = k*4.18
        rim(_GOLD,y+.41,.82,17.55,16.22)
        rim(_STONE,y+.87,.12,17.63,17.04)
        rim(_GOLD,y+3.99,.4,17.48,16.43)
        for n in range(count):
            a = angles[n]+step/2
            x,z = curve(a,radius*cos(step/2))
            m.panel(m.pane((n+3*k)%7==2),x,y+2.35,z,2*radius*sin(step/2),3.07,a)
    for a in angles:
        x,z = curve(a,17.4)
        b(_DARK,x,10.47,z,.067,20.94,.13,a)
    rim(_STONE,20.97,.34,17.66,15.12)
    rim(_METAL,21.59,.11,17.61,17.45)
    for a in angles:
        x,z = curve(a,17.53)
        b(_METAL,x,21.33,z,.054,.52,.055,a)
    b("masonry_d2c2a6",cx,10.78,-98.91,3.78,21.56,1.50,bevel=.11)
    b(_GOLD,cx,21.59,-98.91,3.83,.16,1.64,bevel=.14)
    b(_GOLD,-16.29,10.5,-100.22,5.42,21,2.44)
    for k in range(5):
        m.panel(m.pane(k==2),-16.32,k*4.18+2.18,-98.947,3.86,2.71)
        b(_STONE,-16.32,k*4.18+.79,-98.9,4.1,.12,.51)
    b(_GOLD,3.91,10.5,-99.11,1.69,21,4.47,bevel=.08)

    # Sky-blue glazed curtain wall, intermittent top-hung windows and stone
    # arch. The canopy clear space and doorstep are kept behind the site pin.
    b(_BLANK,13,10.9,-99.77,17.58,21.8,3.84)
    for k in range(5):
        for col in range(4):
            x, y = 7+4*col, k*4.36+2.18
            if k==0 and col in (1,2):
                continue
            m.panel("glass0_a6cee1",x,y,-96.92,3.98,4.32)
            if k>=2 and (col+k)%3!=1:
                b(_DARK,x,y,-96.82,1.43,1.42,.17)
                m.panel("glass1",x,y,-96.71,1.35,1.33,tilt=.47)
                b(_TRIM,x,y-.68,-96.23,1.41,.073,.093)
        b(_METAL,13,k*4.36+.035,-96.83,16.32,.11,.22)
    for j in range(-4,5):
        b(_METAL,13+2*j,10.91,-96.79,.13,21.82,.26)
    for s in _SIDES:
        x = 13+s*8.6
        b("masonry_d2c2a6",x,13.31,-97.27,1.48,26.62,4.33,bevel=.13)
        b(_GOLD,x,23.44,-107.63,.95,5.68,1.24)
        b(_GOLD,13+s*4.22,2.91,-96.06,.73,5.82,1.72,bevel=.08)
        m.panel("glassDoor",13+s*1.93,1.99,-96.5,3.8,3.89)
        for i in _SIDES:
            b(_BRONZE,13+s*1.93+i*.17,1.44,-96.32,.061,.93,.071)
    m.arch(_GOLD,13,5.82,-95.20,3.855,.73,1.72)
    m.arch(_BRONZE,13,5.82,-95.13,3.87,.11,.084)
    b(_BRONZE,13,4.045,-95.60,7.76,.21,2.05)
    b(_STONE,13,4.23,-94.94,12.95,.23,4.26,bevel=.23)
    b(_METAL,13,4.4,-94.94,13.06,.11,4.44,bevel=.28)
    for j in range(4):
        b(_GOLD,13,.065+j*.13,-94.43,13.88-j*.56,.13,4.05-j*.61)
    for i in range(-2,3):
        b("lampcore",13+i*2.22,4.088,-93.55,.72,.055,.19)

    # Open, projecting roof grid and the deep colonnade on the east wing.
    for x in (4.4,21.6):
        b(_GOLD,x,26.32,-103,1.49,.96,15.92,bevel=.085)
    for z in (-95.47,-109.88):
        b(_GOLD,13,26.32,z,16.01,.96,.91)
    for j in range(-3,4):
        b(_TRIM,13+j*2.11,26.27,-102.6,.23,.38,13.84)
    for j in range(5):
        b(_TRIM,13,26.01,-97.08-j*2.67,16.03,.24,.26)
    b(_GOLD,13,22.12,-96.69,17.23,.68,1.03)
    for j in range(5):
        x = 24.5+j*5
        for k in range(5):
            y = k*4.16
            m.panel(m.pane((j+2*k)%4==0),x,y+2.19,-101.28,4.56,2.87)
            b(_GOLD,x,y+.39,-101.2,4.97,.78,.61)
            b(_STONE,x,y+3.91,-101.2,4.98,.54,.61)
            b(_TRIM,x,y+.83,-100.97,4.79,.12,.44)
        b(_GOLD,x+2.25,10.5,-101.06,.48,21,.87)
    b(_GOLD,34.42,20.49,-98.89,25.38,1.14,5.65,bevel=.1)
    b(_STONE,34.52,21.11,-98.91,25.5,.13,5.94)
    for x in (24.89,35.28,45.71):
        b(_GOLD,x,10.1,-97.3,.84,20.2,1.15,bevel=.085)
        b(_TRIM,x,.5,-97.3,1.09,1,1.42,bevel=.096)


def _forms():
    admin = _Building("Admin | 行政大楼",3560)
    _administration(admin)
    yield admin
    for index, (name,x,z,w,h,kind) in enumerate((
            ("Hall A | 第一教学楼",101,120,77,20,"hall"),
            ("Hall B | 教学楼北翼",101,64,77,20,"hall"),
            ("Lab | 实验楼",105,6,78,21,"lab"))):
        m = _Building(name,3670+index)
        _block(m,x,z,w,18,h,kind)
        yield m
    bridge = _Building("Hall Link | 教学连廊",3570)
    _bridge(bridge)
    yield bridge
    library = _Building("Library | 图书馆",3660)
    _library(library)
    yield library
    dorms = ((-6,-184),(-51,-229),(56,-210),(117,-194),(121,-116),
             (102,-72),(-198,-111),(-199,-157),(182,26),(183,110),(-130,-257))
    for i,(x,z) in enumerate(dorms,1):
        m = _Building(f"Residence {i:02} | 学生公寓",4510+i)
        _block(m,x,z,52,15,22,"dorm")
        yield m


def _material(bpy, name):
    family, _, tint = name.partition("_")
    colour = tint or ("ffdb9b" if family=="lampcore" else "ffffff")
    srgb = [v/255 for v in bytes.fromhex(colour)]
    colour = tuple(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in srgb)+(1.,)
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.use_backface_culling = True
    mat.diffuse_color = colour
    bsdf = next(n for n in mat.node_tree.nodes if n.type=="BSDF_PRINCIPLED")
    bsdf.inputs["Base Color"].default_value = colour
    glass, metal = family.startswith("glass"), family in ("metal","grille")
    bsdf.inputs["Roughness"].default_value = .21 if glass else .38 if metal else .78
    bsdf.inputs["Metallic"].default_value = .36 if metal else 0.
    if family=="lampcore":
        bsdf.inputs["Emission Color"].default_value = colour
        bsdf.inputs["Emission Strength"].default_value = 1.7
    return mat


def build():
    """Link a new architectural collection to the current scene, without changing selection."""
    import bpy

    collection = bpy.data.collections.new("Architecture | 校园建筑")
    bpy.context.scene.collection.children.link(collection)
    palette = {}
    for form in _forms():
        mesh = bpy.data.meshes.new(form.name)
        mesh.from_pydata(form.vertices, [], form.faces)
        for key in form.slots:
            if key not in palette:
                palette[key] = _material(bpy,key)
            mesh.materials.append(palette[key])
        mesh.polygons.foreach_set("material_index",form.indices)
        uv = mesh.uv_layers.new(name="UVMap", do_init=False)
        uv.uv.foreach_set("vector",form.uv)
        mesh.update()
        obj = bpy.data.objects.new(form.name,mesh)
        collection.objects.link(obj)
    return collection

