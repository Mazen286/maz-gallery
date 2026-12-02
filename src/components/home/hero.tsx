"use client"

import { useEffect, useRef, useState } from "react"
import { preload } from "react-dom"
import { getImageProps } from "next/image"
import Link from "next/link"
import { useTimeTheme, type TimeOfDay } from "@/hooks/use-time-theme"
import { GALLERY, photoSlug } from "@/lib/gallery"

const GREETINGS: Record<TimeOfDay, string> = {
  morning: "Good morning. The gallery just opened.",
  afternoon: "The gallery is open. Come in.",
  evening: "Golden hour at the gallery.",
  night: "Open late tonight.",
}

// The entrance plays once per page load. Coming back to the entrance from
// another room within the site, everything is already in place.
let entrancePlayed = false

function entrance(play: boolean, delay: number): React.CSSProperties {
  return play ? { animation: `heroRise 1100ms cubic-bezier(0.16, 1, 0.3, 1) ${delay}ms both` } : {}
}

// Maz's night photograph of the Abdoun Bridge in Amman, from his own 6000 px Lightroom export, never
// altered. Phones held upright get a tall crop of the same file (so they download a sharp picture of
// the bridge, not a wide one they would only see the middle of); everything else gets the whole frame.
// Each picture has a sky matte made from the photograph itself (abdoun-sky-*.webp): the name is drawn
// between the photograph and a masked copy of it, so the pylons, cables and deck stay in front.
const BRIDGE = GALLERY.find((img) => img.src === "/images/gallery/Jordan-3.jpg")
const TALL_MEDIA = "(max-aspect-ratio: 4/5)"
// A phone shows only the middle 70% of the tall crop's width, so it asks for one size down (1080 px
// on a 3x phone): about 2 image pixels per point on what is seen, and no heavier than the old portrait.
const TALL_SIZES = "90vw"
// A large screen asks for one size down too (2048 px on a retina laptop, about 190 KB, not 460 KB)
const WIDE_SIZES = "(min-width: 1280px) 70vw, 100vw"
const common = { alt: "", sizes: "100vw", fetchPriority: "high" as const, loading: "eager" as const }
const {
  props: { srcSet: wideSrcSet, src: wideSrc },
} = getImageProps({ ...common, src: "/images/entrance/abdoun-bridge-wide.jpg", width: 3840, height: 2560 })
const {
  props: { srcSet: tallSrcSet, ...tallRest },
} = getImageProps({ ...common, src: "/images/entrance/abdoun-bridge-tall.jpg", width: 1980, height: 3000 })

function BridgePicture({ className, alt }: { className: string; alt: string }) {
  return (
    <picture>
      <source media={TALL_MEDIA} srcSet={tallSrcSet} sizes={TALL_SIZES} />
      <source srcSet={wideSrcSet} sizes={WIDE_SIZES} />
      <img {...tallRest} alt={alt} className={className} />
    </picture>
  )
}

// Decides, before the first paint, whether the scene moves: only for visitors who have not asked for
// reduced motion or reduced data. Until it has run, the entrance is the still, finished picture, so
// without JavaScript nothing waits on an animation. ?name=en shows the name in English and
// ?motion=off shows the still, for comparing on Review.
function boot(s: HTMLElement) {
  try {
    s.setAttribute("data-booted", "")
    const q = new URLSearchParams(location.search)
    if (q.get("name") === "en") s.setAttribute("data-name", "en")
    const c = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
    // A phone held sideways is too short for the pinned scene; it gets the still picture
    if (matchMedia("(prefers-reduced-motion: no-preference)").matches && !c?.saveData && innerHeight >= 560 && q.get("motion") !== "off") {
      s.setAttribute("data-motion", "on")
    }
  } catch {}
}
// The same, inline, so it runs while the HTML is parsed. A navigation inside the site skips it; the
// effect below runs boot() then, under the page change's dim. Keep the two in step.
const BOOT =
  '(function(s){try{s.setAttribute("data-booted","");var q=new URLSearchParams(location.search);' +
  'if(q.get("name")==="en")s.setAttribute("data-name","en");var c=navigator.connection;' +
  'if(matchMedia("(prefers-reduced-motion: no-preference)").matches&&!(c&&c.saveData)&&innerHeight>=560&&q.get("motion")!=="off")' +
  's.setAttribute("data-motion","on")}catch(e){}})(document.currentScript.parentElement)'

