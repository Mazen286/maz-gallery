"""An espresso pull, modelled from primitives: a group head with the portafilter locked in, two streams of
espresso falling from its spouts, and a black cup on its saucer that fills, crema on top. Generic, no
brand. The model, the light and the render are all here, made without AI.

CAFE=1 dresses it for the café post ("The Café That Lives at My Kitchen Counter"): the cup and saucer sit
on a cream linen cloth edged with Palestinian tatreez, and a tatreez band runs round the cup and the
saucer's rim. Those two embroidery pictures (tatreez/cloth.jpg, tatreez/band.jpg) were made with an image
generator, at Maz's request and with his yes on 1 Dec 2026; everything else is still modelled here.

Run: blender -b -P espresso_pull.py -- <mode> <outdir> [res] [samples] [level]
  mode = still   : one full render, the streams running and the cup filled to <level> (0 empty, 1 full)
  mode = meta    : only the numbers (layers.json), no render
  mode = layers  : the layers the page stacks, each alone on a transparent PNG, plus layers.json:
                   cup (cup and saucer), stream (the shot running), stream_thin (its last thin moments),
                   crema and crema_early (the coffee's surface, full, drawn once and moved and scaled
                   on the page as the cup fills), cup_front (the half of the cup nearer the viewer,
                   which hides the streams and the coffee inside), machine (group head and portafilter)
Units are centimetres, Z up. The portafilter's handle points +X; the viewer stands in front (-Y).
"""
import bpy, bmesh, math, json, sys, os
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
MODE = argv[0] if argv else "still"
OUT = argv[1] if len(argv) > 1 else "/tmp/pull"
RES = int(argv[2]) if len(argv) > 2 else 900
SAMPLES = int(argv[3]) if len(argv) > 3 else 64
LEVEL = float(argv[4]) if len(argv) > 4 else 1.0
os.makedirs(OUT, exist_ok=True)

# ---------------------------------------------------------------- scene
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
prefs = bpy.context.preferences.addons["cycles"].preferences
try:
    prefs.compute_device_type = "METAL"
    prefs.get_devices()
    for d in prefs.devices:
        d.use = True
    scene.cycles.device = "GPU"
except Exception as e:
    print("GPU setup failed, CPU:", e)
scene.cycles.samples = SAMPLES
scene.cycles.use_adaptive_sampling = True
scene.cycles.use_denoising = True
scene.cycles.seed = 7
scene.render.film_transparent = True
scene.render.resolution_x = RES
scene.render.resolution_y = RES
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
scene.render.image_settings.color_depth = "8"
scene.view_settings.view_transform = "AgX"
try:
    scene.view_settings.look = "AgX - Medium High Contrast"
except Exception:
    pass
world = bpy.data.worlds.new("w")
scene.world = world
world.use_nodes = True
bg = world.node_tree.nodes["Background"]
bg.inputs[0].default_value = (0.05, 0.05, 0.055, 1)
bg.inputs[1].default_value = 1.0

# ---------------------------------------------------------------- materials
def mat(name, base, metallic=0.0, rough=0.4, **kw):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = (*base, 1)
    p.inputs["Metallic"].default_value = metallic
    p.inputs["Roughness"].default_value = rough
    for k, v in kw.items():
        p.inputs[k].default_value = v
    return m

def add_noise_bump(m, scale, strength, detail=6):
    nt = m.node_tree
    p = nt.nodes["Principled BSDF"]
    tex = nt.nodes.new("ShaderNodeTexNoise")
    tex.inputs["Scale"].default_value = scale
    tex.inputs["Detail"].default_value = detail
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = strength
    nt.links.new(tex.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], p.inputs["Normal"])
    return m

