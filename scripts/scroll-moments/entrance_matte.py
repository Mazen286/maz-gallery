"""Sky matte for the Abdoun Bridge photograph (Jordan-3, Lightroom export, 6000x4000).

No AI. The photograph's pixels are never changed: this only computes an alpha
channel that says which pixels are sky (where the name may show) and which are
bridge, cables, buildings and ground (which stay in front of the name).

1. Sky zone, by geometry alone: everything above a hand-drawn line along the
   rooftops on the left and the far pylon's deck, and above the near deck's top
   edge (a straight line fitted to the fascia). The buildings and the deck's
   underside are as dark as the sky, so no key can find those edges.
2. Inside the zone, three soft keys, and a pixel is foreground if any says so:
   - brightness, measured against the sky around each pixel (a wide median): a
     cable or a lit blade stands well above the sky behind it, with antialiased
     edges; the glow round the far lamp only lifts the sky a little and stays sky;
   - plain brightness, for the middles of the wide lit blades;
   - warmth: the night sky is blue (red minus blue is 0 or less everywhere) and
     the concrete is warm (the masts' shadowed faces 10 to 20, the deck's edge 4
     and up), so the shadowed concrete, which is no brighter than the glowing
     sky, still stays in front.
   The far pylon's shadowed face, cool and dim, is the one shape drawn by hand.

(Until 1 Dec the zone was "dark pixels connected to the top edge". Round the far
lamp the glow breaks that into pockets, and the name came out with dark blots and
a ragged edge as it rose past the deck there; Maz's screenshot. The warmth key
does the job that step was doing, without the blots.)

Usage: python3 -I entrance_matte.py <original.jpg> <outdir>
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
# The sky's blue gives way to the concrete's warmth one pixel above the fitted line, all along the span
below_deck = yy >= floor - 1 * k

# Along the rooftops on the left, then along the far pylon's deck until the near deck's line takes over
cap = np.array([[0, 286], [100, 288], [106, 302], [150, 320], [183, 338], [186, 376], [300, 388], [300, 452],
                [445, 446], [445, 470], [1500, 470], [1500, 0], [0, 0]], float) * k
capm = np.zeros((H, W), np.uint8)
cv2.fillPoly(capm, [cap.astype(np.int32)], 1)
allowed = (capm > 0) & ~below_deck

zone = allowed

# Soft luminance key inside the zone: 0 = sky (name shows), 1 = foreground. It reads each pixel against
# the sky around it (a median 41 px wide at 1500 scale, wider than any cable), so a cable is keyed by how
# far it stands above its own patch of sky, and the glow round the far lamp, which lifts the sky only
# gently, stays sky.
bg = cv2.medianBlur(Ls.astype(np.uint8), 41).astype(np.float32)
bg = cv2.resize(cv2.GaussianBlur(bg, (0, 0), 4), (W, H), interpolation=cv2.INTER_LINEAR)
lo = np.maximum(25.0, bg + 4.0)
hi = lo + 17.0
# Far left, low, the sky turns to hazy rooftops only a little brighter than it; keyed pixel by pixel they
# dissolve into noise, so there the key reads a softened luminance. Only left of x 300, clear of the name.
Lsoft = cv2.GaussianBlur(L, (0, 0), 3.0 * k)
band = np.clip((yy / k - 255) / 30, 0, 1) * np.clip((300 - xx / k) / 20, 0, 1)
Lk = L * (1 - band) + Lsoft * band
# Inside the far lamp's glow the sensor noise is as large as the key's range, so the edge of the bloom came
# out speckled; where the sky around a pixel is lifted (the median above 38) the key reads the softened
# luminance too. The cables there are several pixels wide and far brighter, so they keep their edges.
glow = np.clip((bg - 38.0) / 8.0, 0, 1)
Lg = cv2.GaussianBlur(L, (0, 0), 0.9 * k)
Lk = Lk * (1 - glow) + Lg * glow
t = np.clip((Lk - lo) / (hi - lo), 0, 1)
t = t * t * (3 - 2 * t)
# Warmth key: red minus blue on the photograph softened by 1.5 px at 1500 scale. Sky 0 or less; concrete warm.
soft = cv2.GaussianBlur(img, (0, 0), 1.5 * k).astype(np.float32)
warm = np.clip((soft[..., 2] - soft[..., 0] - 1.5) / 4.5, 0, 1)
warm = warm * warm * (3 - 2 * warm)
# The main mast's shadowed face has a thin rim of blue light down its left edge (3 to 4 px at 1500 scale)
# and a dark groove where it meets the lit blade (2 to 3 px). Both are cool and in places hardly brighter
# than the sky, so neither key holds all of them: on the mast the warmth reaches 4 px to either side.
n = int(4 * k)
kern = np.ones((1, 2 * n + 1), np.uint8)
reach = cv2.dilate(warm, kern)
mast = (xx / k > 660) & (xx / k < 760) & (yy / k < 362)
warm = np.where(mast, reach, warm)
t = np.maximum(t, warm)
# A wide lit blade is its own neighbourhood, so the key above, which reads against the median, lets its middle
# through; anything plainly bright is foreground whatever is around it (the glowing sky tops out near 45).
flat = np.clip((Lg - 55.0) / 20.0, 0, 1)
t = np.maximum(t, flat * flat * (3 - 2 * flat))
# The far pylon's shadowed face is concrete lit blue by its own lamps: cool, and as dim as the glowing sky
# beside it, so no key holds it. Drawn by hand between its two lit edges, which the brightness key finds.
face = np.array([[339, 320], [346, 320], [358, 380], [372, 440], [374, 454], [355, 454], [354, 440], [346, 380]], float) * k
facem = np.zeros((H, W), np.uint8)
cv2.fillPoly(facem, [face.astype(np.int32)], 1)
t = np.maximum(t, cv2.GaussianBlur(facem.astype(np.float32), (0, 0), 0.5 * k))
# The street lamp between the two pylons. Its bloom is light, not a thing: keyed like the rest it came out
# as a lump with an arbitrary outline, dark at its rim, that bit into the name (Maz's screenshot, 2 Dec).
# Round the lamp the keys are these instead:
#  - thin bright things (cables, the lamp's arm) by a top-hat: the softened luminance less its own opening
#    with a disc 9 px wide at 1500 scale, wider than any cable, so the bloom's smooth slope cancels out;
#    the unlit cables, dark lines across the bloom, by the same with a closing 5 px wide (narrower than
#    the gaps between cables); and the dimmer lit cables by their blue (blue minus red 40 and up, where
#    the bloom stays under 30);
#  - the bloom itself only where it is at least as bright as the name's brass (luminance about 154), from
#    the opened luminance, so it fades in as light over the name and never as a dark ring;
#  - the lit blade to the lamp's right, plainly bright and well outside the bloom's core;
#  - warmth as before, except near the core, where the lamp's own warm white would draw a hard ring.
LX, LY = 441.0, 379.0
x0, x1, y0, y1 = [int(v * k) for v in (LX - 60, LX + 60, LY - 60, LY + 60)]
sl = np.s_[y0:y1, x0:x1]
rr = np.hypot(xx[sl] / k - LX, yy[sl] / k - LY)
ramp = lambda v, a, b: (lambda u: u * u * (3 - 2 * u))(np.clip((v - a) / (b - a), 0, 1))
Lc = Lg[sl]
disc = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (int(9 * k) | 1, int(9 * k) | 1))
opened = cv2.morphologyEx(Lc, cv2.MORPH_OPEN, disc)
thin = ramp(Lc - opened, 10.0, 28.0)
small = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (int(5 * k) | 1, int(5 * k) | 1))
unlit = ramp(cv2.morphologyEx(Lc, cv2.MORPH_CLOSE, small) - Lc, 8.0, 22.0)
blue = ramp(soft[sl][..., 0] - soft[sl][..., 2], 32.0, 45.0)
bloom = ramp(cv2.GaussianBlur(opened, (0, 0), 1.0 * k), 150.0, 215.0)
blade = ramp(Lc, 140.0, 170.0) * ramp(rr, 24.0, 30.0)
warmth = warm[sl] * ramp(rr, 28.0, 34.0)
lamp = np.maximum.reduce([thin, unlit, blue, bloom, blade, warmth])
w = 1.0 - ramp(rr, 34.0, 46.0)
t[sl] = t[sl] * (1 - w) + lamp * w
fg = np.where(zone, t, 1.0).astype(np.float32)
# Feather the zone boundary itself by about a pixel at 1500 scale
zf = cv2.GaussianBlur(zone.astype(np.float32), (0, 0), 0.6 * k)
fg = fg * zf + (1.0 - zf)
fg = np.clip(fg, 0, 1)
fg8 = (fg * 255 + 0.5).astype(np.uint8)
np.save(f"{out}/fg_full.npy", fg8)
print("sky fraction", float((fg < 0.5).mean()))
