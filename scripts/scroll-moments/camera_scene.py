"""A rangefinder-style camera, modelled from primitives, for the About page's exploded view.

Run: blender -b -P camera_scene.py -- <mode> <outdir> [res] [samples]
  mode = still     : the assembled camera, one full render (also the page's still fallback)
  mode = exploded  : the whole camera with every part moved out, one full render (for judging)
  mode = layers    : each part alone, assembled position, transparent PNG, plus layers.json with the
                     2D screen offset of each part's explode vector (orthographic, so it is linear)
Units are centimetres. The camera faces -Y; its lens axis runs along -Y.
"""
import bpy, bmesh, math, json, sys, os
from mathutils import Vector, Matrix

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
MODE = argv[0] if argv else "still"
OUT = argv[1] if len(argv) > 1 else "/tmp/cam"
RES = int(argv[2]) if len(argv) > 2 else 900
SAMPLES = int(argv[3]) if len(argv) > 3 else 64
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
scene.render.film_transparent = True
scene.cycles.film_transparent_glass = False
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

def add_bump(m, kind="noise", scale=180.0, strength=0.35, stripes=0):
    nt = m.node_tree
    p = nt.nodes["Principled BSDF"]
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = strength
    if kind == "noise":
        tex = nt.nodes.new("ShaderNodeTexNoise")
        tex.inputs["Scale"].default_value = scale
        tex.inputs["Detail"].default_value = 6
        nt.links.new(tex.outputs["Fac"], bump.inputs["Height"])
    else:  # knurl: stripes around the lens axis (object Y), from the angle in the XZ plane
        tc = nt.nodes.new("ShaderNodeTexCoord")
        sep = nt.nodes.new("ShaderNodeSeparateXYZ")
        nt.links.new(tc.outputs["Object"], sep.inputs[0])
        at = nt.nodes.new("ShaderNodeMath"); at.operation = "ARCTAN2"
        nt.links.new(sep.outputs["Z"], at.inputs[0]); nt.links.new(sep.outputs["X"], at.inputs[1])
        mul = nt.nodes.new("ShaderNodeMath"); mul.operation = "MULTIPLY"; mul.inputs[1].default_value = stripes
        nt.links.new(at.outputs[0], mul.inputs[0])
        sn = nt.nodes.new("ShaderNodeMath"); sn.operation = "SINE"
        nt.links.new(mul.outputs[0], sn.inputs[0])
        nt.links.new(sn.outputs[0], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], p.inputs["Normal"])
    return m

M = {}
M["leather"] = add_bump(mat("leather", (0.012, 0.012, 0.013), 0, 0.5, **{"Coat Weight": 0.15, "Coat Roughness": 0.4}), "noise", 70, 0.6)
M["paint"] = mat("paint", (0.012, 0.012, 0.014), 0.0, 0.3, **{"Coat Weight": 1.0, "Coat Roughness": 0.06})
M["chrome"] = mat("chrome", (0.86, 0.86, 0.86), 1.0, 0.16)
M["satin"] = mat("satin", (0.72, 0.72, 0.72), 1.0, 0.34, **{"Anisotropic": 0.6})
M["brass"] = mat("brass", (0.80, 0.60, 0.30), 1.0, 0.28)
M["knurl"] = add_bump(mat("knurl", (0.03, 0.03, 0.032), 0.3, 0.38), "knurl", strength=0.25, stripes=90)
M["knurl_chrome"] = add_bump(mat("knurl_chrome", (0.8, 0.8, 0.8), 1.0, 0.22), "knurl", strength=0.2, stripes=70)
M["glass"] = mat("glass", (0.96, 0.98, 1.0), 0.0, 0.0, **{"Transmission Weight": 1.0, "IOR": 1.52,
                                                         "Thin Film Thickness": 380.0, "Thin Film IOR": 1.38})
M["iris"] = mat("iris", (0.012, 0.012, 0.014), 0.2, 0.45)
M["sensor"] = mat("sensor", (0.02, 0.03, 0.05), 0.6, 0.12, **{"Thin Film Thickness": 520.0, "Thin Film IOR": 1.6})
M["gold"] = mat("gold", (0.93, 0.72, 0.36), 1.0, 0.22)
M["pcb"] = mat("pcb", (0.02, 0.06, 0.04), 0.0, 0.5)
M["window"] = mat("window", (0.2, 0.22, 0.25), 0.0, 0.02, **{"Transmission Weight": 0.6, "IOR": 1.5,
                                                            "Thin Film Thickness": 300.0, "Thin Film IOR": 1.4})