def mottled(m, scale, dark, light, lo=0.35, hi=0.7, stretch=(1, 1, 1), distortion=1.2):
    """Base colour mottled between two browns by a noise on object coordinates (stretch it along the
    stream for the tiger stripes of a pulled shot)."""
    nt = m.node_tree
    p = nt.nodes["Principled BSDF"]
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sc = nt.nodes.new("ShaderNodeVectorMath"); sc.operation = "MULTIPLY"
    sc.inputs[1].default_value = stretch
    nt.links.new(tc.outputs["Object"], sc.inputs[0])
    tex = nt.nodes.new("ShaderNodeTexNoise")
    tex.inputs["Scale"].default_value = scale
    tex.inputs["Detail"].default_value = 8
    tex.inputs["Distortion"].default_value = distortion
    nt.links.new(sc.outputs[0], tex.inputs["Vector"])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    cr = ramp.color_ramp
    cr.elements[0].position = lo; cr.elements[0].color = (*dark, 1)
    cr.elements[1].position = hi; cr.elements[1].color = (*light, 1)
    nt.links.new(tex.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], p.inputs["Base Color"])
    return m

def espresso_material(name, dark, light, radius):
    """The running shot: glossy, nearly opaque, glowing reddish-amber where the light passes through."""
    m = mat(name, dark, 0.0, 0.06, **{"Subsurface Weight": 1.0, "Subsurface Scale": radius,
                                      "Coat Weight": 0.6, "Coat Roughness": 0.02})
    m.node_tree.nodes["Principled BSDF"].inputs["Subsurface Radius"].default_value = (1.0, 0.32, 0.08)
    return mottled(m, 3.0, dark, light, 0.3, 0.75, stretch=(6, 6, 0.6), distortion=2.0)

M = {}
M["chrome"] = mat("chrome", (0.86, 0.86, 0.86), 1.0, 0.14)
M["paint"] = mat("paint", (0.012, 0.012, 0.014), 0.0, 0.3, **{"Coat Weight": 1.0, "Coat Roughness": 0.06})
M["ceramic"] = mat("ceramic", (0.01, 0.01, 0.011), 0.0, 0.25, **{"Coat Weight": 1.0, "Coat Roughness": 0.03})
M["saucer"] = mat("saucer", (0.01, 0.01, 0.011), 0.0, 0.45, **{"Coat Weight": 0.25, "Coat Roughness": 0.3})
CAFE = os.environ.get("CAFE") == "1"
HERE = os.path.dirname(os.path.abspath(__file__))
M["brass"] = mat("brass", (0.80, 0.60, 0.30), 1.0, 0.26)
M["handle"] = add_noise_bump(mat("handle", (0.018, 0.016, 0.015), 0.0, 0.42, **{"Coat Weight": 0.5, "Coat Roughness": 0.2}), 60, 0.15)
M["stream"] = espresso_material("stream", (0.045, 0.016, 0.005), (0.20, 0.08, 0.025), 0.1)
M["stream_thin"] = espresso_material("stream_thin", (0.22, 0.10, 0.035), (0.48, 0.27, 0.10), 0.1)
# Crema: hazelnut with darker tiger flecks and a soft sheen; early on, the dark coffee with the first foam
M["crema"] = mottled(mat("crema", (0.42, 0.22, 0.09), 0.0, 0.38, **{"Coat Weight": 0.3, "Coat Roughness": 0.2}),
                     9.0, (0.24, 0.10, 0.03), (0.74, 0.46, 0.20))
M["crema_early"] = mottled(mat("crema_early", (0.05, 0.02, 0.008), 0.0, 0.12, **{"Coat Weight": 0.8, "Coat Roughness": 0.03}),
                           6.0, (0.035, 0.014, 0.006), (0.30, 0.14, 0.05), 0.5, 0.85)

# ---------------------------------------------------------------- geometry helpers
LAYER = {}  # layer name -> objects

def put(layer, obj, material, smooth=True):
    obj.data.materials.clear()
    obj.data.materials.append(material)
    LAYER.setdefault(layer, []).append(obj)
    if smooth:
        try:
            bpy.ops.object.select_all(action="DESELECT")
            obj.select_set(True)
            bpy.context.view_layer.objects.active = obj
            bpy.ops.object.shade_smooth_by_angle(angle=math.radians(35))
        except Exception:
            for poly in obj.data.polygons:
                poly.use_smooth = True
    return obj

