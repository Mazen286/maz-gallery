"""Pack the espresso pull's rendered layers for the About page, and write how each one moves as you scroll.

python3 -I espresso_pull_pack.py <layersdir> <outdir> <layout.ts>
CAFE=1 packs the café post's scene instead (rendered with CAFE=1): the tatreez cloth is the bottom layer,
the pour runs over the whole scene (done by 0.9, then the full cup holds), and two flat pictures of the
whole set are saved for before the layers take over: still_start (the empty cup) and still_end (the full
one), cropped to the frame the page fits to the column.

Each layer is cropped to its bounds and saved as WebP. Then, for the scene's progress p (0 when the
picture pins, 1 when it lets go; the shot is pulled by 0.55, as the camera comes apart by then), each
moving layer gets a track: stops [p, y offset, scale, opacity], straight lines between them, the same
numbers the browser's scroll-driven keyframes and the page's fallback script both use.
  - Each stream is in its own window, whose bottom edge is where that stream meets the coffee: the
    window rises with the coffee and its contents move down by as much, so the stream stays put and is
    cut off at the surface. Inside it, the running stream slides down out of the spout when the shot
    starts; near the end it fades, showing its thin last moments underneath, which then fall away.
  - The coffee's surface is drawn once, full; it is moved and scaled to each level as the cup fills
    (orthographic view, so a level surface at any height is the same ellipse, smaller and lower). The
    dark first coffee lies over the crema and fades as the crema comes up.
Writes check_track.jpg (the stack at moments of the pull, on the page's colour) and check_full.jpg
(the stack beside a full render of the same moment) next to the layers.
"""
import sys, json, os, math
from PIL import Image

src, out, ts_path = sys.argv[1], sys.argv[2], sys.argv[3]
os.makedirs(out, exist_ok=True)
meta = json.load(open(f"{src}/layers.json"))
RES = meta["res"]
PX = meta["px_per_cm"]
PAPER = (248, 246, 241, 255)

# ---------------------------------------------------------------- crop and save
total = 0
boxes = {}
QUALITY = {"cloth": 70}  # the cloth is a big, finely woven background: it can take more compression
if os.environ.get("CAFE") == "1":
    QUALITY.update({"cup": 80, "cup_front": 80, "machine": 80})
# How much smaller than the render each file is saved (the page draws each at its box's size, so a file
# can have fewer pixels than its box). The café scene is shown smaller than About's: a phone column needs
# about 1.2 file pixels per scene unit, a computer's about 1.7; the render has 2, the files about 1.45.
SCALE = {"cloth": 0.55} if os.environ.get("CAFE") == "1" else {}
SCALE_REST = 0.72 if os.environ.get("CAFE") == "1" else 1.0

def pack(name, bbox=None):
    global total
    im = Image.open(f"{src}/layer_{name}.png").convert("RGBA")
    x0, y0, x1, y1 = bbox or im.getbbox()
    pad = 2
    x0, y0 = max(0, x0 - pad), max(0, y0 - pad)
    x1, y1 = min(im.width, x1 + pad), min(im.height, y1 + pad)
    p = f"{out}/{name}.webp"
    crop = im.crop((x0, y0, x1, y1))
    f = SCALE.get(name, SCALE_REST)
    if f != 1.0:
        crop = crop.resize((max(1, round(crop.width * f)), max(1, round(crop.height * f))), Image.LANCZOS)
    crop.save(p, quality=QUALITY.get(name, 86), alpha_quality=90, method=6)
    total += os.path.getsize(p)
    boxes[name] = (x0, y0, x1 - x0, y1 - y0)
    return boxes[name]

CAFE = os.environ.get("CAFE") == "1"
for n in (["cloth"] if CAFE else []) + ["cup", "stream", "stream_thin", "cup_front", "machine"]:
    pack(n)