# ---------------------------------------------------------------- geometry helpers
PARTS = {}  # part name -> list of objects

def put(part, obj, material):
    obj.data.materials.clear()
    obj.data.materials.append(material)
    PARTS.setdefault(part, []).append(obj)
    try:
        bpy.ops.object.select_all(action="DESELECT")
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.shade_smooth_by_angle(angle=math.radians(35))
    except Exception:
        for poly in obj.data.polygons:
            poly.use_smooth = True
    return obj

def rounded_box(name, sx, sy, sz, loc, r_vert, r_small=0.08, seg=16):
    """A box whose vertical edges are rounded with radius r_vert (the camera's rounded ends)."""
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

def ring(name, r_out, r_in, length, y0, x=0.0, z=0.0, verts=128, bevel=0.03):
    """A tube along the lens axis, from y0 forward (toward -Y) by length."""
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    if r_in <= 0:
        bmesh.ops.create_cone(bm, cap_ends=True, segments=verts, radius1=r_out, radius2=r_out, depth=length)
    else:
        outer = bmesh.ops.create_circle(bm, cap_ends=False, segments=verts, radius=r_out)["verts"]
        inner = bmesh.ops.create_circle(bm, cap_ends=False, segments=verts, radius=r_in)["verts"]
        # bridge into an annulus, then extrude
        edges_o = list({e for v in outer for e in v.link_edges})
        edges_i = list({e for v in inner for e in v.link_edges})
        bmesh.ops.bridge_loops(bm, edges=edges_o + edges_i)
        faces = list(bm.faces)
        ext = bmesh.ops.extrude_face_region(bm, geom=faces)
        moved = [g for g in ext["geom"] if isinstance(g, bmesh.types.BMVert)]
        bmesh.ops.translate(bm, vec=Vector((0, 0, length)), verts=moved)
        bmesh.ops.translate(bm, vec=Vector((0, 0, -length / 2)), verts=bm.verts)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if bevel > 0:
        sharp = [e for e in bm.edges if e.calc_face_angle(0) > math.radians(60)]
        bmesh.ops.bevel(bm, geom=sharp, offset=bevel, segments=2, affect="EDGES", clamp_overlap=True)
    bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    ob.rotation_euler = (math.radians(90), 0, 0)  # cylinder axis Z -> Y
    ob.location = (x, y0 - length / 2, z)
    return ob

def lens_element(name, r, thick, y, x=0.0, z=0.0):
    """A biconvex glass element: a sphere squashed along the axis."""
    bpy.ops.mesh.primitive_uv_sphere_add(segments=96, ring_count=48, radius=1.0)
    ob = bpy.context.active_object
    ob.name = name
    ob.scale = (r, thick / 2, r)
    ob.location = (x, y, z)
    bpy.ops.object.transform_apply(scale=True)
    return ob

def disc(name, r, thick, y, x=0.0, z=0.0, verts=128):
    return ring(name, r, 0, thick, y + thick / 2, x, z, verts, bevel=0.0)

# ---------------------------------------------------------------- the camera
W, D = 13.8, 3.2          # body width (X), depth (Y)
ZB0, ZB1 = -3.6, 2.3      # leather body from bottom plate to top plate
LX, LZ = 1.1, -0.5        # lens axis position on the front face
FRONT = -D / 2

# Body: bottom plate (satin) + leather core
put("body", rounded_box("bottom", W, D, 0.5, (0, 0, ZB0 - 0.25), 1.45), M["satin"])
put("body", rounded_box("core", W - 0.06, D - 0.06, ZB1 - ZB0, (0, 0, (ZB0 + ZB1) / 2), 1.42, 0.03), M["leather"])
# Strap lugs
for sx in (-1, 1):
    put("body", ring(f"lug{sx}", 0.28, 0, 0.5, 0.25, x=sx * (W / 2 + 0.05), z=1.6, verts=32), M["satin"])