def lathe(name, profile, loc=(0, 0, 0), segments=160):
    """Spin a profile [(r, z), ...] (a polyline in the XZ plane) round the Z axis."""
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    vs = [bm.verts.new((r, 0, z)) for r, z in profile]
    for a, b in zip(vs, vs[1:]):
        bm.edges.new((a, b))
    bmesh.ops.spin(bm, geom=bm.verts[:] + bm.edges[:], axis=(0, 0, 1), cent=(0, 0, 0),
                   angle=2 * math.pi, steps=segments, use_duplicate=False)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    ob.location = loc
    return ob

def rounded_box(name, sx, sy, sz, loc, r_vert, r_small=0.08, seg=16):
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector((sx, sy, sz)), verts=bm.verts)
    vert_edges = [e for e in bm.edges if abs((e.verts[0].co - e.verts[1].co).normalized().z) > 0.99]
    if r_vert > 0:
        bmesh.ops.bevel(bm, geom=vert_edges, offset=r_vert, segments=seg, affect="EDGES", profile=0.5, clamp_overlap=True)
    if r_small > 0:
        other = [e for e in bm.edges if abs((e.verts[0].co - e.verts[1].co).normalized().z) < 0.99]
        bmesh.ops.bevel(bm, geom=other, offset=r_small, segments=3, affect="EDGES", profile=0.5, clamp_overlap=True)
    bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    ob.location = loc
    return ob

def rod(name, r1, r2, length, start, direction, verts=64):
    """A (tapered) cylinder from start along direction."""
    d = Vector(direction).normalized()
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r1, radius2=r2, depth=length)
    ob = bpy.context.active_object
    ob.name = name
    ob.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
    ob.location = Vector(start) + d * (length / 2)
    bpy.ops.object.transform_apply(rotation=True, location=False, scale=False)
    return ob

def tube(name, path, radii, ring=20, cap_bulge=1.0):
    """A tube along path [Vector], radius radii[i] at each point, closed with a rounded cap at the end
    (the leading drop of the stream) and left open at the start (hidden inside the spout)."""
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    rings = []
    side = Vector((0, 1, 0))  # the streams fall in the XZ plane, so this is never along them
    for i, (c, r) in enumerate(zip(path, radii)):
        t = (path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]).normalized()
        a = t.cross(side).normalized()
        b = t.cross(a).normalized()
        rings.append([bm.verts.new(c + (a * math.cos(2 * math.pi * k / ring) + b * math.sin(2 * math.pi * k / ring)) * r)
                      for k in range(ring)])
    for r0, r1 in zip(rings, rings[1:]):
        for k in range(ring):
            bm.faces.new((r0[k], r0[(k + 1) % ring], r1[(k + 1) % ring], r1[k]))
    # rounded ends: a few shrinking rings past the last point (the leading drop), and the same, smaller,
    # before the first (the tail, when the last of the shot falls away from the spout)
    for end, nxt, last, r_end in ((path[-1], path[-2], rings[-1], radii[-1] * cap_bulge), (path[0], path[1], rings[0], radii[0])):
        t = (end - nxt).normalized()
        prev = last
        for j in range(1, 5):
            ang = math.pi / 2 * j / 5
            c = end + t * (r_end * math.sin(ang))
            rr = r_end * math.cos(ang)
            cur = []
            for k in range(ring):
                v = (last[k].co - end)
                v = v - t * v.dot(t)
                cur.append(bm.verts.new(c + v.normalized() * rr))
            for k in range(ring):
                bm.faces.new((prev[k], prev[(k + 1) % ring], cur[(k + 1) % ring], cur[k]))
            prev = cur
        tip = bm.verts.new(end + t * r_end)
        for k in range(ring):
            bm.faces.new((prev[k], prev[(k + 1) % ring], tip))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    return ob

# ---------------------------------------------------------------- the machine: group head and portafilter
put("machine", rounded_box("neck", 7.2, 6.6, 1.9, (0, 0.5, 14.25), 1.3, 0.25), M["paint"])
put("machine", lathe("group", [(0.0, 13.3), (3.9, 13.3), (3.9, 10.6), (4.35, 10.4), (4.45, 9.9), (4.35, 9.0),
                               (3.35, 9.0), (3.35, 9.7), (0.0, 9.7)]), M["chrome"])