# the two surfaces share one box, so they move and scale as one
b1 = Image.open(f"{src}/layer_crema.png").getbbox()
b2 = Image.open(f"{src}/layer_crema_early.png").getbbox()
both = (min(b1[0], b2[0]), min(b1[1], b2[1]), max(b1[2], b2[2]), max(b1[3], b2[3]))
pack("crema", both)
pack("crema_early", both)
print("total KB", total // 1024)

# ---------------------------------------------------------------- the pull's timing (shares of p)
SLIDE = (0.04, 0.12)   # the running streams come down out of the spouts to the cup's floor
FILL = (0.10, 0.46)    # the cup fills
EARLY = (0.28, 0.44)   # the dark first coffee gives way to crema
THIN = (0.43, 0.48)    # the streams thin to their last moments
TAIL = (0.48, 0.55)    # and fall away from the spouts
if CAFE:
    # the café post's scene is only the pour: the same timing, stretched to end at 0.9 of its scroll room
    K = 0.9 / TAIL[1]
    SLIDE, FILL, EARLY, THIN, TAIL = [tuple(v * K for v in t) for t in (SLIDE, FILL, EARLY, THIN, TAIL)]

def span(p, ab):
    a, b = ab
    return min(1.0, max(0.0, (p - a) / (b - a)))

def lerp_table(x, xs, ys):
    if x <= xs[0]:
        return ys[0]
    for (x0, y0), (x1, y1) in zip(zip(xs, ys), zip(xs[1:], ys[1:])):
        if x <= x1:
            return y0 + (y1 - y0) * (x - x0) / (x1 - x0) if x1 > x0 else y1
    return ys[-1]

levels = [f for f, _ in meta["levels"]]
ell = [e for _, e in meta["levels"]]
vols = meta["volume"]

def level(p):
    """How full the cup is (share of its height, floor to full) at p: the coffee pours at a steady rate,
    easing in and out, so the level climbs fast while the cup is narrow and slows as it widens."""
    u = span(p, FILL)
    v = 0.5 * u + 0.5 * (1 - math.cos(math.pi * u)) / 2
    return lerp_table(v, vols, levels)

def surface(f):
    return [lerp_table(f, levels, [e[i] for e in ell]) for i in range(4)]

FULL = surface(1.0)

# ---------------------------------------------------------------- layout and tracks (render pixels)
def box(name, dx=0, dy=0):
    x, y, w, h = boxes[name]
    return {"name": name, "x": x - dx, "y": y - dy, "w": w, "h": h}

def track(fn, ps):
    """Sample fn(p) -> (y, scale, opacity) at ps and drop the stops that lie on a straight line."""
    pts = [(p, *fn(p)) for p in ps]
    keep = [pts[0]]
    for i in range(1, len(pts) - 1):
        a, b, c = keep[-1], pts[i], pts[i + 1]
        t = (b[0] - a[0]) / (c[0] - a[0])
        if any(abs(a[k] + (c[k] - a[k]) * t - b[k]) > tol for k, tol in ((1, 0.25), (2, 0.0005), (3, 0.002))):
            keep.append(b)
    keep.append(pts[-1])
    return keep

PS = sorted(set([0.0, 1.0] + [round(i / 400, 4) for i in range(0, 401 if CAFE else 241)]))

layers = ([box("cloth")] if CAFE else []) + [box("cup")]
cx, cy = boxes["crema"][0], boxes["crema"][1]
def crema_fn(early):
    def fn(p):
        e = surface(level(p))
        o = 1.0 if p >= 0.115 else (0.0 if p <= 0.105 else (p - 0.105) / 0.01)
        if early:
            o *= 1 - span(p, EARLY)
        return (e[1] - FULL[1], e[2] / FULL[2], o)
    return fn
for name, early in (("crema", False), ("crema_early", True)):
    l = box(name)
    l["origin"] = [FULL[0] - boxes[name][0], FULL[1] - boxes[name][1]]
    l["track"] = track(crema_fn(early), PS)
    layers.append(l)

sx_, sy_, sw_, sh_ = boxes["stream"]
tx_, ty_, tw_, th_ = boxes["stream_thin"]
mid = (meta["streams"][0]["x"] + meta["streams"][1]["x"]) / 2
for i, st in enumerate(sorted(meta["streams"], key=lambda s: s["x"])):
    left = min(sx_, tx_) if i == 0 else mid
    right = mid if i == 0 else max(sx_ + sw_, tx_ + tw_)
    top = st["spout"][1]
    land = st["land"]
    bottom = land[0]
    win = {"name": "pour_l" if i == 0 else "pour_r", "x": left, "y": top, "w": right - left, "h": bottom - top}
    lift = lambda p, land=land: lerp_table(level(p), levels, land) - land[0]
    win["track"] = track(lambda p: (lift(p), 1.0, 1.0), PS)
    run_len = st["run_end"] - top
    run = box("stream", left, top)
    run["track"] = track(lambda p: (-lift(p) - run_len * (1 - span(p, SLIDE) ** 1.7), 1.0, 1 - span(p, THIN)), PS)
    thin = box("stream_thin", left, top)
    # The last of the shot fades where it is, still hanging from the spouts, as the flow stops. (It used to
    # fall away; scrolling stopped there froze two bent strands in mid-air, which Maz called an odd frame.)
    thin["track"] = track(lambda p: (-lift(p), 1.0, 0.0 if p < THIN[0] - 0.02 else 1.0 - span(p, TAIL)), PS)
    win["children"] = [thin, run]
    layers.append(win)
layers += [box("cup_front"), box("machine")]

# the whole set at rest, and the framing while the shot pulls: a gentle push-in (PUSH times closer) on
# the whole set, a little low so the cup is nearer the middle, with nothing cut off at the edges
STATIC = (["cloth"] if CAFE else []) + ["cup", "machine"]
xs = [boxes[n][0] for n in STATIC] + [boxes[n][0] + boxes[n][2] for n in STATIC]
ys = [boxes[n][1] for n in STATIC] + [boxes[n][1] + boxes[n][3] for n in STATIC]
assembled = {"x": min(xs), "y": min(ys), "w": max(xs) - min(xs), "h": max(ys) - min(ys)}
spout_y = min(s["spout"][1] for s in meta["streams"])
saucer_y = boxes["cup"][1] + boxes["cup"][3]
PUSH = 1.3
fh = max(assembled["w"], assembled["h"]) * 0.94 / (0.78 * PUSH)  # the page frames focus at 0.94, the set at 0.78
acx, acy = assembled["x"] + assembled["w"] / 2, assembled["y"] + assembled["h"] / 2
focus = {"x": acx - fh / 2, "y": acy + 0.06 * assembled["h"] - fh / 2, "w": fh, "h": fh}
print("push-in during the pour x%.2f" % ((0.94 / max(focus["w"], focus["h"])) / (0.78 / max(assembled["w"], assembled["h"]))))

# the café scene's frame: the whole set with a little room round it, which the page fits to the column
M_ = 0.03 * max(assembled["w"], assembled["h"])
frame = {"x": assembled["x"] - M_, "y": assembled["y"] - M_, "w": assembled["w"] + 2 * M_, "h": assembled["h"] + 2 * M_}
layout = {"size": RES, "reveal": FULL, "assembled": assembled, "focus": focus, "frame": frame, "layers": layers}
json.dump(layout, open(f"{out}/layout.json", "w"), indent=1)

# ---------------------------------------------------------------- check: stack the layers as the page does
def at(tr, p):
    for a, b in zip(tr, tr[1:]):
        if p <= b[0]:
            t = 0 if b[0] == a[0] else max(0.0, (p - a[0]) / (b[0] - a[0]))
            return [a[k] + (b[k] - a[k]) * t for k in (1, 2, 3)]
    return list(tr[-1][1:])

def draw(canvas, l, ox=0, oy=0, file=None):
    y, s, o = at(l["track"], P) if "track" in l else (0, 1, 1)
    if o <= 0:
        return
    if "children" in l:
        win = Image.new("RGBA", (int(round(l["w"])), int(round(l["h"]))), (0, 0, 0, 0))
        for c in l["children"]:
            draw(win, c)
        canvas.alpha_composite(win, (int(round(ox + l["x"])), int(round(oy + l["y"] + y))))
        return
    im = Image.open(f"{out}/{l['name']}.webp").convert("RGBA")
    if im.size != (round(l["w"]), round(l["h"])):  # a file saved smaller than its box is drawn at the box's size
        im = im.resize((round(l["w"]), round(l["h"])), Image.LANCZOS)
    x0, y0 = ox + l["x"], oy + l["y"] + y
    if s != 1:
        gx, gy = l["origin"]
        im = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
        x0, y0 = x0 + gx - gx * s, y0 + gy - gy * s
    if o < 1:
        a = im.getchannel("A").point(lambda v: int(v * o)); im.putalpha(a)
    tmp = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    tmp.paste(im, (int(round(x0)), int(round(y0))), im)
    canvas.alpha_composite(tmp)

def stack(p):
    global P
    P = p
    c = Image.new("RGBA", (RES, RES), PAPER)
    for l in layers:
        draw(c, l)
    return c

A = assembled
crop = (int(A["x"]) - 20, int(A["y"]) - 20, int(A["x"] + A["w"]) + 20, int(A["y"] + A["h"]) + 20)
moments = [0.0, 0.07, 0.1, 0.13, 0.2, 0.3, 0.38, 0.44, 0.47, 0.5, 0.53, 0.56]
if CAFE:
    moments = [round(m * K, 3) for m in moments]
tiles = [stack(p).crop(crop).convert("RGB") for p in moments]
tw, th = tiles[0].size
k = 360 / th
strip = Image.new("RGB", (int(tw * k) * 6, 360 * 2), (255, 255, 255))
for i, t in enumerate(tiles):
    strip.paste(t.resize((int(tw * k), 360), Image.LANCZOS), ((i % 6) * int(tw * k), (i // 6) * 360))
strip.save(f"{src}/check_track.jpg", quality=88)
if os.path.exists(f"{src}/still.png"):
    ref = Image.new("RGBA", (RES, RES), PAPER); ref.alpha_composite(Image.open(f"{src}/still.png").convert("RGBA"))
    # the full render has the cup full and the streams running: the stack just before they thin
    a = stack(THIN[0]).crop(crop).convert("RGB"); b = ref.crop(crop).convert("RGB")
    pair = Image.new("RGB", (a.width * 2, a.height)); pair.paste(a, (0, 0)); pair.paste(b, (a.width, 0))
    pair.resize((pair.width // 2, pair.height // 2)).save(f"{src}/check_full.jpg", quality=90)

if CAFE:
    # the flat pictures shown before the layers take over: the empty cup (for visitors who will see the
    # pour) and the full one (for everyone else), on the page's own paper colour (so they need no
    # transparency), cropped to the frame
    fx0, fy0 = int(round(frame["x"])), int(round(frame["y"]))
    fbox = (fx0, fy0, fx0 + int(round(frame["w"])), fy0 + int(round(frame["h"])))
    def flat(p):
        global P
        P = p
        c = Image.new("RGBA", (RES, RES), PAPER)
        for l in layers:
            draw(c, l)
        return c.crop(fbox).convert("RGB")
    # The empty cup is the post's first picture for most visitors and is on screen only until the layers
    # are in, so it is kept as light as the card it replaces (22 KB): smaller, and softened a touch, which
    # costs nothing at the column's size but saves the cloth's fine weave from eating the bytes. The full
    # cup stays for good for visitors without motion, so it keeps more of its detail.
    from PIL import ImageFilter
    for name, p, w, soft, q in (("still_start", 0.0, 860, 0.8, 64), ("still_end", 1.0, 1040, 0.6, 68)):
        im = flat(p)
        im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).filter(ImageFilter.GaussianBlur(soft))
        path = f"{out}/{name}.webp"
        im.save(path, quality=q, method=6)
        print(name, os.path.getsize(path) // 1024, "KB", im.size)

# ---------------------------------------------------------------- the page's layout, in its 1200 frame
def half(v):
    return round(v / 2, 1)
def half_layer(l):
    o = {"name": l["name"], "x": half(l["x"]), "y": half(l["y"]), "w": half(l["w"]), "h": half(l["h"])}
    if "origin" in l:
        o["origin"] = [half(v) for v in l["origin"]]
    if "track" in l:
        o["track"] = [[round(p, 4), half(y), round(s, 4), round(op, 3)] for p, y, s, op in l["track"]]
    if "children" in l:
        o["children"] = [half_layer(c) for c in l["children"]]
    return o
def compact(text):
    """Lists of numbers on one line each (a track's stops, a box's corner), the rest indented."""
    import re
    return re.sub(r"\[\s*(-?[\d.]+(?:,\s*-?[\d.]+)*)\s*\]", lambda m: "[" + ", ".join(m.group(1).split()).replace(",,", ",") + "]", text)
ts = {"size": RES // 2, "reveal": [half(v) for v in FULL],
      "assembled": {k: half(v) for k, v in assembled.items()}, "focus": {k: half(v) for k, v in focus.items()},
      "frame": {k: half(v) for k, v in frame.items()},
      "layers": [half_layer(l) for l in layers]}
HEAD_CAFE = """// The café post's espresso pour (src/components/blog/cafe-pour.tsx): where each rendered layer sits in the
// render's own frame (a 1200 square; the files are drawn at twice that) and how it moves as you scroll.
// Written by scripts/scroll-moments/espresso_pull_pack.py (CAFE=1) from the Blender scene
// (espresso_pull.py, CAFE=1); see there. A track's stops are [progress, y offset, scale, opacity],
// straight lines between them; progress is the scene's, 0 when it pins and 1 when it lets go, and the
// pour is done by 0.9. A layer with children is a window that clips them (each stream, cut off where it
// meets the coffee). origin is the point a layer scales about (the coffee's surface, about its centre).
// frame is the box the page fits to the column, the same box the two flat pictures are cropped to.
export const CAFE_POUR = """
open(ts_path, "w").write(HEAD_CAFE + compact(json.dumps(ts, indent=1)) + " as const\n" if CAFE else
"""// The espresso pull, as the About page stacks it: where each rendered layer sits in the render's own
// frame (a 1200 square; the files are drawn at twice that) and how it moves as you scroll. Written by
// scripts/scroll-moments/espresso_pull_pack.py from the Blender scene (espresso_pull.py); see there.
// A track's stops are [progress, y offset, scale, opacity], straight lines between them; progress is the
// scene's, 0 when the picture pins and 1 when it lets go. A layer with children is a window that clips
// them (each stream, cut off where it meets the coffee). origin is the point a layer scales about (the
// coffee's surface, about its centre). reveal is the full cup's surface on screen (centre x, y,
// half-width, half-height), the opening the portrait comes out of; focus frames the pour.
export const PULL = """ + compact(json.dumps(ts, indent=1)) + " as const\n")
print("layers", len(layers), "ts", ts_path)
