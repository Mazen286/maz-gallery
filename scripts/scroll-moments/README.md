# Scroll moments: how the pictures were made

The photographs' pixels are never changed, and no photograph here is AI-made or AI-altered. The 3D scenes
are modelled and rendered here in Blender. One exception, by Maz's request (1 Dec 2026): the two tatreez
embroidery pictures used in the café post's scene (`tatreez/`) were made with an image generator.

## The entrance (src/components/home/hero.tsx)

- Source: Maz's own Lightroom export of Jordan-3 (the Abdoun Bridge, 6000 x 4000, Canon Rebel T7i),
  in OneDrive under `MazDrive/My Documents/Adobe/Adobe Lightroom/Lightroom Edits/Amman, Jordan/`.
- `public/images/entrance/abdoun-bridge-wide.jpg` is that file resized to 3840 px wide;
  `abdoun-bridge-tall.jpg` is the middle 44% of its width (x 28% to 72%), resized to 1980 px wide.
- `entrance_matte.py` makes the sky matte from the photograph: everything above a hand-drawn line on
  the left and a line fitted to the deck's top edge is the sky zone; inside it a pixel is foreground if
  it is brighter than the sky around it (cables, lit blades) or warm where the sky is blue (the
  concrete's shadowed faces). The far pylon's shadowed face is drawn by hand. Output alpha = foreground.
  `python3 -I entrance_matte.py <original.jpg> <outdir>`, then save the wide matte at 2400 x 1600 and the
  tall crop's matte at 990 px wide as WebP (quality 1, alpha_quality 60): `abdoun-sky-*-4.webp`.
  (Browsers keep files under `/images`, so a redrawn matte goes out under a new name: `-3` is the
  1 Dec redraw that dropped the "connected to the top edge" step, which left dark blots in the name
  where the far lamp's glow broke the sky into pockets; `-4`, 2 Dec, treats the street lamp's bloom
  as light: the name shows through the haze and only the bright ball, the cables and the lamp's arm
  stay in front. Before, the haze was cut as a solid lump with a dark rim.)

## The About camera (src/components/about/about-intro.tsx; live 1 Dec, then replaced by the pull, kept as `SCENES.camera`)

- `camera_scene.py` models a rangefinder-style camera from primitives in Blender 5.3 and renders it
  with Cycles from a fixed orthographic camera:
  `blender -b -P camera_scene.py -- layers <dir> 2400 96` (each part alone, plus layers.json) and
  `blender -b -P camera_scene.py -- both <dir> 2400 96` (the assembled and exploded full renders).
- `camera_pack_layers.py <dir> <out>` crops each part to its bounds, saves WebP, writes layout.json and
  checks that the stacked parts match the full renders. `src/components/about/camera-layout.ts` is that
  layout halved to the 1200-unit frame the page uses.

## The About espresso pull (src/components/about/about-intro.tsx; live since 1 Dec, Maz's pick)

- `espresso_pull.py` models a group head, a portafilter with two spouts, two streams of espresso and a
  black cup on its saucer from primitives in Blender 5.3, and renders them with Cycles from a fixed
  orthographic camera: `blender -b -P espresso_pull.py -- layers <dir> 2400 96` (each layer alone, plus
  layers.json with the numbers the page needs), `-- still <dir> 900 32 <level>` for a look at one moment,
  and `-- meta <dir> 2400` to rewrite only the numbers. `ONLY=stream_thin` re-renders just that layer.
- The page stacks seven pictures: the cup and saucer, the coffee's surface (crema, with the dark first
  coffee over it), the two streams (running, and their thin last moments), the half of the cup nearer
  the viewer, and the machine. The surface is drawn once, full, then moved and scaled to each level as
  the cup fills. Each stream sits in a window whose bottom edge is where it meets the coffee.
- `espresso_pull_pack.py <dir> <out> src/components/about/pull-layout.ts` crops and saves the WebPs,
  works out each layer's track over the scroll (when the streams start and stop, how fast the cup
  fills), writes the layout, and checks the stack (check_track.jpg, check_full.jpg).

## The café post's espresso pour (src/components/blog/cafe-pour.tsx)

- The same scene as the About pull, dressed for "The Café That Lives at My Kitchen Counter":
  `CAFE=1 blender -b -P espresso_pull.py -- layers <dir> 2400 96` adds a cream linen cloth edged with
  Palestinian tatreez under the saucer, and a tatreez band round the cup's outer wall and the saucer's rim
  (mapped by angle and height or radius from each object's own position, mirrored at each tile's end so
  no seam shows at the front). `CAFE=1 NOSTREAM=1 ... still <dir> 1200 48 1.0` renders a look.
- `tatreez/cloth.jpg` and `tatreez/band.jpg` (the band cropped to its stitched rows) were made with an
  image generator at Maz's request, picked by him on Review (1 Dec 2026), after a first round that read
  more Nordic than Palestinian.
- `CAFE=1 python3 -I espresso_pull_pack.py <dir> <out> src/components/blog/cafe-pour-layout.ts` packs it:
  the cloth is the bottom layer, the pour is stretched to end at 0.9 of the scene, and two flat pictures
  (`still_start`, the empty cup, and `still_end`, the full one) are saved on the page's paper colour for
  before the layers load and for visitors who don't see motion. They are served from
  `public/images/blog/cafe-pour-2/`; re-rendered pictures go into a new folder (and `DIR` in the component).

## The review copy (for Review only, never the live site)

The prototypes were shown to Maz on a separate Worker, `maz-gallery-review`, at its workers.dev address.
It was built from a copy of the branch with this config instead of `wrangler.jsonc` (no routes, no custom
domain, no email binding, no secrets), so it cannot touch maz.gallery:

```jsonc
{
  "$schema": "node_modules/wrangler/config-schema.json",
  "name": "maz-gallery-review",
  "main": ".open-next/worker.js",
  "compatibility_date": "2026-09-01",
  "compatibility_flags": ["nodejs_compat", "global_fetch_strictly_public"],
  "assets": { "directory": ".open-next/assets", "binding": "ASSETS" },
  "images": { "binding": "IMAGES" },
  "workers_dev": true,
  "preview_urls": false
}
```

`npx opennextjs-cloudflare build -c wrangler.review.jsonc`, then `node scripts/check-build-secrets.mjs`, then
`npx opennextjs-cloudflare deploy -c wrangler.review.jsonc`. Build from a clean `.next`: an old cache can
serve a stale stylesheet. Delete the Worker (`npx wrangler delete --name maz-gallery-review`) once the
prototypes are decided (done 1 Dec, after the pull went live).