put("machine", lathe("group_band", [(3.92, 12.2), (3.98, 12.2), (3.98, 11.9), (3.92, 11.9)]), M["brass"])
put("machine", lathe("pf_ring", [(0.0, 6.0), (3.75, 6.0), (3.8, 6.1), (3.8, 8.6), (3.7, 8.7), (3.08, 8.7),
                                 (3.05, 8.6), (3.05, 6.55), (0.0, 6.55)]), M["chrome"])
for sy in (-1, 1):
    put("machine", rounded_box(f"pf_ear{sy}", 1.5, 1.2, 0.5, (0, sy * 4.15, 8.35), 0.3, 0.08, 6), M["chrome"])
put("machine", lathe("pf_spout", [(0.0, 4.9), (0.95, 4.9), (1.05, 5.1), (1.05, 6.05), (0.0, 6.05)]), M["chrome"])
SPOUT_DIR = {}
for sx in (-1, 1):
    d = Vector((sx * 0.35, 0, -1)).normalized()
    put("machine", rod(f"pf_spout{sx}", 0.3, 0.22, 1.3, (sx * 0.55, 0, 5.0), d), M["chrome"])
    SPOUT_DIR[sx] = (Vector((sx * 0.55, 0, 5.0)), d)
put("machine", rod("pf_neck", 0.95, 0.75, 3.4, (3.6, 0, 7.4), (1, 0, 0.12)), M["chrome"])
put("machine", rod("pf_collar", 0.85, 0.85, 0.5, (6.9, 0, 7.8), (1, 0, 0.12)), M["brass"])
put("machine", rod("pf_handle", 1.05, 0.85, 8.8, (7.35, 0, 7.85), (1, 0, 0.12)), M["handle"])
put("machine", rod("pf_cap", 0.85, 0.55, 0.5, (16.1, 0, 8.9), (1, 0, 0.12)), M["handle"])

# ---------------------------------------------------------------- the cup, set down under the spouts
DROP = 4.6  # the cup sits this much lower than in the exploded set, leaving room for the streams
CUP_TOP = 3.0 - DROP
B = -DROP  # the cup's own zero
# the inside wall, (radius, z) from the floor up: the coffee's surface follows it as the cup fills
INNER = [(1.7, B - 1.75), (2.15, B + 0.0), (2.55, B + 2.7), (2.62, CUP_TOP)]
def inner_r(z):
    for (r0, z0), (r1, z1) in zip(INNER, INNER[1:]):
        if z <= z1:
            return r0 + (r1 - r0) * (z - z0) / (z1 - z0)
    return INNER[-1][0]
CUP_PROFILE = [(0.0, B - 2.2), (1.9, B - 2.2), (2.25, B - 1.9), (2.75, B + 0.6), (2.95, CUP_TOP - 0.1), (2.9, CUP_TOP),
               (2.62, CUP_TOP), (2.55, CUP_TOP - 0.3), (2.15, B + 0.0), (1.7, B - 1.75), (0.0, B - 1.75)]
HANDLE_ANGLE = math.radians(float(os.environ.get("HANDLE_DEG", "-123")))
cup_objs = [lathe("cup", CUP_PROFILE)]
cup_objs.append(lathe("cup_rim", [(2.6, CUP_TOP), (2.92, CUP_TOP), (2.92, CUP_TOP + 0.05), (2.6, CUP_TOP + 0.05)]))
bpy.ops.mesh.primitive_torus_add(major_radius=1.05, minor_radius=0.26, major_segments=64, minor_segments=24)
hdl = bpy.context.active_object; hdl.name = "cup_handle"
hdl.rotation_euler = (math.radians(90), 0, HANDLE_ANGLE)
hdl.location = (3.35 * math.cos(HANDLE_ANGLE), 3.35 * math.sin(HANDLE_ANGLE), B + 0.9)
bpy.ops.object.select_all(action="DESELECT"); hdl.select_set(True); bpy.context.view_layer.objects.active = hdl
bpy.ops.object.transform_apply(location=False, rotation=True, scale=False)
cup_objs.append(hdl)
SAUCER = [lathe("saucer", [(0.0, B - 2.75), (2.6, B - 2.75), (2.8, B - 2.55), (4.6, B - 2.45), (5.6, B - 2.05), (5.75, B - 1.95),
                           (5.6, B - 1.9), (4.6, B - 2.25), (2.6, B - 2.25), (0.0, B - 2.25)]),
          lathe("saucer_rim", [(5.62, B - 1.96), (5.8, B - 1.96), (5.8, B - 1.92), (5.62, B - 1.92)])]
