"use client"

import { useEffect, useRef } from "react"
import { preload } from "react-dom"
import { CAFE_POUR } from "./cafe-pour-layout"

// The top of "The Café That Lives at My Kitchen Counter": an espresso shot pulled into a cup set on a
// cloth edged with Palestinian tatreez, the tatreez also running round the cup and the saucer. As you
// scroll, it pins and the shot pours: two streams come down out of the spouts, the cup fills, the crema
// comes up, the last drops fall away, and the full cup holds before the story begins. The machine, the
// cup and the coffee are a 3D model rendered on the Mac (scripts/scroll-moments/espresso_pull.py); the two
// embroidery pictures were made with an image generator at Maz's request (1 Dec 2026).
//
// Visitors who won't see it move (reduced motion, data saver, a phone held sideways, no JavaScript) get
// one flat picture of the full cup. Visitors who will see it get a flat picture of the empty cup until
// the layers are in, then the layers take over in the same place.

type Box = { x: number; y: number; w: number; h: number }
type Part = Box & {
  name: string
  origin?: readonly number[]
  track?: readonly (readonly number[])[]
  children?: readonly Part[]
}
const SCENE = CAFE_POUR as unknown as { size: number; frame: Box; layers: readonly Part[] }
const F = SCENE.frame
// Versioned: files under /images are kept by browsers, so a changed picture goes under a new folder
const DIR = "/images/blog/cafe-pour-2"
const ALT =
  "An espresso shot pours from a portafilter into a black cup with a tatreez band, on a saucer set on a cream cloth embroidered with red Palestinian tatreez"

// The layers that move, numbered: each track runs as scroll-driven keyframes where the browser can (the
// same numbers the fallback script below reads)
const TRACKED: Part[] = []
const collect = (ls: readonly Part[]) => {
  for (const l of ls) {
    if (l.track) TRACKED.push(l)
    if (l.children) collect(l.children)
  }
}
collect(SCENE.layers)
const stopCss = (s: readonly number[]) => `transform:translate(0,${s[1]}px) scale(${s[2]});opacity:${s[3]}`
const TRACK_CSS =
  "@supports (animation-timeline: view()) {" +
  TRACKED.map(
    (l, i) =>
      `@keyframes cafe-track-${i}{${l.track!.map((s) => `${+(s[0] * 100).toFixed(2)}%{${stopCss(s)}}`).join("")}}` +
      `.cafe-pour[data-scene="ready"] .cafe-layer[data-track="${i}"]{animation-name:cafe-track-${i}}`,
  ).join("") +
  "}"
// A track's value at p: [y offset, scale, opacity]
function sample(track: readonly (readonly number[])[], p: number) {
  for (let i = 1; i < track.length; i++) {
    const a = track[i - 1]
    const b = track[i]
    if (p <= b[0]) {
      const t = b[0] > a[0] ? Math.max(0, (p - a[0]) / (b[0] - a[0])) : 1
      return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, a[3] + (b[3] - a[3]) * t]
    }
  }
  const z = track[track.length - 1]
  return [z[1], z[2], z[3]]
}
const clamp = (v: number) => Math.min(1, Math.max(0, v))
const BROWSER_DRIVEN = typeof CSS !== "undefined" && CSS.supports("animation-timeline: view()")

// Decides, before the first paint, whether the pour plays; ?motion=off shows the still, for comparing
function boot(s: HTMLElement) {
  try {
    s.setAttribute("data-booted", "")
    const c = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
    if (
      matchMedia("(prefers-reduced-motion: no-preference)").matches &&
      !c?.saveData &&
      innerHeight >= 560 &&
      new URLSearchParams(location.search).get("motion") !== "off"
    ) {
      s.setAttribute("data-motion", "on")
    }
  } catch {}
}
// The same, inline, so the page is laid out for the pour before its first paint. Keep the two in step.
const BOOT =
  '(function(s){try{s.setAttribute("data-booted","");var c=navigator.connection;' +
  'if(matchMedia("(prefers-reduced-motion: no-preference)").matches&&!(c&&c.saveData)&&innerHeight>=560&&' +
  'new URLSearchParams(location.search).get("motion")!=="off")s.setAttribute("data-motion","on")}catch(e){}})' +
  "(document.currentScript.parentElement)"

function Layer({ l }: { l: Part }) {
  const i = TRACKED.indexOf(l)
  const moves = i >= 0 ? { "data-track": i } : {}
  const style = {
    left: l.x,
    top: l.y,
    width: l.w,
    height: l.h,
    ...(l.origin && { transformOrigin: `${l.origin[0]}px ${l.origin[1]}px` }),
  } as React.CSSProperties
  if (l.children) {
    return (
      <div className="cafe-layer overflow-hidden" style={style} {...moves}>
        {l.children.map((c) => (
          <Layer key={c.name} l={c} />
        ))}
      </div>
    )
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img className="cafe-layer" data-src={`${DIR}/${l.name}.webp`} alt="" width={l.w} height={l.h} decoding="async" style={style} {...moves} />
  )
}

