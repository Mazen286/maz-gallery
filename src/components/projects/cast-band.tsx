import type { CSSProperties } from "react"
import Image from "next/image"
import type { CastFigure } from "@/lib/project-pages"
import { SectionHead } from "@/components/shared/section-head"

// "Meet the cast" on a project page: the people as one tight group, the way a game's cast art stands. They overlap a
// little, the two at the ends a step back (a touch smaller, their feet a touch higher, a shade darker), the middle
// ones in front (a figure can opt out: two looks of one hero stand in front together); all on one floor shadow, in a pool of the game's lamp light. A machine, if there is one, looms
// behind them and above, dimmed by distance. Names follow under the group, left to right as they stand.
//
// Every standing figure's picture shares one frame (feet on the bottom edge, the crown the same way down), so one
// height keeps them at one scale. That height, --h, comes from the width the group has (container query units,
// globals.css .cast-group), so the group always fits: everything is measured in --h. The only motion is a small
// lift on hover, on devices that hover, and none with reduced motion.

const OVERLAP = 0.07 // of --h, between neighbours
const BACK = 0.9 // the ends' size, a step back
const LOOM = 0.82 // a flying machine's width, in --h
const STAND = 1.45 // a standing creature's height, in --h: bigger than the people, well behind them
const STAND_BACK = 0.4 // how far up from the floor its feet stand, in --h: far enough back that its face clears their heads
const STAND_HEAD = 0.5 // where its head is across its width, unless the figure says (head): set over the group's middle

