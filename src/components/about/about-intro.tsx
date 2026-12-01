"use client"

import { useEffect, useRef } from "react"
import Image from "next/image"
import { CAMERA } from "./camera-layout"

// The About page's opening: the title, the intro and the portrait, as they have always been. For
// visitors who allow motion, the picture column first holds a camera (a 3D model rendered on the Mac,
// no AI, 11 parts, about 200 KB in all); scrolling takes it apart along the lens, then a seven-bladed
// aperture opens on the portrait and the camera falls away, ending exactly where the page always was.
// Until the camera has loaded, the portrait shows as before, so nothing waits on it.

function boot(s: HTMLElement) {
  try {
    s.setAttribute("data-booted", "")
    const q = new URLSearchParams(location.search)
    const c = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
    // A phone held sideways is too short for the pinned scene; it gets the still page
    if (matchMedia("(prefers-reduced-motion: no-preference)").matches && !c?.saveData && innerHeight >= 560 && q.get("motion") !== "off") {
      s.setAttribute("data-motion", "on")
    }
  } catch {}
}
// The same, inline, so the page is laid out for the scene before its first paint. Keep the two in step.
const BOOT =
  '(function(s){try{s.setAttribute("data-booted","");var q=new URLSearchParams(location.search);' +
  'var c=navigator.connection;' +
  'if(matchMedia("(prefers-reduced-motion: no-preference)").matches&&!(c&&c.saveData)&&innerHeight>=560&&q.get("motion")!=="off")' +
  's.setAttribute("data-motion","on")}catch(e){}})(document.currentScript.parentElement)'

const clamp = (v: number) => Math.min(1, Math.max(0, v))
// The same curves as the CSS keyframes in globals.css (about-part, about-frame, about-fall)
const easeInOut = (t: number) => (1 - Math.cos(Math.PI * t)) / 2
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3)
// Shares of the scene's scroll room: apart by APART, the aperture open by OPEN, the camera gone FADE after APART
const APART = 0.55
const OPEN = 0.85
const FADE = 0.16
// Where the browser runs scroll-tied animations itself, it moves the parts and the framing (globals.css)
const BROWSER_DRIVEN = typeof CSS !== "undefined" && CSS.supports("animation-timeline: view()")

// Framing, in the render's own units (a 1200 square): the assembled camera fills most of the column;
// taken apart, the whole spread fits; as the aperture opens, the iris glides to the centre.
const A = CAMERA.assembled
const ASSEMBLED_CENTRE = [A.x + A.w / 2, A.y + A.h / 2]
const IRIS_OUT = CAMERA.iris[1]
const SPREAD = (() => {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
  for (const l of CAMERA.layers) {
    x0 = Math.min(x0, l.x + l.dx); y0 = Math.min(y0, l.y + l.dy)
    x1 = Math.max(x1, l.x + l.dx + l.w); y1 = Math.max(y1, l.y + l.dy + l.h)
  }
  return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 }
})()

function Currently({ className }: { className: string }) {
  return (
    <div className={`max-w-sm border-l border-brass-ink/40 pl-6 ${className}`}>
      <p className="label text-brass-ink">Currently</p>
      <ul className="mt-3 space-y-1.5 text-[15px] text-ink-2">
        <li>Running Figment Analytics</li>
        <li>Designing the next card game</li>
        <li>Photographing wherever I happen to be</li>
      </ul>
    </div>
  )
}