# ---------------------------------------------------------------- the café dressing (CAFE=1)
FRONT = math.atan2(-0.94, 0.34)  # the angle round the cup that faces the viewer (TOWARD, below)
BAND_ASPECT = 2688 / 1060  # tatreez/band.jpg, width over height

def band_material(name, base, rough, coat, coat_rough, kind, lo, hi, radius):
    """Black glaze with a printed tatreez band: the band picture wrapped round the axis by the angle from
    the front (so the front is the middle of a tile, and the tiles mirror at their ends, so no seam shows;
    the one place they disagree is at the back), and up the band by height (the cup) or by radius (the
    saucer's rim). Only on the outside: the cup's outer wall, or the saucer's top."""
    m = mat(name, base, 0.0, rough, **{"Coat Weight": coat, "Coat Roughness": coat_rough})
    nt = m.node_tree
    p = nt.nodes["Principled BSDF"]
    N = lambda t: nt.nodes.new(t)
    def math_node(op, a, b=None):
        n = N("ShaderNodeMath"); n.operation = op
        for i, v in enumerate((a, b)):
            if v is None: continue
            if isinstance(v, (int, float)): n.inputs[i].default_value = v
            else: nt.links.new(v, n.inputs[i])
        return n.outputs[0]
    tc = N("ShaderNodeTexCoord")
    sep = N("ShaderNodeSeparateXYZ"); nt.links.new(tc.outputs["Object"], sep.inputs[0])
    x, y, z = sep.outputs[0], sep.outputs[1], sep.outputs[2]
    ang = math_node("SUBTRACT", math_node("ARCTAN2", y, x), FRONT)
    # wrap the angle into (-pi, pi]
    ang = math_node("SUBTRACT", ang, math_node("MULTIPLY", math_node("ROUND", math_node("DIVIDE", ang, 2 * math.pi)), 2 * math.pi))
    r = math_node("SQRT", math_node("ADD", math_node("MULTIPLY", x, x), math_node("MULTIPLY", y, y)))
    tile = (hi - lo) * BAND_ASPECT
    u = math_node("PINGPONG", math_node("ADD", math_node("MULTIPLY", ang, radius / tile), 0.5), 1.0)
    along = z if kind == "height" else r
    v = math_node("DIVIDE", math_node("SUBTRACT", along, lo), hi - lo)
    inside = math_node("MULTIPLY", math_node("GREATER_THAN", v, 0.0), math_node("LESS_THAN", v, 1.0))
    geo = N("ShaderNodeNewGeometry")
    nsep = N("ShaderNodeSeparateXYZ"); nt.links.new(geo.outputs["Normal"], nsep.inputs[0])
    if kind == "height":
        # outward: the normal points away from the axis
        out = math_node("GREATER_THAN", math_node("ADD", math_node("MULTIPLY", nsep.outputs[0], x), math_node("MULTIPLY", nsep.outputs[1], y)), 0.0)
    else:
        out = math_node("GREATER_THAN", nsep.outputs[2], 0.3)
    mask = math_node("MULTIPLY", inside, out)
    comb = N("ShaderNodeCombineXYZ"); nt.links.new(u, comb.inputs[0]); nt.links.new(v, comb.inputs[1])
    img = N("ShaderNodeTexImage")
    img.image = bpy.data.images.load(os.path.join(HERE, "tatreez", "band.jpg"))
    img.extension = "EXTEND"
    nt.links.new(comb.outputs[0], img.inputs["Vector"])
    mix = N("ShaderNodeMix"); mix.data_type = "RGBA"
    mix.inputs["A"].default_value = (*base, 1)
    nt.links.new(mask, mix.inputs["Factor"]); nt.links.new(img.outputs["Color"], mix.inputs["B"])
    nt.links.new(mix.outputs["Result"], p.inputs["Base Color"])
    return m