# Top plate: black paint with satin dials, brass shutter button, viewfinder windows
TP = 1.5
put("top", rounded_box("topplate", W, D, TP, (0, 0, ZB1 + TP / 2), 1.45, 0.12), M["paint"])
put("top", ring("dial_speed", 1.05, 0, 0.55, 0, x=3.9, z=0), M["knurl_chrome"])
PARTS["top"][-1].rotation_euler = (0, 0, 0); PARTS["top"][-1].location = (3.9, 0.15, ZB1 + TP + 0.27)
put("top", ring("dial_speed_top", 0.85, 0, 0.12, 0, x=3.9, z=0), M["paint"])
PARTS["top"][-1].rotation_euler = (0, 0, 0); PARTS["top"][-1].location = (3.9, 0.15, ZB1 + TP + 0.6)
put("top", ring("button", 0.3, 0, 0.35, 0), M["brass"])
PARTS["top"][-1].rotation_euler = (0, 0, 0); PARTS["top"][-1].location = (5.5, -0.45, ZB1 + TP + 0.17)
put("top", ring("rewind", 1.0, 0, 0.7, 0), M["knurl_chrome"])
PARTS["top"][-1].rotation_euler = (0, 0, 0); PARTS["top"][-1].location = (-4.6, 0.15, ZB1 + TP + 0.35)
put("top", rounded_box("shoe", 2.2, 1.9, 0.22, (-0.4, 0.15, ZB1 + TP + 0.11), 0.1, 0.03, 4), M["satin"])
for nm, x, w in (("rf_window", -5.1, 1.5), ("vf_window", -1.6, 2.3), ("fl_window", 1.4, 1.2)):
    put("top", rounded_box(nm + "_frame", w + 0.24, 0.12, 1.0, (x, FRONT - 0.04, ZB1 + TP / 2 - 0.05), 0.12, 0.02, 4), M["chrome"])
    put("top", rounded_box(nm, w, 0.16, 0.76, (x, FRONT - 0.07, ZB1 + TP / 2 - 0.05), 0.1, 0.0, 4), M["window"])

# Sensor: dark glass with a sheen, in a gold frame, on a small board, behind the lens axis
put("sensor", rounded_box("pcb", 5.2, 0.12, 4.0, (LX, 1.0, LZ), 0.15, 0.02, 4), M["pcb"])
put("sensor", rounded_box("sensor_frame", 4.2, 0.14, 3.0, (LX, 0.92, LZ), 0.08, 0.02, 4), M["gold"])
put("sensor", rounded_box("sensor_die", 3.6, 0.1, 2.4, (LX, 0.84, LZ), 0.03, 0.0, 4), M["sensor"])

# Lens, back to front along -Y
y = FRONT
put("mount", ring("mount", 2.65, 2.0, 0.42, y, LX, LZ), M["chrome"]); y -= 0.42
put("mount", ring("mount_index", 0.12, 0, 0.1, y + 0.21, LX, LZ + 2.45, verts=24), M["brass"])
put("rear_glass", lens_element("rear_element", 1.45, 0.55, FRONT - 0.3, LX, LZ), M["glass"])
put("aperture_ring", ring("aperture_ring", 2.42, 1.95, 0.9, y, LX, LZ), M["knurl"]); y -= 0.9
put("aperture_ring", ring("aperture_band", 2.46, 2.38, 0.08, y + 0.6, LX, LZ), M["brass"])
iris_y = y + 0.45
iris = disc("iris", 1.9, 0.06, iris_y - 0.03, LX, LZ)
hole = ring("iris_hole", 0.62, 0, 0.4, iris_y + 0.2, LX, LZ, verts=7, bevel=0.0)
bm_mod = iris.modifiers.new("hole", "BOOLEAN"); bm_mod.object = hole; bm_mod.operation = "DIFFERENCE"
bpy.context.view_layer.objects.active = iris
bpy.ops.object.modifier_apply(modifier="hole")
bpy.data.objects.remove(hole)
put("iris", iris, M["iris"])
put("iris", ring("iris_rim", 1.96, 1.80, 0.12, iris_y + 0.03, LX, LZ), M["satin"])
put("focus_ring", ring("focus_ring", 2.55, 1.95, 1.05, y, LX, LZ), M["knurl_chrome"]); y -= 1.05
put("focus_ring", ring("focus_tab", 0.35, 0, 0.5, y + 0.55, LX, LZ - 2.75, verts=32), M["paint"])
put("mid_glass", lens_element("mid_element", 1.6, 0.5, y + 0.45, LX, LZ), M["glass"])
put("front_barrel", ring("front_barrel", 2.3, 1.85, 0.85, y, LX, LZ), M["paint"]); y -= 0.85
put("front_barrel", ring("front_trim", 2.34, 1.78, 0.14, y + 0.14, LX, LZ), M["chrome"])
put("front_glass", lens_element("front_element", 1.8, 0.7, y + 0.2, LX, LZ), M["glass"])

