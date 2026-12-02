// Makes every picture's sizes once, ahead of time, as files under public/i/.
//
// Until 2 Dec 2026 next/image asked the Worker to resize and re-encode a photograph on every single
// request, and the answer carried no Cache-Control, so nothing kept it: each photo waited 0.5 to 1.4 s
// before its first byte, every time, for everyone (Maz: "scrolling through the gallery is very slow").
// A file made here is served straight from Workers Assets in about 0.1 s and kept by browsers for a year.
//
// For each JPEG or PNG under public/images it writes AVIF and WebP at every width in WIDTHS that is
// smaller than the picture, plus the picture's own width (never larger: enlarging only adds bytes).
// Names carry a hash of the source file, so a changed picture gets new names and old ones can be kept
// forever. src/lib/image-manifest.json tells the loader (src/lib/image-loader.ts) each picture's hash and
// width. Files already made are left alone, and files no picture needs any more are removed.
//
// Usage: node scripts/build-images.mjs   (runs before every build; see package.json)
import { createHash } from "node:crypto"
import { readdir, readFile, writeFile, mkdir, rm, stat } from "node:fs/promises"
import { existsSync } from "node:fs"
import path from "node:path"
import os from "node:os"
import sharp from "sharp"

// Keep in step with deviceSizes and imageSizes in next.config.ts
export const WIDTHS = [96, 256, 384, 640, 828, 1080, 1440, 1920, 2560, 3840]
const ROOT = path.resolve(import.meta.dirname, "..")
const SRC_DIR = path.join(ROOT, "public/images")
const OUT_DIR = path.join(ROOT, "public/i")
const MANIFEST = path.join(ROOT, "src/lib/image-manifest.json")
const FORMATS = {
  // effort 3: a fifth of the time of 4 and, on these photographs, slightly smaller files
  avif: (img) => img.avif({ quality: 60, effort: 3 }),
  webp: (img) => img.webp({ quality: 82, effort: 4 }),
}

async function walk(dir) {
  const out = []
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) out.push(...(await walk(p)))
    else if (/\.(jpe?g|png)$/i.test(e.name)) out.push(p)
  }
  return out
}

const files = (await walk(SRC_DIR)).sort()
await mkdir(OUT_DIR, { recursive: true })
const manifest = {}
const wanted = new Set()
const jobs = []
for (const file of files) {
  const buf = await readFile(file)
  const hash = createHash("sha256").update(buf).digest("hex").slice(0, 10)
  const meta = await sharp(buf).metadata()
  // A phone photo can be stored sideways with a note to turn it; the browser turns it, so we must too
  const turned = (meta.orientation ?? 1) >= 5
  const width = turned ? meta.height : meta.width
  const src = "/" + path.relative(path.join(ROOT, "public"), file).split(path.sep).join("/")
  manifest[src] = [hash, width]
  const widths = [...WIDTHS.filter((w) => w < width), width]
  for (const w of widths) {
    for (const [ext, encode] of Object.entries(FORMATS)) {
      const name = `${hash}-${w}.${ext}`
      wanted.add(name)
      const out = path.join(OUT_DIR, name)
      if (existsSync(out)) continue
      jobs.push(async () => {
        await encode(sharp(buf).rotate().resize({ width: w, withoutEnlargement: true })).toFile(out)
      })
    }
  }
}

// A few at a time: sharp already uses several threads per picture
const started = Date.now()
let next = 0
const lanes = Math.max(2, Math.min(4, os.cpus().length >> 1))
await Promise.all(
  Array.from({ length: lanes }, async () => {
    while (next < jobs.length) await jobs[next++]()
  }),
)

let removed = 0
for (const name of await readdir(OUT_DIR)) {
  if (!wanted.has(name)) {
    await rm(path.join(OUT_DIR, name))
    removed++
  }
}
await writeFile(MANIFEST, JSON.stringify(manifest, null, 1) + "\n")
let bytes = 0
for (const name of wanted) bytes += (await stat(path.join(OUT_DIR, name))).size
console.log(
  `images: ${files.length} pictures, ${wanted.size} files (${(bytes / 1048576).toFixed(1)} MB), ` +
    `${jobs.length} made in ${((Date.now() - started) / 1000).toFixed(0)} s, ${removed} removed`,
)