if CAFE:
    # the cup's band: 2 cm of its outer wall, a little below the middle; the saucer's: its sloping rim
    M["cup_body"] = band_material("cup_band", (0.01, 0.01, 0.011), 0.25, 1.0, 0.03, "height", B - 0.45, B + 1.55, 2.7)
    M["saucer"] = band_material("saucer_band", (0.01, 0.01, 0.011), 0.45, 0.25, 0.3, "radius", 3.35, 5.5, 4.4)
    # the cloth: a cream linen square edged with tatreez, its edges square to the view, under the saucer
    bpy.ops.mesh.primitive_plane_add(size=24.0)
    cloth = bpy.context.active_object; cloth.name = "cloth"
    cloth.rotation_euler = (0, 0, math.atan2(0.34, 0.94))
    cloth.location = (0, 0, B - 2.755)
    cm = mat("cloth", (0.8, 0.75, 0.65), 0.0, 0.85, **{"Sheen Weight": 0.4})
    nt = cm.node_tree; pr = nt.nodes["Principled BSDF"]
    ci = nt.nodes.new("ShaderNodeTexImage"); ci.image = bpy.data.images.load(os.path.join(HERE, "tatreez", "cloth.jpg"))
    # the picture is lit evenly and bright; deepen it so the red thread holds its colour under the scene's light
    gm = nt.nodes.new("ShaderNodeGamma"); gm.inputs["Gamma"].default_value = 1.45
    nt.links.new(ci.outputs["Color"], gm.inputs["Color"]); nt.links.new(gm.outputs["Color"], pr.inputs["Base Color"])
    bw = nt.nodes.new("ShaderNodeRGBToBW"); nt.links.new(ci.outputs["Color"], bw.inputs[0])
    bump = nt.nodes.new("ShaderNodeBump"); bump.inputs["Strength"].default_value = 0.12
    nt.links.new(bw.outputs[0], bump.inputs["Height"]); nt.links.new(bump.outputs["Normal"], pr.inputs["Normal"])
    put("cloth", cloth, cm, smooth=False)
else:
    M["cup_body"] = M["ceramic"]

put("cup", SAUCER[0], M["saucer"]); put("cup", SAUCER[1], M["brass"])

# ---------------------------------------------------------------- camera
# The viewer stands in front and a little to the handle's side, a little above the cup: both streams
# show side by side, and the coffee's surface is still an open ellipse for the portrait to come out of.
ELEV = math.radians(float(os.environ.get("ELEV_DEG", "22")))
TOWARD = Vector((0.34, -0.94, 0)).normalized()  # from the set to the viewer, level
cam_data = bpy.data.cameras.new("cam")
cam_data.type = "ORTHO"
cam = bpy.data.objects.new("cam", cam_data)
scene.collection.objects.link(cam)
scene.camera = cam
target = Vector((4.0, 0.0, 3.6)) if not CAFE else Vector((3.0, 0.0, 1.6))
view_dir = (TOWARD + Vector((0, 0, math.tan(ELEV)))).normalized()
cam.location = target + view_dir * 80
cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
cam_data.ortho_scale = float(os.environ.get("ORTHO", "30" if not CAFE else "34"))
cam_data.clip_end = 300
bpy.context.view_layer.update()

# The cup in two halves, cut through its axis square to the view: the half nearer the viewer is drawn
# over the streams and the coffee, the far half under them.
def split(objs):
    back, front = [], []
    for o in objs:
        twin = o.copy(); twin.data = o.data.copy()
        bpy.context.collection.objects.link(twin)
        for ob, keep in ((o, "back"), (twin, "front")):
            bm = bmesh.new(); bm.from_mesh(ob.data)
            origin = ob.matrix_world.inverted() @ Vector((0, 0, 0))
            normal = (ob.matrix_world.inverted().to_3x3() @ TOWARD).normalized()
            bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=origin, plane_no=normal,
                                   clear_outer=(keep == "back"), clear_inner=(keep == "front"))
            bm.to_mesh(ob.data); bm.free(); ob.data.update()
            (back if keep == "back" else front).append(ob)
    return [o for o in back if len(o.data.polygons)], [o for o in front if len(o.data.polygons)]
