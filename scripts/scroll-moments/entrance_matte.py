"""Sky matte for the Abdoun Bridge photograph (Jordan-3, Lightroom export, 6000x4000).

No AI. The photograph's pixels are never changed: this only computes an alpha
channel that says which pixels are sky (where the name may show) and which are
bridge, cables, buildings and ground (which stay in front of the name).

1. Sky zone: dark pixels connected to the top edge, after removing thin bright
   lines (cables) from the barrier so the pockets between cables join the sky.
   Capped by a hand-drawn line on the left (buildings, hillside) and by the
   deck's top edge (a straight line fitted to the fascia), because the deck's
   underside is as dark as the sky.
2. Inside the zone, a soft luminance key: sky (22/255) is fully sky, anything
   brighter than ~40 is fully foreground, so cable edges stay antialiased.

Usage: python3 -I build_matte.py <original.jpg> <outdir>
"""
import sys
import numpy as np
import cv2

src, out = sys.argv[1], sys.argv[2]
img = cv2.imread(src)
H, W = img.shape[:2]
k = W / 1500.0  # coordinates below were read at 1500x1000

L = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY).astype(np.float32)

# Deck top edge, fitted at 1500 scale on the clean span of the fascia
small = cv2.resize(img, (1500, 1000), interpolation=cv2.INTER_AREA)
Ls = cv2.cvtColor(small, cv2.COLOR_BGR2GRAY).astype(np.float32)
est = lambda x: 440 - (340 / 1100) * (x - 400)
pts = []
for x in range(540, 1212, 4):
    e = int(est(x))
    for y in range(max(0, e - 70), min(999 - 12, e + 50)):
        if (Ls[y:y + 10, x] > 34).all():
            pts.append((x, y))
            break
pts = np.array(pts, float)
m = np.ones(len(pts), bool)
for _ in range(6):
    c = np.polyfit(pts[m, 0], pts[m, 1], 1)
    r = pts[:, 1] - np.polyval(c, pts[:, 0])
    s = np.median(np.abs(r[m])) * 1.4826 + 1e-6
    m = np.abs(r) < max(2.5 * s, 2.0)
print("deck line", c, "inliers", m.sum(), "/", len(pts), "sd", float(np.std(r[m])))
np.save(f"{out}/deck_line.npy", c)

yy, xx = np.mgrid[0:H, 0:W]
floor = np.polyval(c, xx / k) * k  # deck top edge in full-res pixels
# In the lit span the fascia is bright enough for the key to find its edge, so the floor sits 6 px
# lower there; right of the lamp post the deck is barely brighter than the sky, so the floor is the line.
off = np.interp(xx / k, [0, 1240, 1290, 1500], [6, 6, 0, 0]) * k
below_deck = yy >= floor + off

cap = np.array([[0, 292], [285, 292], [300, 330], [560, 330], [580, 470], [1500, 470], [1500, 0], [0, 0]], float) * k
capm = np.zeros((H, W), np.uint8)
cv2.fillPoly(capm, [cap.astype(np.int32)], 1)
allowed = (capm > 0) & ~below_deck

bright = (L > 30).astype(np.uint8)
ker = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (int(9 * k) | 1, int(9 * k) | 1))
barrier = cv2.morphologyEx(bright, cv2.MORPH_OPEN, ker)
free = ((barrier == 0) & allowed).astype(np.uint8)
n, lab = cv2.connectedComponents(free, connectivity=4)
top = np.unique(lab[0, :])
top = top[top != 0]
zone = np.isin(lab, top).astype(np.uint8)
zone = cv2.dilate(zone, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (int(6 * k) | 1, int(6 * k) | 1)))
zone = (zone > 0) & allowed

# Soft luminance key inside the zone: 0 = sky (name shows), 1 = foreground
lo, hi = 25.0, 42.0
# Low on the left the sky turns to hazy hills only a little brighter than it; keyed pixel by pixel they
# dissolve the letters into noise, so there the key reads a softened luminance and follows the hill line.
Lsoft = cv2.GaussianBlur(L, (0, 0), 3.0 * k)
band = np.clip((yy / k - 255) / 30, 0, 1) * np.clip((600 - xx / k) / 40, 0, 1)
Lk = L * (1 - band) + Lsoft * band
t = np.clip((Lk - lo) / (hi - lo), 0, 1)
t = t * t * (3 - 2 * t)
fg = np.where(zone, t, 1.0).astype(np.float32)
# Feather the zone boundary itself by about a pixel at 1500 scale
zf = cv2.GaussianBlur(zone.astype(np.float32), (0, 0), 0.6 * k)
fg = fg * zf + (1.0 - zf)
fg = np.clip(fg, 0, 1)
fg8 = (fg * 255 + 0.5).astype(np.uint8)
np.save(f"{out}/fg_full.npy", fg8)
print("sky fraction", float((fg < 0.5).mean()))