# Explode vectors (cm). The lens comes out along its axis, the top plate lifts, the sensor slides back.
EXPLODE = {
    "body": (0, 0, 0),
    "top": (0, 0, 5.0),
    "sensor": (0, 3.0, -10.0),
    "mount": (0, -3.0, 0),
    "rear_glass": (0, -5.6, 0),
    "aperture_ring": (0, -8.2, 0),
    "iris": (0, -10.8, 0),
    "focus_ring": (0, -13.4, 0),
    "mid_glass": (0, -16.0, 0),
    "front_barrel": (0, -18.6, 0),
    "front_glass": (0, -21.4, 0),
}

# ---------------------------------------------------------------- camera and lights
cam_data = bpy.data.cameras.new("cam")
cam_data.type = "ORTHO"
cam = bpy.data.objects.new("cam", cam_data)
scene.collection.objects.link(cam)
scene.camera = cam
target = Vector((1.5, -8.0, 0.8))   # aim between the assembled body and the spread-out lens
view_dir = Vector((-0.78, -1.0, 0.62)).normalized()
cam.location = target + view_dir * 80
cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
cam_data.ortho_scale = 33.0
cam_data.clip_end = 300

def area(name, loc, power, size, color=(1, 1, 1)):
    l = bpy.data.lights.new(name, "AREA")
    l.energy = power; l.size = size; l.color = color
    o = bpy.data.objects.new(name, l)
    scene.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (Vector((0, -6, 0)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    return o

# Studio: a dark room, two big softboxes that draw long gradient highlights on the black body and the
# metal, and a strip light behind for the rim. Softboxes are emissive planes, unseen by the camera.
def softbox(name, loc, size, strength, aim=(0, -6, 0)):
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

softbox("box_key", (-34, -30, 34), (26, 34), 9.0)
softbox("box_top", (6, -10, 52), (40, 18), 5.0)
softbox("box_fill", (40, -26, 4), (14, 30), 2.2)
softbox("strip_rim", (14, 40, 22), (6, 40), 12.0)

# ---------------------------------------------------------------- render modes
def move_parts(k):
    for part, objs in PARTS.items():
        v = Vector(EXPLODE[part]) * k
        for o in objs:
            if "base" not in o:
                o["base"] = list(o.location)
            o.location = Vector(o["base"]) + v

def render(path):
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)

if MODE == "still":
    move_parts(0.0)
    render(f"{OUT}/still.png")
elif MODE == "both":
    move_parts(0.0)
    render(f"{OUT}/still.png")
    move_parts(1.0)
    render(f"{OUT}/exploded.png")
elif MODE == "exploded":
    move_parts(float(argv[4]) if len(argv) > 4 else 1.0)
    render(f"{OUT}/exploded.png")
elif MODE == "layers":
    from bpy_extras.object_utils import world_to_camera_view
    move_parts(0.0)
    meta = {"res": RES, "parts": []}
    # depth: each part's centre (at half explode) along the view direction, farthest first
    order = []
    for part, objs in PARTS.items():
        c = sum((Vector(o["base"]) for o in objs), Vector()) / len(objs) + Vector(EXPLODE[part]) * 0.5
        order.append((c.dot(view_dir), part))
    order.sort()  # farthest first
    for _, part in order:
        for p2, objs in PARTS.items():
            for o in objs:
                o.hide_render = p2 != part
        render(f"{OUT}/layer_{part}.png")
        a = world_to_camera_view(scene, cam, Vector((0, 0, 0)))
        b = world_to_camera_view(scene, cam, Vector(EXPLODE[part]))
        meta["parts"].append({"name": part, "dx": (b.x - a.x) * RES, "dy": -(b.y - a.y) * RES})
    for objs in PARTS.values():
        for o in objs:
            o.hide_render = False
    # the iris centre on screen, assembled and exploded, for the portrait reveal
    ic = Vector((LX, iris_y, LZ))
    for k, key in ((0.0, "iris_assembled"), (1.0, "iris_exploded")):
        s = world_to_camera_view(scene, cam, ic + Vector(EXPLODE["iris"]) * k)
        meta[key] = [s.x * RES, (1 - s.y) * RES]
    json.dump(meta, open(f"{OUT}/layers.json", "w"), indent=1)
print("done", MODE)
