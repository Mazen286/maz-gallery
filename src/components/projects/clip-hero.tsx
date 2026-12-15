import type { CSSProperties, ReactNode } from "react"
import Image from "next/image"
import type { Clip, Mood } from "@/lib/project-pages"
import { HeroVideo } from "@/components/projects/hero-video"

// The top of a game's page when it has a clip. The clips are framed close on the action (boss and player in the top
// part of a tall frame). On phones the clip fills the screen's width from the top, behind everything, and the title
// starts below the action (clip.clear), on a gradient of the game's own night over the clip's lower part. From tablets
// up the clip stands whole in a tall lit panel beside the title, over a blurred, dimmed copy of its first frame.
// The poster is the first frame, drawn at once; the clip fades in over it when it plays (hero-video.tsx).
export function ClipHero({ clip, mood, head, rest }: { clip: Clip; mood?: Mood; head: ReactNode; rest: ReactNode }) {
  const bg = mood?.bg ?? "#0d0e11"
  const accent = mood?.accent ?? "#b8975a"
  // a wide clip (a fighter, held sideways) stands in a wide screen from tablets up; a tall one in a phone
  const wide = clip.width > clip.height
  const style = { background: bg, "--clip-bg": bg, "--clip-accent": accent, "--clip-ar": `${clip.width} / ${clip.height}`, "--clip-r": clip.width / clip.height, "--clip-clear": clip.clear } as CSSProperties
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

      <div className="relative mx-auto grid max-w-[1312px] px-5 pb-12 pt-[calc(100vw/var(--clip-r)*var(--clip-clear)+0.5rem)] [grid-template-areas:'head'_'rest'] sm:px-8 md:min-h-[min(92svh,860px)] md:grid-cols-[minmax(0,1fr)_auto] md:grid-rows-[1fr_auto_auto_1fr] md:gap-x-12 md:pb-16 md:pt-28 md:[grid-template-areas:'._clip'_'head_clip'_'rest_clip'_'._clip'] lg:gap-x-20 lg:px-12 lg:pt-32">
        {/* the clip: the screen's full width from the top on phones, behind the title; a tall panel beside it from tablets up */}
        <div
          data-clip-panel
          className={`absolute inset-x-0 top-0 aspect-[var(--clip-ar)] overflow-hidden md:relative md:inset-auto md:self-center md:border ${wide ? "md:w-[min(46vw,640px)] md:rounded-[18px]" : "md:h-[min(76svh,700px)] md:rounded-[30px]"} md:border-[color-mix(in_srgb,var(--clip-accent)_55%,transparent)] md:[grid-area:clip] md:shadow-[0_0_0_7px_#05080c,0_40px_90px_-30px_rgba(0,0,0,0.9),0_0_80px_-20px_color-mix(in_srgb,var(--clip-accent)_45%,transparent)]`}
        >
          <Image
            src={clip.poster}
            alt={clip.alt}
            fill
            preload
            className="object-cover"
            sizes={wide ? "(min-width: 768px) 640px, 100vw" : "(min-width: 768px) 330px, 100vw"}
          />
          <HeroVideo mp4={clip.mp4} webm={clip.webm} />
        </div>
        {/* phones: a little night under the menu, then the game's night rising under the title */}
        <div
          aria-hidden="true"
          className="absolute inset-0 md:hidden"
          style={{
            background: `linear-gradient(to bottom, color-mix(in srgb, ${bg} 70%, transparent) 0, transparent 5rem, transparent calc(100vw / var(--clip-r) * var(--clip-clear) - 2rem), color-mix(in srgb, ${bg} 82%, transparent) calc(100vw / var(--clip-r) * var(--clip-clear) + 1.5rem), ${bg} calc(100vw / var(--clip-r) * var(--clip-clear) + 9rem))`,
          }}
        />
        <div className="relative z-10 [grid-area:head]">{head}</div>
        <div className="relative z-10 [grid-area:rest]">{rest}</div>
      </div>
    </section>
  )
}
