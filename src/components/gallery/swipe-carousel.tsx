"use client"

import { useRef, useState, useEffect, useCallback } from "react"
import Image from "next/image"
import { ChevronLeft, ChevronRight } from "lucide-react"
import type { GalleryImage } from "@/lib/gallery"

const SETTLE_MS = 340
const DIST_FRACTION = 0.16 // drag past 16% of the width to commit
const VELOCITY = 0.4 // px/ms flick threshold
const EDGE_RESISTANCE = 0.32 // rubber-band drag at the first/last photo
const EASE = "cubic-bezier(0.22, 1, 0.36, 1)"

interface SwipeCarouselProps {
  images: GalleryImage[]
  index: number
  onIndexChange: (i: number) => void
  heightClass?: string
  showArrows?: boolean
}

/**
 * A finger-tracking photo carousel. The image follows the drag in real
 * time, commits to the next/previous photo on a flick or a long-enough
 * swipe, and rubber-bands at the ends. Keyboard arrows and (on hover-
 * capable screens) edge chevrons drive the same motion.
 *
 * Every press counts. The index changes the moment a press or swipe lands
 * and the strip glides to it; a second press mid-glide just moves the
 * target on. (Until 2 Dec 2026 the index changed only after a 340 ms slide,
 * and presses during the slide were dropped: five quick presses moved one
 * photo.) The drag moves the strip directly, without re-rendering.
 */
export function SwipeCarousel({
  images,
  index,
  onIndexChange,
  heightClass = "h-[56vh] sm:h-[64vh]",
  showArrows = true,
}: SwipeCarouselProps) {
  const count = images.length
  const containerRef = useRef<HTMLDivElement>(null)
  const stripRef = useRef<HTMLDivElement>(null)
  const [dragging, setDragging] = useState(false)

  const idxRef = useRef(index)
  useEffect(() => {
    idxRef.current = index
  }, [index])
  const gesture = useRef<{
    startX: number
    startY: number
    lastX: number
    lastT: number
    vel: number
    axis: null | "x" | "y"
  } | null>(null)

  const widthOf = () =>
    containerRef.current?.offsetWidth ||
    (typeof window !== "undefined" ? window.innerWidth : 1)

  // Where the strip rests for a photo, plus how far a finger has pulled it
  const place = (i: number, dx: number, glide: boolean) => {
    const strip = stripRef.current
    if (!strip) return
    strip.style.transition = glide ? `transform ${SETTLE_MS}ms ${EASE}` : "none"
    strip.style.transform = `translate3d(calc(${-i * 100}% + ${dx}px), 0, 0)`
  }

  // Move to the next (1) or previous (-1) photo, or back to rest (0)
  const go = useCallback(
    (dir: -1 | 0 | 1) => {
      const i = idxRef.current
      const to = Math.max(0, Math.min(count - 1, i + dir))
      idxRef.current = to
      place(to, 0, true)
      if (to !== i) onIndexChange(to)
    },
    [count, onIndexChange]
  )

  // Keyboard
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === " ") {
        e.preventDefault()
        go(1)
      } else if (e.key === "ArrowLeft") {
        e.preventDefault()
        go(-1)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [go])

  const onDown = (e: React.PointerEvent) => {
    gesture.current = {
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastT: performance.now(),
      vel: 0,
      axis: null,
    }
  }

  const onMove = (e: React.PointerEvent) => {
    const g = gesture.current
    if (!g) return
    const dx = e.clientX - g.startX
    const dy = e.clientY - g.startY

    // Lock to horizontal only once the gesture clearly leans that way,
    // so vertical page scrolling stays smooth
    if (g.axis === null) {
      if (Math.abs(dx) > 8 || Math.abs(dy) > 8) {
        g.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y"
        if (g.axis === "x") {
          setDragging(true)
          containerRef.current?.setPointerCapture?.(e.pointerId)
        }
      }
    }
    if (g.axis !== "x") return

    const now = performance.now()
    const dt = now - g.lastT
    if (dt > 0) g.vel = (e.clientX - g.lastX) / dt
    g.lastX = e.clientX
    g.lastT = now

    const i = idxRef.current
    let eff = dx
    if ((i === 0 && dx > 0) || (i === count - 1 && dx < 0)) eff = dx * EDGE_RESISTANCE
    place(i, eff, false)
  }

  const onUp = () => {
    const g = gesture.current
    gesture.current = null
    setDragging(false)
    if (!g || g.axis !== "x") return
    const w = widthOf()
    const dx = g.lastX - g.startX
    // A finger that stopped before lifting is placing the photo, not flicking it
    if (performance.now() - g.lastT > 120) g.vel = 0
    if (dx < -w * DIST_FRACTION || g.vel < -VELOCITY) go(1)
    else if (dx > w * DIST_FRACTION || g.vel > VELOCITY) go(-1)
    else go(0)
  }

  // Only a small window of slides around the current photo is on the page: three each side, so a run
  // of quick presses never glides past an empty slot
  const slides: number[] = []
  for (let i = index - 3; i <= index + 3; i++) {
    if (i >= 0 && i < count) slides.push(i)
  }

  const arrow = (dir: -1 | 1) => (
    <button
      onPointerDown={(e) => e.stopPropagation()}
      onClick={() => go(dir)}
      aria-label={dir === 1 ? "Next photo" : "Previous photo"}
      className={`absolute top-1/2 z-10 hidden -translate-y-1/2 size-11 items-center justify-center rounded-full bg-wall/75 text-ivory opacity-0 transition-all duration-200 hover:bg-wall/90 focus-visible:opacity-100 group-hover:opacity-100 sm:flex ${
        dir === 1 ? "right-3" : "left-3"
      }`}
    >
      {dir === 1 ? <ChevronRight className="size-5" /> : <ChevronLeft className="size-5" />}
    </button>
  )

  return (
    <div
      ref={containerRef}
      role="group"
      aria-roledescription="carousel"
      aria-label="Photographs"
      className={`group relative w-full overflow-hidden ${heightClass} ${
        dragging ? "cursor-grabbing" : "cursor-grab"
      }`}
      style={{ touchAction: "pan-y", userSelect: "none" }}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
    >
      {/* The strip's place is set by place(), never by a render, so a glide in progress is not
          restarted when the index changes; this style is only where it starts */}
      <div
        ref={stripRef}
        className="relative h-full w-full"
        style={{ transform: `translate3d(${-index * 100}%, 0, 0)`, willChange: "transform" }}
      >
        {slides.map((i) => {
          const img = images[i]
          const isCurrent = i === index
          // The photo on show and its two neighbours each side are fetched at once, so the next one is
          // already there when it slides in; the outer pair wait until they come near
          const near = Math.abs(i - index) <= 2
          return (
            <div
              key={img.src}
              className="absolute inset-0 flex items-center justify-center"
              style={{ transform: `translateX(${i * 100}%)` }}
              aria-hidden={!isCurrent}
            >
              <Image
                src={img.src}
                alt={isCurrent ? img.alt : ""}
                fill
                draggable={false}
                className="pointer-events-none select-none object-contain"
                sizes="(max-width: 1024px) calc(100vw - 32px), 1024px"
                {...(isCurrent
                  ? { preload: true }
                  : { loading: near ? ("eager" as const) : ("lazy" as const), fetchPriority: "low" as const })}
              />
            </div>
          )
        })}
      </div>

      {showArrows && index > 0 && arrow(-1)}
      {showArrows && index < count - 1 && arrow(1)}
    </div>
  )
}
