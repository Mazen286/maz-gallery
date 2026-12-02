"use client"

import { useSyncExternalStore } from "react"

export type TimeOfDay = "morning" | "afternoon" | "evening" | "night"

interface TimeTheme {
  period: TimeOfDay
}

// The time of day sets the home page's greeting. (Until 1 Dec 2026 it also laid a faint tint over every page,
// one of the full-screen layers that made phones draw the page late as it scrolled; Maz had it removed.)
const THEMES: Record<TimeOfDay, TimeTheme> = {
  morning: { period: "morning" },
  afternoon: { period: "afternoon" },
  evening: { period: "evening" },
  night: { period: "night" },
}

function getTimeOfDay(): TimeOfDay {
  const hour = new Date().getHours()
  if (hour >= 6 && hour < 12) return "morning"
  if (hour >= 12 && hour < 17) return "afternoon"
  if (hour >= 17 && hour < 21) return "evening"
  return "night"
}

// One shared clock: every subscriber re-checks the period every 15 minutes
const listeners = new Set<() => void>()
let timer: ReturnType<typeof setInterval> | null = null
function subscribe(onChange: () => void) {
  listeners.add(onChange)
  if (!timer) timer = setInterval(() => listeners.forEach((l) => l()), 15 * 60 * 1000)
  return () => {
    listeners.delete(onChange)
    if (listeners.size === 0 && timer) {
      clearInterval(timer)
      timer = null
    }
  }
}

// The server does not know the visitor's local hour, so it renders the
// neutral afternoon theme and the client corrects it after hydration.
export function useTimeTheme(): TimeTheme {
  const period = useSyncExternalStore(subscribe, getTimeOfDay, () => "afternoon" as TimeOfDay)
  return THEMES[period]
}
