import type { CSSProperties, ReactNode } from "react"
import Image from "next/image"
import type { Clip, Mood } from "@/lib/project-pages"
import { HeroVideo } from "@/components/projects/hero-video"

// The top of a game's page when it has a clip. The games are tall (phones held upright) and the page is wide, so:
// on phones the clip fills the screen behind the title, as the game itself would; from tablets up it stands in a
// tall lit panel beside the title, over a blurred, dimmed copy of its own first frame in the game's colours.
// The poster is the first frame, drawn at once; the clip fades in over it when it plays (hero-video.tsx).
export function ClipHero({ clip, mood, children }: { clip: Clip; mood?: Mood; children: ReactNode }) {
  const bg = mood?.bg ?? "#0d0e11"
  const accent = mood?.accent ?? "#b8975a"
  const style = { background: bg, "--clip-bg": bg, "--clip-accent": accent } as CSSProperties
  return (
    <section className="relative overflow-hidden" style={style}>
      {/* wide screens: the clip's first frame, blurred, behind everything, and a pool of the game's light */}
      <div aria-hidden="true" className="absolute inset-0 hidden md:block">
        {/* eslint-disable-next-line @next/next/no-img-element -- a 1 KB blur, drawn huge on purpose */}
        <img src={clip.backdrop} alt="" className="h-full w-full scale-110 object-cover opacity-40 blur-2xl" />
        <div
          className="absolute inset-0"
          style={{
            background: `radial-gradient(42% 70% at 72% 55%, color-mix(in srgb, ${accent} 22%, transparent), transparent 70%), linear-gradient(90deg, ${bg} 0%, color-mix(in srgb, ${bg} 82%, transparent) 45%, color-mix(in srgb, ${bg} 55%, transparent) 100%)`,
          }}
        />
      </div>

      <div className="mx-auto max-w-[1312px] px-5 sm:px-8 md:relative md:grid md:min-h-[min(92svh,860px)] md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:gap-12 md:pb-16 md:pt-28 lg:gap-20 lg:px-12 lg:pt-32">
        {/* the clip: the whole screen behind the title on phones, a tall panel from tablets up */}
        <div
          data-clip-panel
          className="absolute inset-0 md:relative md:inset-auto md:order-2 md:aspect-[720/1558] md:h-[min(76svh,700px)] md:overflow-hidden md:rounded-[30px] md:border md:border-[color-mix(in_srgb,var(--clip-accent)_55%,transparent)] md:shadow-[0_0_0_7px_#05080c,0_40px_90px_-30px_rgba(0,0,0,0.9),0_0_80px_-20px_color-mix(in_srgb,var(--clip-accent)_45%,transparent)]"
        >
          <Image
            src={clip.poster}
            alt={clip.alt}
            fill
            preload
            className="object-cover"
            sizes="(min-width: 768px) 330px, 100vw"
          />
          <HeroVideo mp4={clip.mp4} webm={clip.webm} />
        </div>
        {/* phones: the title sits on the game's own night at the foot of the clip */}
        <div
          aria-hidden="true"
          className="absolute inset-0 md:hidden"
          style={{
            background: `linear-gradient(to top, ${bg} 0%, ${bg} 30%, color-mix(in srgb, ${bg} 72%, transparent) 46%, transparent 68%), linear-gradient(to bottom, color-mix(in srgb, ${bg} 92%, transparent), color-mix(in srgb, ${bg} 55%, transparent) 9%, transparent 22%)`,
          }}
        />
        <div className="relative z-10 pb-12 pt-[54svh] md:order-1 md:p-0">{children}</div>
      </div>
    </section>
  )
}
