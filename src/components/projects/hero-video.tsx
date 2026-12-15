"use client"

import { useSyncExternalStore } from "react"

// The clip at the top of a project page. It is made here, in the browser, and only when motion is welcome: with
// reduced motion no video is fetched at all and the poster (drawn by the page, under this) stays. It fades in once
// it is actually playing, so a slow start shows the poster, never a black box. Silent, always.

const QUERY = "(prefers-reduced-motion: reduce)"
const subscribe = (on: () => void) => {
  const mq = window.matchMedia(QUERY)
  mq.addEventListener("change", on)
  return () => mq.removeEventListener("change", on)
}
const reduced = () => window.matchMedia(QUERY).matches

export function HeroVideo({ mp4, webm }: { mp4: string; webm: string }) {
  // on the server, and before the browser has said, nothing plays
  const still = useSyncExternalStore(subscribe, reduced, () => true)
  if (still) return null
  return (
    <video
      // muted set on the element itself as well, as iPhones only autoplay a video that is muted
      ref={(v) => {
        if (!v) return
        v.muted = true
        v.play()?.catch(() => {})
      }}
      autoPlay
      muted
      loop
      playsInline
      preload="auto"
      aria-hidden="true"
      tabIndex={-1}
      onPlaying={(e) => e.currentTarget.setAttribute("data-playing", "")}
      className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-500 data-[playing]:opacity-100"
    >
      {/* H.264 first: every Safari plays it, and WebKit can pick a WebM it then never starts */}
      <source src={mp4} type="video/mp4" />
      <source src={webm} type="video/webm" />
    </video>
  )
}
