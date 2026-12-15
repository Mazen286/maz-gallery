import type { CSSProperties } from "react"
import Image from "next/image"
import type { CastFigure } from "@/lib/project-pages"
import { SectionHead } from "@/components/shared/section-head"

// "Meet the cast" on a project page: full-body cut-outs standing on one floor, heads rising out of the
// plinth behind them, the name in the display face and one line under it. Every standing figure is drawn at
// one height (their pictures share a frame: feet on the bottom edge, crowns the same way down), so they keep
// one scale. The height comes from the stage's width (globals.css, .cast-stage), so the widest figure always
// fits its column: two to a row on phones, four on tablets, everyone in one row from 1024 px.
// The only motion is a small lift on hover, on devices that hover, and none with reduced motion.

function Figure({ figure, machine, label }: { figure: CastFigure; machine?: boolean; label?: string }) {
  const flying = figure.kind === "flying"
  return (
    <li className={`group flex flex-col items-center text-center ${machine ? "cast-machine" : ""}`}>
      <div className="relative flex h-(--fig-h) w-full items-end justify-center">
        {/* the plinth: continuous along the row, the heads rise out of it */}
        <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[44%] border-y border-b-line border-t-brass/35 bg-paper-2" />
        {label && (
          <span className="label absolute left-1/2 top-0 -translate-x-1/2 whitespace-nowrap text-brass-ink">{label}</span>
        )}
        {/* a shadow on the floor, under the feet or under the machine */}
        <span
          aria-hidden="true"
          className={`absolute bottom-0 left-1/2 h-4 -translate-x-1/2 translate-y-1/2 rounded-[50%] bg-[radial-gradient(closest-side,rgba(22,23,27,0.28),rgba(22,23,27,0))] motion-safe:transition-[transform,opacity] motion-safe:duration-500 motion-safe:group-hover:scale-x-90 motion-safe:group-hover:opacity-70 ${flying ? "w-[42%]" : "w-[62%]"}`}
        />
        <Image
          src={figure.src}
          alt={figure.alt}
          width={figure.width}
          height={figure.height}
          sizes={flying ? "220px" : "(min-width: 1024px) 200px, 150px"}
          className={`relative ease-[cubic-bezier(0.2,0.7,0.2,1)] motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:-translate-y-2 ${
            flying ? "cast-flying h-auto" : "h-full w-auto max-w-none"
          }`}
        />
      </div>
      <h3 className="mt-6 font-display text-[22px] leading-tight text-ink sm:text-[24px]">{figure.name}</h3>
      <p className="mx-auto mt-1.5 max-w-[15rem] px-2 text-[14px] text-balance leading-snug text-ink-2">{figure.line}</p>
    </li>
  )
}

export function CastBand({ people, machines = [] }: { people: CastFigure[]; machines?: CastFigure[] }) {
  const standing = people.filter((p) => p.kind !== "flying")
  // the widest standing figure, with a little air, sets how tall everyone may be drawn
  const aspect = Math.max(0.3, ...standing.map((p) => p.width / p.height)) * 1.1
  const style = {
    "--a": aspect.toFixed(3),
    "--m": Math.min(people.length, 4),
    "--n": people.length + machines.length,
  } as CSSProperties

  return (
    <section aria-labelledby="cast-title" className="mx-auto max-w-[1312px] px-5 pt-16 sm:px-8 sm:pt-24 lg:px-12">
      <SectionHead title="Meet the cast" />
      <h2 id="cast-title" className="sr-only">
        Meet the cast
      </h2>
      <ul className="cast-stage mt-10 gap-y-12" style={style}>
        {people.map((p) => (
          <Figure key={p.name} figure={p} />
        ))}
        {machines.map((m, i) => (
          <Figure key={m.name} figure={m} machine label={i === 0 ? "The machines" : undefined} />
        ))}
      </ul>
    </section>
  )
}
