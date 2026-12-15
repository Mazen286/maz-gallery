import type { CSSProperties, ReactNode } from "react"
import Image from "next/image"
import type { Clip, Mood } from "@/lib/project-pages"
import { HeroVideo } from "@/components/projects/hero-video"

// The top of a game's page when it has a clip. The games are tall (phones held upright), so the clip always stands
// whole in a tall lit panel, never under text. On phones: the name, then the clip sized to the rest of the first screen
// (so the boss at its top and the player's ship at its foot both show at once), then the summary and buttons. From
// tablets up the panel stands beside the whole title. Behind it, a blurred, dimmed copy of its own first frame in the game's colours.
// The poster is the first frame, drawn at once; the clip fades in over it when it plays (hero-video.tsx).
export function ClipHero({ clip, mood, head, rest }: { clip: Clip; mood?: Mood; head: ReactNode; rest: ReactNode }) {
  const bg = mood?.bg ?? "#0d0e11"
  const accent = mood?.accent ?? "#b8975a"
  const style = { background: bg, "--clip-bg": bg, "--clip-accent": accent, "--clip-ar": `${clip.width} / ${clip.height}`, "--clip-r": clip.width / clip.height } as CSSProperties
  return (
    <section className="relative overflow-hidden" style={style}>
      {/* the clip's first frame, blurred, behind everything, and a pool of the game's light */}
      <div aria-hidden="true" className="absolute inset-0">
        {/* eslint-disable-next-line @next/next/no-img-element -- a 1 KB blur, drawn huge on purpose */}
        <img src={clip.backdrop} alt="" className="h-full w-full scale-110 object-cover opacity-40 blur-2xl" />
        <div
          className="absolute inset-0 md:hidden"
          style={{ background: `linear-gradient(to bottom, ${bg} 0%, ${bg} 22%, color-mix(in srgb, ${bg} 60%, transparent) 55%, ${bg} 100%)` }}
        />
        <div
          className="absolute inset-0 hidden md:block"
          style={{
            background: `radial-gradient(42% 70% at 72% 55%, color-mix(in srgb, ${accent} 22%, transparent), transparent 70%), linear-gradient(90deg, ${bg} 0%, color-mix(in srgb, ${bg} 82%, transparent) 45%, color-mix(in srgb, ${bg} 55%, transparent) 100%)`,
          }}
        />
      </div>

      <div className="relative mx-auto grid max-w-[1312px] px-5 pb-12 pt-24 [grid-template-areas:'head'_'clip'_'rest'] sm:px-8 md:min-h-[min(92svh,860px)] md:grid-cols-[minmax(0,1fr)_auto] md:grid-rows-[1fr_auto_auto_1fr] md:gap-x-12 md:pb-16 md:pt-28 md:[grid-template-areas:'._clip'_'head_clip'_'rest_clip'_'._clip'] lg:gap-x-20 lg:px-12 lg:pt-32">
        {/* the clip, whole: under the name on phones, filling what is left of the first screen; beside the title from tablets up */}
        <div
          data-clip-panel
          className="relative mx-auto mt-6 aspect-[var(--clip-ar)] h-[min(calc(100svh-13.5rem),calc((100vw-2.5rem)/var(--clip-r)))] [grid-area:clip] md:self-center overflow-hidden rounded-[26px] border border-[color-mix(in_srgb,var(--clip-accent)_55%,transparent)] shadow-[0_0_0_6px_#05080c,0_40px_90px_-30px_rgba(0,0,0,0.9),0_0_80px_-20px_color-mix(in_srgb,var(--clip-accent)_45%,transparent)] md:mx-0 md:mt-0 md:h-[min(76svh,700px)] md:rounded-[30px] md:shadow-[0_0_0_7px_#05080c,0_40px_90px_-30px_rgba(0,0,0,0.9),0_0_80px_-20px_color-mix(in_srgb,var(--clip-accent)_45%,transparent)]"
        >
          <Image
            src={clip.poster}
            alt={clip.alt}
            fill
            preload
            className="object-cover"
            sizes="(min-width: 768px) 330px, 400px"
          />
          <HeroVideo mp4={clip.mp4} webm={clip.webm} />
        </div>
        <div className="relative z-10 [grid-area:head]">{head}</div>
        <div className="relative z-10 [grid-area:rest]">{rest}</div>
      </div>
    </section>
  )
}
