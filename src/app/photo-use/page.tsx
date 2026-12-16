import type { Metadata } from "next"
import Link from "next/link"
import { AUTHOR_NAME } from "@/lib/constants"

// The terms the gallery's photographs carry. Google's image structured data
// points its license and acquireLicensePage fields here (owner, 16 Dec 2026:
// all rights reserved, ask to use one).
export const metadata: Metadata = {
  title: "Using My Photos",
  description: `Every photograph in the gallery is © ${AUTHOR_NAME}, all rights reserved. To use one, ask at the front desk.`,
  alternates: { canonical: "/photo-use" },
}

export default function PhotoUsePage() {
  return (
    <section className="bg-paper pb-24 pt-28 text-ink sm:pb-32 sm:pt-36">
      <div className="mx-auto max-w-[1312px] px-5 sm:px-8 lg:px-12">
        <p className="label text-brass-ink">House Rules</p>
        <h1
          className="mt-5 font-display font-normal leading-[0.95] tracking-[-0.02em]"
          style={{ fontSize: "clamp(3rem, 8vw, 6.5rem)" }}
        >
          Using my <span className="italic">photos</span>.
        </h1>

        <div className="mt-12 max-w-2xl space-y-6">
          <p className="font-display text-[22px] leading-[1.5] sm:text-[26px]">
            Every photograph in the gallery is © {AUTHOR_NAME}, all rights reserved.
          </p>
          <p className="text-[16px] leading-relaxed text-ink-2">
            If you would like to use one, for a print, a publication or a project of your own, ask first. Tell me
            which photo you mean and how you would like to use it, and I will get back to you.
          </p>
          <p>
            <Link href="/booking" className="btn btn-line">
              Ask at the front desk
            </Link>
          </p>
        </div>
      </div>
    </section>
  )
}
