import Image from "next/image"
import type { Shot } from "@/lib/project-pages"

// Two big moments from a game, in its own band: a wide crop (a legend filling the frame, say) beside a whole phone
// screen, or two of a kind side by side. Bigger and fewer than the phone shots, so the game can be read.
export function Moments({ shots, accent = "#b8975a" }: { shots: Shot[]; accent?: string }) {
  const kinds = shots.map((s) => (s.frame === "phone" ? "p" : "w")).join("")
  const grid =
    kinds === "wp" ? "md:grid-cols-[1.6fr_1fr]" : kinds === "pw" ? "md:grid-cols-[1fr_1.6fr]" : kinds === "pp" ? "grid-cols-2" : "md:grid-cols-2"
  return (
    <section aria-label="Moments from the game" className="mx-auto max-w-[1312px] px-5 pt-16 sm:px-8 sm:pt-20 lg:px-12">
      <div className={`grid items-center gap-x-10 gap-y-12 lg:gap-x-16 ${grid}`} data-moments>
        {shots.map((s) => {
          const phone = s.frame === "phone"
          return (
            <figure key={s.src} className={phone ? "mx-auto w-[min(78vw,360px)] md:w-full md:max-w-[360px]" : ""}>
              <div
                className={
                  phone
                    ? "overflow-hidden rounded-[26px] border-[6px] border-[#05080c] shadow-[0_40px_80px_-30px_rgba(0,0,0,0.9)]"
                    : "overflow-hidden rounded-[18px] shadow-[0_40px_80px_-30px_rgba(0,0,0,0.9)]"
                }
                style={{ outline: `1px solid color-mix(in srgb, ${accent} 45%, transparent)`, outlineOffset: phone ? 0 : 6 }}
              >
                <Image
                  src={s.src}
                  alt={s.alt}
                  width={s.width}
                  height={s.height}
                  className="h-auto w-full"
                  sizes={phone ? "(min-width: 768px) 360px, 78vw" : "(min-width: 1312px) 720px, (min-width: 768px) 56vw, 92vw"}
                />
              </div>
              {s.caption && <figcaption className="mt-4 font-display text-[16px] italic text-mist">{s.caption}</figcaption>}
            </figure>
          )
        })}
      </div>
    </section>
  )
}