export function Hero({ works, places }: { works: number; places: number }) {
  // The photograph is the first screen's picture: ask for it from the page head, the right crop only
  preload(tallRest.src, { as: "image", imageSrcSet: tallSrcSet, imageSizes: TALL_SIZES, fetchPriority: "high", media: TALL_MEDIA })
  preload(wideSrc, { as: "image", imageSrcSet: wideSrcSet, imageSizes: WIDE_SIZES, fetchPriority: "high", media: `not all and ${TALL_MEDIA}` })
  const [play] = useState(() => !entrancePlayed)
  useEffect(() => {
    entrancePlayed = true
  }, [])
  const { period } = useTimeTheme()
  const ref = useRef<HTMLElement>(null)

  // Scroll drives two numbers, 0 at the top and 1 when the scene is complete: --rise (the name rises) and
  // --cue (the scroll hint fades). Browsers that tie animations to scroll do it in CSS (globals.css); for
  // the rest, this sets them on the name and the hint themselves, so nothing else on the page restyles.
  useEffect(() => {
    const section = ref.current
    if (!section) return
    if (!section.hasAttribute("data-booted")) boot(section)
    // The name shows only once the photograph and its sky matte are both in, in one step, so it never
    // flashes on the bare wall or across the picture while they load (both versions, still and moving).
    const photo = section.querySelector<HTMLImageElement>(".entrance-photo")
    let skyCancelled = false
    let skyTimer = 0
    const photoIn = new Promise<void>((res) => {
      if (!photo || (photo.complete && photo.naturalWidth > 0)) res()
      else {
        photo.addEventListener("load", () => res(), { once: true })
        photo.addEventListener("error", () => res(), { once: true })
      }
    })
    photoIn
      .then(() => {
        // CSS fetches masks in CORS mode; matching it lets the stylesheet reuse this download
        const matte = new Image()
        matte.crossOrigin = "anonymous"
        matte.src = matchMedia(TALL_MEDIA).matches ? "/images/entrance/abdoun-sky-tall-4.webp" : "/images/entrance/abdoun-sky-wide-4.webp"
        return matte.decode().catch(() => {})
      })
      .then(() => {
        if (skyCancelled) return
        // Apply the matte first; show the name a moment later, once the masked copy has painted
        section.setAttribute("data-sky", "")
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            skyTimer = window.setTimeout(() => {
              if (!skyCancelled) section.setAttribute("data-named", "")
            }, 120)
          }),
        )
      })
    const cleanupSky = () => {
      skyCancelled = true
      clearTimeout(skyTimer)
    }
    if (section.getAttribute("data-motion") !== "on" || CSS.supports("animation-timeline: view()")) return cleanupSky
    const names = [...section.querySelectorAll<HTMLElement>(".entrance-name")]
    const cue = section.querySelector<HTMLElement>(".entrance-cue")
    let raf = 0
    const ease = (t: number) => 1 - Math.pow(1 - t, 3)
    const update = () => {
      raf = 0
      const r = section.getBoundingClientRect()
      const travel = r.height - window.innerHeight
      const p = travel > 0 ? Math.min(1, Math.max(0, -r.top / travel)) : 1
      const rise = ease(Math.min(1, p / 0.7)).toFixed(4)
      for (const n of names) n.style.setProperty("--rise", rise)
      cue?.style.setProperty("--cue", Math.max(0, 1 - p / 0.12).toFixed(3))
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }
    update()
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", onScroll)
    return () => {
      cleanupSky()
      cancelAnimationFrame(raf)
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", onScroll)
    }
  }, [])

  return (
    <section ref={ref} id="hero" className="entrance relative bg-wall text-ivory" suppressHydrationWarning>
      <script dangerouslySetInnerHTML={{ __html: BOOT }} />
      <div className="entrance-stage">
        <div className="entrance-scene" aria-hidden="true">
          <div className="entrance-box">
            <BridgePicture className="entrance-photo" alt="" />
            {/* The name in the sky, behind the bridge. The h1 below carries it for readers and search. */}
            <p className="entrance-name entrance-name-ar" dir="rtl" lang="ar">
              مازن
            </p>
            <p className="entrance-name entrance-name-en">MAZEN</p>
            <BridgePicture className="entrance-photo entrance-fg" alt="" />
          </div>
        </div>
        <div className="entrance-shade" aria-hidden="true" />

        <div className="entrance-copy">
          <div className="mx-auto max-w-[1312px] px-5 sm:px-8 lg:px-12">
            <p className="label text-brass" style={entrance(play, 150)}>
              The Entrance
            </p>
            <h1
              className="mt-4 font-display font-normal leading-[0.95] tracking-[-0.02em]"
              style={{ fontSize: "clamp(2.6rem, 5.6vw, 5rem)", ...entrance(play, 300) }}
            >
              Mazen <span className="italic text-ivory/90">Abugharbieh</span>
            </h1>
            <div className="mt-5 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <p
                  className="max-w-[34rem] font-display text-lg leading-relaxed text-ivory/85 sm:text-xl"
                  style={entrance(play, 550)}
                >
                  A data analyst in San Diego who takes photographs. This is where the photographs live, with the
                  stories behind them.
                </p>
                <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-4" style={entrance(play, 800)}>
                  <Link href="/gallery" className="btn btn-ivory">
                    Enter the Gallery
                  </Link>
                  <Link href="/projects" className="link-arrow text-ivory">
                    See what I build
                  </Link>
                </div>
                <p
                  className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-mist"
                  style={entrance(play, 1000)}
                >
                  <span className="inline-flex items-center gap-2">
                    <span className="size-1.5 rounded-full bg-teal" aria-hidden="true" />
                    <span className="text-ivory">{GREETINGS[period]}</span>
                  </span>
                  <span>
                    {works} works from {places} places
                  </span>
                  <Link
                    href="/daily"
                    className="underline decoration-mist-2/60 underline-offset-4 transition-colors hover:text-ivory"
                  >
                    Today&apos;s postcard is up
                  </Link>
                </p>
              </div>
              {BRIDGE && (
                <Link
                  href={`/gallery/${photoSlug(BRIDGE)}`}
                  className="group hidden shrink-0 border-t border-wall-line pt-3 text-right lg:block"
                  style={entrance(play, 1100)}
                >
                  <span className="block font-display text-[15px] italic text-ivory group-hover:underline">
                    {BRIDGE.alt}
                  </span>
                  <span className="text-[13px] text-mist">Amman, Jordan</span>
                </Link>
              )}
            </div>
          </div>
        </div>

        <p className="entrance-cue label text-mist" aria-hidden="true">
          Scroll
        </p>
      </div>
    </section>
  )
}