export function CafePour() {
  // The flat picture each visitor sees first, asked for from the page head: the empty cup for those who
  // will see the pour, the full one for those who won't
  preload(`${DIR}/still_start.webp`, { as: "image", fetchPriority: "high", media: "(prefers-reduced-motion: no-preference)" })
  preload(`${DIR}/still_end.webp`, { as: "image", fetchPriority: "high", media: "(prefers-reduced-motion: reduce)" })
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const section = ref.current
    if (!section) return
    if (!section.hasAttribute("data-booted")) boot(section)
    if (section.getAttribute("data-motion") !== "on") return
    const pin = section.querySelector<HTMLElement>(".cafe-pour-pin")!
    const visual = section.querySelector<HTMLElement>(".cafe-pour-visual")!
    const canvas = section.querySelector<HTMLElement>(".cafe-pour-canvas")!
    const tracked = [...section.querySelectorAll<HTMLElement>(".cafe-layer[data-track]")]
    let raf = 0
    let ready = false
    let pinTop = 0
    // Sizes are read on load and resize only, never while scrolling. The whole set is fitted to the
    // column exactly as the flat pictures are (the same box, contained and centred), so the hand-over
    // from picture to layers is in place.
    const measure = () => {
      pinTop = parseFloat(getComputedStyle(pin).top) || 0
      const k = Math.min(visual.clientWidth / F.w, visual.clientHeight / F.h)
      canvas.style.transform = `scale(${k.toFixed(5)}) translate(${-(F.x + F.w / 2)}px, ${-(F.y + F.h / 2)}px)`
    }
    // 0 when the pour pins, 1 when it lets go
    const progress = () => {
      const r = section.getBoundingClientRect()
      const travel = r.height - pin.offsetHeight
      return travel > 0 ? clamp((pinTop - r.top) / travel) : 1
    }
    const update = () => {
      raf = 0
      if (!ready || BROWSER_DRIVEN) return
      const p = progress()
      for (const el of tracked) {
        const [y, s, o] = sample(TRACKED[Number(el.dataset.track)].track!, p)
        el.style.transform = `translate(0, ${y.toFixed(2)}px) scale(${s.toFixed(4)})`
        el.style.opacity = o.toFixed(3)
      }
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }
    const onResize = () => {
      measure()
      onScroll()
    }

    // The layers load only now, after the page's text and its first picture, and take over as soon as
    // every one is in, wherever the visitor is; a layer that loads but won't decode up front still counts
    // as in after at most a second
    const imgs = [...section.querySelectorAll<HTMLImageElement>(".cafe-pour-canvas img[data-src]")]
    let cancelled = false
    const arrived = (img: HTMLImageElement) =>
      new Promise<boolean>((res) => {
        const settle = () => {
          const t = window.setTimeout(() => res(img.naturalWidth > 0), 1000)
          img.decode().then(
            () => (clearTimeout(t), res(true)),
            () => (clearTimeout(t), res(img.naturalWidth > 0)),
          )
        }
        if (img.complete && img.naturalWidth > 0) settle()
        else {
          img.addEventListener("load", settle, { once: true })
          img.addEventListener("error", () => res(false), { once: true })
        }
      })
    for (const img of imgs) img.src = img.dataset.src!
    Promise.all(imgs.map(arrived)).then((ok) => {
      if (cancelled || !ok.every(Boolean)) return
      measure()
      ready = true
      update()
      section.setAttribute("data-scene", "ready")
    })
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", onResize)
    return () => {
      cancelled = true
      cancelAnimationFrame(raf)
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", onResize)
    }
  }, [])

  return (
    <div ref={ref} className="cafe-pour mt-10" suppressHydrationWarning>
      <script dangerouslySetInnerHTML={{ __html: BOOT }} />
      <style dangerouslySetInnerHTML={{ __html: TRACK_CSS }} />
      <div className="cafe-pour-pin">
        <div className="cafe-pour-visual" role="img" aria-label={ALT} style={{ aspectRatio: `${F.w} / ${F.h}` }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="cafe-pour-still cafe-pour-end" src={`${DIR}/still_end.webp`} alt="" loading="lazy" decoding="async" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="cafe-pour-still cafe-pour-start" src={`${DIR}/still_start.webp`} alt="" loading="lazy" decoding="async" />
          <div className="cafe-pour-scene" aria-hidden="true">
            <div className="cafe-pour-canvas" style={{ width: SCENE.size, height: SCENE.size }}>
              {SCENE.layers.map((l) => (
                <Layer key={l.name} l={l} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