export function AboutIntro() {
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    const section = ref.current
    if (!section) return
    if (!section.hasAttribute("data-booted")) boot(section)
    if (section.getAttribute("data-motion") !== "on") return
    const scene = section.querySelector<HTMLElement>(".about-scene")!
    const pin = section.querySelector<HTMLElement>(".about-pin")!
    const visual = section.querySelector<HTMLElement>(".about-visual")!
    const canvas = section.querySelector<HTMLElement>(".about-canvas")!
    const still = section.querySelector<HTMLElement>(".about-still")!
    const portrait = section.querySelector<HTMLElement>(".about-portrait")!
    const layers = [...section.querySelectorAll<HTMLElement>(".about-layer:not(.about-still)")]
    let raf = 0
    let ready = false
    let swapping = false
    let k0 = 0
    let k1 = 0
    let pw = 0
    let ph = 0
    let clip = ""

    let pinTop = 0
    let pinMargin = 0
    // Sizes are read here, on load and resize, never while scrolling (a read after the frame's writes
    // would make a phone lay the page out again mid-frame)
    const measure = () => {
      const S = Math.min(visual.clientWidth, visual.clientHeight)
      const cs = getComputedStyle(pin)
      pinTop = parseFloat(cs.top) || 0
      pinMargin = parseFloat(cs.marginTop) || 0
      pw = portrait.offsetWidth
      ph = portrait.offsetHeight
      k0 = (0.78 * S) / Math.max(A.w, A.h)
      k1 = (0.94 * S) / Math.max(SPREAD.w, SPREAD.h)
      // the framing at its three stops, for the CSS keyframes: assembled, apart, and on the iris
      const v: Record<string, string> = {
        "--k0": k0.toFixed(4), "--k1": k1.toFixed(4), "--k2": (k1 * 1.35).toFixed(4),
        "--c0x": `${-ASSEMBLED_CENTRE[0]}px`, "--c0y": `${-ASSEMBLED_CENTRE[1]}px`,
        "--c1x": `${-SPREAD.cx}px`, "--c1y": `${-SPREAD.cy}px`,
        "--c2x": `${-IRIS_OUT[0]}px`, "--c2y": `${-IRIS_OUT[1]}px`,
      }
      for (const [name, value] of Object.entries(v)) canvas.style.setProperty(name, value)
    }
    // 0 when the picture first pins, 1 when the scene's scroll room is used up
    const progress = () => {
      const r = scene.getBoundingClientRect()
      const travel = r.height - pin.offsetHeight - pinMargin
      return travel > 0 ? clamp((pinTop - r.top - pinMargin) / travel) : 1
    }

    const update = () => {
      raf = 0
      if (!ready) return
      const p = progress()
      const e = easeInOut(clamp(p / APART)) // the camera comes apart
      const open = easeOut(clamp((p - APART) / (OPEN - APART))) // the aperture opens on the portrait
      const fade = clamp((p - APART) / FADE) // the camera falls away as the aperture opens

      const k = (k0 + (k1 - k0) * e) * (1 + 0.35 * open)
      const sx = ASSEMBLED_CENTRE[0] + (SPREAD.cx - ASSEMBLED_CENTRE[0]) * e
      const sy = ASSEMBLED_CENTRE[1] + (SPREAD.cy - ASSEMBLED_CENTRE[1]) * e
      const cx = sx + (IRIS_OUT[0] - sx) * open
      const cy = sy + (IRIS_OUT[1] - sy) * open
      if (!BROWSER_DRIVEN) {
        canvas.style.transform = `scale(${k.toFixed(4)}) translate(${(-cx).toFixed(2)}px, ${(-cy).toFixed(2)}px)`
        canvas.style.opacity = (1 - fade).toFixed(3)
        // The full render stands in for the assembled camera; the separate parts take over as it opens
        still.style.opacity = (1 - clamp(e / 0.06)).toFixed(3)
        for (const el of layers) {
          const dx = Number(el.dataset.dx) * e
          const dy = Number(el.dataset.dy) * e
          el.style.transform = `translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px)`
        }
      }
      // A seven-sided aperture opens on the portrait where the iris is, until it clears every corner
      if (swapping) return
      const w = pw
      const h = ph
      let next: string
      if (open >= 1) {
        next = "none"
      } else if (open <= 0) {
        next = "polygon(0 0, 0 0, 0 0)"
      } else {
        const ox = w / 2 + (IRIS_OUT[0] - cx) * k
        const oy = h / 2 + (IRIS_OUT[1] - cy) * k
        const far = Math.max(Math.hypot(ox, oy), Math.hypot(w - ox, oy), Math.hypot(ox, h - oy), Math.hypot(w - ox, h - oy))
        const R = (far / Math.cos(Math.PI / 7)) * open
        const pts = []
        for (let i = 0; i < 7; i++) {
          const a = -Math.PI / 2 + (i * 2 * Math.PI) / 7 + open * 0.5
          pts.push(`${(ox + R * Math.cos(a)).toFixed(1)}px ${(oy + R * Math.sin(a)).toFixed(1)}px`)
        }
        next = `polygon(${pts.join(",")})`
      }
      // before the aperture opens and after it has, the clip stays put: written once, not every frame
      if (next !== clip) {
        portrait.style.clipPath = next
        clip = next
      }
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }
    const onResize = () => {
      measure()
      onScroll()
    }

    // The parts load only now, after the page's text and portrait, and the camera takes over as soon as
    // every part is in, wherever the visitor is in the scene (1 Dec: it used to give up if they had
    // already scrolled, and a phone that scrolls straight away saw only the portrait, held still). The
    // hand-over is a short crossfade, never a blank. A part that loads but will not decode up front
    // (some phones refuse decode() for a picture that is not yet showing, or never answer) still counts
    // as in: loaded is enough, after at most a second's wait for the decode.
    const imgs = [...section.querySelectorAll<HTMLImageElement>(".about-camera img")]
    let cancelled = false
    let swapTimer = 0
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
      // Past the point where the aperture has fully opened, the camera has already gone and the portrait
      // shows whole: no crossfade, the camera is simply there if they scroll back up
      if (progress() >= OPEN) {
        update()
        section.setAttribute("data-camera", "ready")
        return
      }
      swapping = true
      update()
      section.setAttribute("data-camera", "ready")
      portrait.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: "ease-out" })
      swapTimer = window.setTimeout(() => {
        swapping = false
        update()
      }, 250)
    })
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", onResize)
    return () => {
      cancelled = true
      clearTimeout(swapTimer)
      cancelAnimationFrame(raf)
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", onResize)
    }
  }, [])

  return (
    <section ref={ref} className="about-intro pb-20 pt-28 sm:pb-28 sm:pt-36" suppressHydrationWarning>
      <script dangerouslySetInnerHTML={{ __html: BOOT }} />
      <div className="about-grid mx-auto grid max-w-[1312px] items-center gap-12 px-5 sm:px-8 lg:grid-cols-[1fr_1.1fr] lg:gap-20 lg:px-12">
        <div className="about-text">
          <div className="about-text-inner">
            <p className="label text-brass-ink">The Artist</p>
            <h1
              className="mt-5 font-display font-normal leading-[0.95] tracking-[-0.02em]"
              style={{ fontSize: "clamp(3rem, 8vw, 6.5rem)" }}
            >
              About <span className="italic">me</span>
            </h1>
            <p className="mt-8 max-w-xl font-display text-[22px] leading-[1.5] sm:text-[26px]">
              I build things that help people see clearly. Whether that&apos;s a dashboard, a photograph, or a
              product, the goal is the same: take something complex and make it feel simple.
            </p>
            <Currently className="mt-10" />
          </div>
        </div>
        <div className="about-scene">
          <div className="about-pin">
            <div className="about-visual">
              <figure className="about-portrait">
                <div className="frame-light">
                  <Image
                    src="/images/about-1.jpg"
                    alt="Mazen Abugharbieh sitting on concrete steps in a checked shirt"
                    width={1500}
                    height={1000}
                    className="h-auto w-full"
                    sizes="(min-width: 1312px) 640px, (min-width: 1024px) 50vw, 92vw"
                    preload
                  />
                </div>
              </figure>
              <div className="about-camera" aria-hidden="true">
                <div className="about-canvas">
                  {CAMERA.layers.map((l) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={l.name}
                      className="about-layer"
                      data-src={`/images/about/camera/${l.name}.webp`}
                      alt=""
                      width={l.w}
                      height={l.h}
                      decoding="async"
                      data-dx={l.dx}
                      data-dy={l.dy}
                      style={{ left: l.x, top: l.y, width: l.w, height: l.h, "--dx": `${l.dx}px`, "--dy": `${l.dy}px` } as React.CSSProperties}
                    />
                  ))}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    className="about-layer about-still"
                    data-src="/images/about/camera/assembled.webp"
                    alt=""
                    width={A.w}
                    height={A.h}
                    decoding="async"
                    style={{ left: A.x, top: A.y, width: A.w, height: A.h }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