export function CastBand({
  people,
  machines = [],
  tone = "light",
  accent = "#b8975a",
}: {
  people: CastFigure[]
  machines?: CastFigure[]
  tone?: "light" | "dark"
  accent?: string
}) {
  const dark = tone === "dark"
  const n = people.length
  const back = (i: number) => people[i].back ?? (n >= 3 && (i === 0 || i === n - 1))
  const widths = people.map((p, i) => (p.width / p.height) * (back(i) ? BACK : 1))
  // the group's width in --h
  const gw = widths.reduce((a, b) => a + b, 0) - OVERLAP * (n - 1)
  const machine = machines.find((m) => m.kind === "flying") ?? machines[0]
  const standing = machine?.kind === "standing"
  // the figure behind, in --h: a flying machine hangs over the heads; a creature stands on the floor a step back
  const loomW = machine ? (standing ? (STAND * machine.width) / machine.height : LOOM) : 0
  const loomH = machine ? (standing ? STAND : LOOM * (machine.height / machine.width)) : 0
  // its left edge, from the group's left. A flying machine: its centre over the right part of the group. A creature:
  // its head over the group's middle, its head and antlers rising over theirs, its body behind them
  const loomLeft = standing ? gw / 2 - (machine?.head ?? STAND_HEAD) * loomW : gw / 2 + 0.28 * gw - loomW / 2
  // the whole picture's span in --h (a creature can reach past the people), sized to fit and centred on screen
  const lo = machine ? Math.min(0, loomLeft) : 0
  const hi = machine ? Math.max(gw, loomLeft + loomW) : gw
  const shift = (lo + hi) / 2 - gw / 2
  // room above the heads for what shows of it over them
  const top = machine ? (standing ? Math.max(0.04, STAND + STAND_BACK - 1 + 0.02) : loomH * 0.5) : 0.04
  const style = { "--gw": (hi - lo).toFixed(3), "--top": top.toFixed(3), transform: shift ? `translateX(calc(var(--h) * ${(-shift).toFixed(3)}))` : undefined } as CSSProperties
  // one name for the two looks of one hero (sameName), then the machine
  const named = [...people.filter((p) => !p.sameName), ...(machine ? [machine] : [])]

  return (
    <section aria-labelledby="cast-title" className="mx-auto max-w-[1312px] overflow-x-clip px-5 pt-20 sm:px-8 sm:pt-28 lg:px-12">
      <SectionHead title="Meet the cast" tone={tone} />
      <h2 id="cast-title" className="sr-only">
        Meet the cast
      </h2>
      <div className="cast-wrap mt-10 sm:mt-12">
        <div className="cast-group relative mx-auto" style={style} data-cast-group>
          {/* the lamp light they stand in, and the one shadow under them all */}
          <span
            aria-hidden="true"
            className="absolute bottom-[calc(var(--h)*-0.06)] left-1/2 h-[calc(var(--h)*0.95)] w-[calc(var(--h)*var(--gw)*1.25)] -translate-x-1/2 rounded-[50%]"
            style={{ background: `radial-gradient(closest-side, color-mix(in srgb, ${accent} ${dark ? 30 : 22}%, transparent), transparent)` }}
          />
          <span
            aria-hidden="true"
            className="absolute bottom-[calc(var(--h)*-0.035)] left-1/2 h-[calc(var(--h)*0.09)] w-[calc(var(--h)*var(--gw)*1.02)] -translate-x-1/2 rounded-[50%]"
            style={{ background: `radial-gradient(closest-side, rgba(0,0,0,${dark ? 0.6 : 0.3}), rgba(0,0,0,0))` }}
          />
          {machine && (
            <Image
              src={machine.src}
              alt={machine.alt}
              width={machine.width}
              height={machine.height}
              sizes="400px"
              data-cast-figure="machine"
              className={`absolute h-auto max-w-none ${standing ? "" : "top-0"}`}
              style={{
                width: `calc(var(--h) * ${loomW.toFixed(3)})`,
                left: `calc(50% - var(--h) * ${(gw / 2).toFixed(3)} + var(--h) * ${loomLeft.toFixed(3)})`,
                ...(standing ? { bottom: `calc(var(--h) * ${STAND_BACK})` } : {}),
                filter: standing
                  ? `brightness(${dark ? 0.74 : 0.86}) saturate(0.9)`
                  : `brightness(${dark ? 0.72 : 0.85}) saturate(0.9) drop-shadow(0 0 calc(var(--h) * 0.08) rgba(255, 70, 40, 0.28))`,
              }}
            />
          )}
          <ul className="relative flex items-end justify-center" style={{ paddingTop: "calc(var(--h) * var(--top))" }}>
            {people.map((p, i) => (
              <li
                key={p.src}
                className="group relative"
                style={{
                  marginLeft: i ? `calc(var(--h) * -${OVERLAP})` : undefined,
                  zIndex: back(i) ? 1 : 2,
                  marginBottom: back(i) ? "calc(var(--h) * 0.035)" : undefined,
                }}
              >
                <Image
                  src={p.src}
                  alt={p.alt}
                  width={p.width}
                  height={p.height}
                  sizes="(min-width: 1024px) 280px, 40vw"
                  data-cast-figure="person"
                  className="block w-auto max-w-none ease-[cubic-bezier(0.2,0.7,0.2,1)] motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:-translate-y-2"
                  style={{
                    height: `calc(var(--h) * ${back(i) ? BACK : 1})`,
                    filter: back(i) ? `brightness(${dark ? 0.9 : 0.96})` : undefined,
                  }}
                />
              </li>
            ))}
          </ul>
        </div>
      </div>
      {/* phones: two names a row (an odd last one centred across both), so the list stays short; wider: one row */}
      <ul className="mx-auto mt-10 grid max-w-4xl grid-cols-2 gap-x-6 gap-y-6 sm:mt-12 sm:flex sm:flex-wrap sm:justify-center sm:gap-x-12 sm:gap-y-5" data-cast-names>
        {named.map((p, i) => (
          <li key={p.src} className={`text-center ${i === named.length - 1 && named.length % 2 ? "col-span-2" : ""}`}>
            <p
              className={`font-display text-[20px] leading-tight sm:text-[24px] ${dark ? "text-ivory" : "text-ink"}`}
              style={p === machine ? { color: accent } : undefined}
            >
              {p.name}
            </p>
            <p className={`label mt-1.5 ${dark ? "text-mist" : "text-ink-3"}`}>{p.line}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}
