"use client"

import manifest from "./image-manifest.json"

// next/image asks this for the address of a picture at a width. Every JPEG and PNG under public/images
// has its sizes made ahead of time by scripts/build-images.mjs (public/i/<hash>-<width>.avif), so the
// answer is a plain file: no resizing on the Worker, about 0.1 s to arrive, kept by browsers for a year.
// A picture is never offered wider than it is, so a request for more gets its own width.
// Anything else (an SVG, a WebP already made by hand, a remote address) is used as it is.
// Phones too old for AVIF fall back to the WebP beside it (the small script in app/layout.tsx).
const MADE = manifest as unknown as Record<string, [string, number]>

export default function imageLoader({ src, width }: { src: string; width: number; quality?: number }): string {
  const made = MADE[src]
  // `next dev` has no public/i unless the script has been run, so it shows the original
  if (!made || process.env.NODE_ENV === "development") return src
  const [hash, own] = made
  return `/i/${hash}-${Math.min(width, own)}.avif`
}