cup_back, cup_front = split(cup_objs)
def cup_mat(o):
    return M["brass"] if "rim" in o.name else M["ceramic"] if "handle" in o.name else M["cup_body"]
for o in cup_back:
    put("cup", o, cup_mat(o))
for o in cup_front:
    put("cup_front", o, cup_mat(o))

# ---------------------------------------------------------------- the shot
LEVEL_Z = CUP_TOP - 0.55  # the coffee's surface when the shot is done
FLOOR_Z = B - 1.75

def stream_path(sx, z_end, step=0.08, throw=0.35):
    """From inside the spout, out along it, then falling: a short curve as the stream leaves the spout's
    angle (less of one for a slower flow), then straight down with a faint sway."""
    base, d = SPOUT_DIR[sx]
    tip = base + d * 1.3
    pts = [base + d * 0.6, base + d * 1.0, tip]
    v = d * throw
    p = tip.copy()
    while p.z > z_end:
        v = (v + Vector((0, 0, -0.06))).normalized() * min(throw, v.length + 0.02)
        p = p + v * (step / max(v.length, 1e-6))
        sway = 0.012 * math.sin(p.z * 2.1 + sx)
        pts.append(Vector((p.x + sway, p.y, p.z)))
    return pts

def stream_radii(pts, r_top, r_low):
    out = []
    for p in pts:
        fall = max(0.0, pts[2].z - p.z)
        t = min(1.0, fall / 2.2)
        out.append(r_top + (r_low - r_top) * (1 - (1 - t) ** 2))
    return out

# the running shot reaches the cup's floor; its last thin moments reach just under the full cup's surface
for sx in (-1, 1):
    pts = stream_path(sx, FLOOR_Z + 0.1)
    put("stream", tube(f"stream{sx}", pts, stream_radii(pts, 0.16, 0.11), cap_bulge=1.25), M["stream"])
    pts = stream_path(sx, LEVEL_Z - 0.35, throw=0.15)
    put("stream_thin", tube(f"stream_thin{sx}", pts, stream_radii(pts, 0.09, 0.05), cap_bulge=1.1), M["stream_thin"])

def surface(name, z, material):
    r = inner_r(z) + 0.02
    return put(name, lathe(name, [(0.0, z + 0.015), (r - 0.12, z), (r, z + 0.05), (r, z - 0.3), (0.0, z - 0.3)]), material)

