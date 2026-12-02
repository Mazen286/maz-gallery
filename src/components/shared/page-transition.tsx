"use client"

import { usePathname } from "next/navigation"
import { useEffect, useState, type ReactNode } from "react"
import { useReducedMotion } from "@/hooks/use-reduced-motion"
import { roomFor } from "@/lib/constants"

interface PageTransitionProps {
  children: ReactNode
}

// Brief: long enough to read the placard, short enough not to feel like a gate
const TOTAL_MS = 420
const FADE_OUT_MS = 300

export function PageTransition({ children }: PageTransitionProps) {
  const pathname = usePathname()
  const reduced = useReducedMotion()

  // The dim starts the moment the path changes. Adjusting state while
  // rendering (not in an effect) is how React wants derived-from-props state.
  const [seenPath, setSeenPath] = useState(pathname)
  const [dimmedFor, setDimmedFor] = useState<string | null>(null)
  if (seenPath !== pathname) {
    setSeenPath(pathname)
    setDimmedFor(roomFor(pathname ?? "") ? pathname : null)
  }

  // Lift the dim after the placard has had its moment, then take the veil away once it has faded. It is
  // only on the page while it is dimming: a full-screen layer left there, even invisible, costs a phone
  // a screen's worth of graphics memory and helped make it draw the page late as you scrolled (1 Dec 2026)
  const [lingering, setLingering] = useState(false)
  useEffect(() => {
    if (!dimmedFor) return
    const t = setTimeout(() => {
      setDimmedFor(null)
      setLingering(true)
    }, TOTAL_MS)
    return () => clearTimeout(t)
  }, [dimmedFor])
  useEffect(() => {
    if (!lingering) return
    const t = setTimeout(() => setLingering(false), FADE_OUT_MS)
    return () => clearTimeout(t)
  }, [lingering])

  if (reduced || pathname?.startsWith("/cafe-maz")) return <>{children}</>

  const dimmed = dimmedFor !== null && dimmedFor === pathname
  const room = dimmed ? roomFor(pathname ?? "") : undefined

  return (
    <div className="relative">
      {/* Lights dim between rooms; a placard names where you are headed */}
      {(dimmed || lingering) && (
      <div
        className="room-veil pointer-events-none fixed inset-0 z-[9999] flex items-center justify-center transition-opacity"
        aria-hidden="true"
        style={{
          opacity: dimmed ? 1 : 0,
          transitionDuration: dimmed ? "120ms" : `${FADE_OUT_MS}ms`,
          background: "radial-gradient(ellipse at 50% 45%, #15171c 0%, #0d0e11 75%)",
        }}
      >
        {dimmed && room && (
          <div className="text-center">
            <p
              className="mt-2 font-display text-3xl text-ivory sm:text-4xl"
              style={{ animation: "placardIn 0.45s ease-out 0.12s both" }}
            >
              {room.name}
            </p>
            <div
              className="mx-auto mt-5 h-px w-16 bg-brass/60"
              style={{ animation: "lineGrow 0.5s ease-out 0.2s both", transformOrigin: "center" }}
            />
          </div>
        )}
      </div>
      )}

      {children}
    </div>
  )
}
