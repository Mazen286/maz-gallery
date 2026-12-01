"""Crop each rendered part to its bounds, save as WebP, write the layout the page reads.
python3 -I pack_layers.py <layersdir> <outdir>"""
import sys, json, os
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
meta = json.load(open(f"{src}/layers.json"))
off = {p["name"]: (p["dx"], p["dy"]) for p in meta["parts"]}
ORDER = ["sensor", "body", "top", "mount", "rear_glass", "aperture_ring", "iris", "focus_ring", "mid_glass", "front_barrel", "front_glass"]
layout = {"size": meta["res"], "iris": [meta["iris_assembled"], meta["iris_exploded"]], "layers": []}
total = 0
def pack(name, path):
    global total
    im = Image.open(path).convert("RGBA")
    x0, y0, x1, y1 = im.getbbox()
    pad = 2
    x0, y0 = max(0, x0 - pad), max(0, y0 - pad)
    x1, y1 = min(im.width, x1 + pad), min(im.height, y1 + pad)
    crop = im.crop((x0, y0, x1, y1))
    p = f"{out}/{name}.webp"
    crop.save(p, quality=86, alpha_quality=90, method=6)
    total += os.path.getsize(p)
    return {"name": name, "x": x0, "y": y0, "w": x1 - x0, "h": y1 - y0}
still = pack("assembled", f"{src}/still.png")
layout["assembled"] = still
for n in ORDER:
    e = pack(n, f"{src}/layer_{n}.png")
    e["dx"], e["dy"] = round(off[n][0], 1), round(off[n][1], 1)
    layout["layers"].append(e)
json.dump(layout, open(f"{out}/layout.json", "w"), indent=1)
print("total KB", total // 1024)
for f in sorted(os.listdir(out)):
    print(f, os.path.getsize(f"{out}/{f}") // 1024)
# check composites at e=0 and e=1 against the full renders
for k, ref in ((0.0, "still.png"), (1.0, "exploded.png")):
    S = layout["size"]
    canvas = Image.new("RGBA", (S, S), (248, 246, 241, 255))
    for e in layout["layers"]:
        im = Image.open(f"{out}/{e['name']}.webp")
        canvas.alpha_composite(im, (int(round(e["x"] + e["dx"] * k)), int(round(e["y"] + e["dy"] * k))))
    r = Image.new("RGBA", (S, S), (248, 246, 241, 255)); r.alpha_composite(Image.open(f"{src}/{ref}").convert("RGBA"))
    pair = Image.new("RGB", (S * 2, S)); pair.paste(canvas.convert("RGB"), (0, 0)); pair.paste(r.convert("RGB"), (S, 0))
    pair.resize((S, S // 2)).save(f"{src}/check_{int(k)}.jpg", quality=88)