# ---------------------------------------------------------------- lights
def softbox(name, loc, size, strength, aim=(0, 0, 3)):
    bpy.ops.mesh.primitive_plane_add(size=1.0)
    o = bpy.context.active_object
    o.name = name
    o.scale = (size[0], size[1], 1)
    o.location = loc
    o.rotation_euler = (Vector(aim) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.remove(nt.nodes["Principled BSDF"])
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Strength"].default_value = strength
    nt.links.new(em.outputs[0], nt.nodes["Material Output"].inputs[0])
    o.data.materials.append(m)
    o.visible_camera = False
    return o

softbox("box_key", (-30, -34, 36), (26, 34), 9.0)
softbox("box_top", (2, -4, 52), (40, 18), 5.0)
softbox("box_fill", (40, -20, 8), (14, 30), 2.0)
# behind the streams, low: the light that comes through the coffee and makes it glow
softbox("strip_back", (-8, 34, 2), (10, 30), 7.0, aim=(0, 0, 0))
softbox("strip_rim", (24, 30, 22), (6, 40), 10.0)

# ---------------------------------------------------------------- render
from bpy_extras.object_utils import world_to_camera_view

def screen(p):
    s = world_to_camera_view(scene, cam, Vector(p))
    return (s.x * RES, (1 - s.y) * RES)

def ellipse_at(z):
    """The coffee's surface at height z on screen (pixels, y down): centre and half-axes."""
    r = inner_r(z) + 0.02
    pts = [screen((r * math.cos(a), r * math.sin(a), z)) for a in (2 * math.pi * i / 96 for i in range(96))]
    xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
    return [(min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2, (max(xs) - min(xs)) / 2, (max(ys) - min(ys)) / 2]

def show_only(names, extra=()):
    """Draw only these layers; everything else stays in the scene for its light, shadow and reflection,
    except the coffee and the streams of other layers, which are not there at all."""
    liquid = {"stream", "stream_thin", "crema", "crema_early"}
    for layer, objs in LAYER.items():
        for o in objs:
            o.hide_render = layer in liquid and layer not in names
            o.visible_camera = layer in names
    for o in extra:
        o.hide_render = False; o.visible_camera = True

def render(path):
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)

def write_meta(meta):
    """Numbers the page needs, in pixels of the render (y down): the coffee's surface from the floor to
    full, as a centre and half-axes (one drawn surface is moved and scaled to each), and the share of the
    full cup's coffee at each level (for a steady pour); for each stream, where it leaves its spout and
    where it meets the coffee at each level (it is cut there), and where the running stream and its thin
    end finish when at rest (the running one slides down out of the spout to there)."""
    fs = [i / 20 for i in range(21)]
    zs = [FLOOR_Z + (LEVEL_Z - FLOOR_Z) * f for f in fs]
    meta["levels"] = [[f, ellipse_at(z)] for f, z in zip(fs, zs)]
    def vol(z):
        n = 200; z0 = FLOOR_Z
        return sum(math.pi * inner_r(z0 + (z - z0) * (i + 0.5) / n) ** 2 for i in range(n)) * (z - z0) / n
    full = vol(LEVEL_Z)
    meta["volume"] = [round(vol(z) / full, 4) for z in zs]
    meta["streams"] = []
    for sx in (-1, 1):
        base, d = SPOUT_DIR[sx]
        tip = base + d * 1.3
        pts = stream_path(sx, FLOOR_Z - 0.5, step=0.02)
        def x_at(z):
            return min(pts, key=lambda q: abs(q.z - z)).x
        run = stream_path(sx, FLOOR_Z + 0.1)
        thin = stream_path(sx, LEVEL_Z - 0.35, throw=0.15)
        meta["streams"].append({
            "spout": screen(tip),
            "land": [screen((x_at(z), 0, z))[1] for z in zs],
            "x": screen((x_at(LEVEL_Z), 0, LEVEL_Z))[0],
            "run_end": screen(run[-1])[1] + 0.11 * 1.25 * RES / cam_data.ortho_scale,
            "thin_end": screen(thin[-1])[1] + 0.05 * 1.1 * RES / cam_data.ortho_scale,
        })
    meta["cup_bottom"] = screen((0, 0, B - 2.2))[1]
    meta["px_per_cm"] = RES / cam_data.ortho_scale
    json.dump(meta, open(f"{OUT}/layers.json", "w"), indent=1)

if MODE == "still":
    z = FLOOR_Z + (LEVEL_Z - FLOOR_Z) * LEVEL
    surface("crema", z, M["crema"])
    show_only({"machine", "cup", "cup_front", "crema", "cloth"} | (set() if os.environ.get("NOSTREAM") == "1" else {"stream"}))
    render(f"{OUT}/still_{LEVEL:.2f}.png")
elif MODE == "meta":
    meta = json.load(open(f"{OUT}/layers.json")) if os.path.exists(f"{OUT}/layers.json") else {"res": RES}
    write_meta(meta)
elif MODE == "layers":
    surface("crema", LEVEL_Z, M["crema"])
    surface("crema_early", LEVEL_Z, M["crema_early"])
    meta = {"res": RES, "layers": []}
    only = os.environ.get("ONLY", "").split(",")  # re-render just these layers
    for name in (["cloth"] if CAFE else []) + ["cup", "stream", "stream_thin", "crema", "crema_early", "cup_front", "machine"]:
        if only != [""] and name not in only:
            meta["layers"].append(name)
            continue
        # the cup layer is the whole cup (both halves), so its rim is whole where the near half, drawn over
        # the coffee, meets it; drawing only the far half left a notch at each side of the rim (1 Dec 2026)
        show_only({name}, extra=LAYER["cup_front"] if name == "cup" else ())
        render(f"{OUT}/layer_{name}.png")
        meta["layers"].append(name)
    if only == [""]:
        show_only({"machine", "cup", "cup_front", "stream", "crema", "cloth"})
        render(f"{OUT}/still.png")
    write_meta(meta)
print("done", MODE)
