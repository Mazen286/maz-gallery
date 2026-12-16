import type { MetadataRoute } from "next"
import { BLOG_POSTS } from "@/lib/blog"
import { GALLERY, ORDERED_GALLERY, photoSlug } from "@/lib/gallery"
import { SITE_URL } from "@/lib/constants"
import { GAMES } from "@/lib/annex"
import { PROJECT_PAGES } from "@/lib/project-pages"

// Bump a route's date when its content meaningfully changes. The Daily
// Postcard changes every day by definition, so it always reports today.
const LAST_MODIFIED = {
  "/": "2026-12-02",
  "/about": "2026-12-01",
  "/projects": "2026-12-15",
  "/gallery": "2026-12-14",
  "/blog": "2026-12-01",
  "/booking": "2026-09-14",
  "/annex": "2026-09-14",
  "/photo-use": "2026-12-16",
} as const

// A project page's own last real change; any page not listed last changed on 26 Nov
const PROJECT_UPDATED: Record<string, string> = {
  descent: "2026-12-15",
  "runes-and-reagents": "2026-12-15",
  "runes-brewstorm": "2026-12-15",
  "ink-and-knuckles-2": "2026-12-15",
  "figment-gaming": "2026-12-15",
}

export default function sitemap(): MetadataRoute.Sitemap {
  const staticPages: MetadataRoute.Sitemap = [
    { url: SITE_URL, lastModified: LAST_MODIFIED["/"], changeFrequency: "monthly", priority: 1 },
    { url: `${SITE_URL}/about`, lastModified: LAST_MODIFIED["/about"], changeFrequency: "monthly", priority: 0.9 },
    { url: `${SITE_URL}/projects`, lastModified: LAST_MODIFIED["/projects"], changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE_URL}/projects/figment-forever`, lastModified: "2026-11-26", changeFrequency: "monthly", priority: 0.7 },
    {
      url: `${SITE_URL}/gallery`,
      lastModified: LAST_MODIFIED["/gallery"],
      changeFrequency: "weekly",
      priority: 0.8,
      // Image sitemap entries make every photo discoverable in Google Images
      images: GALLERY.map((img) => `${SITE_URL}${img.src}`),
    },
    { url: `${SITE_URL}/blog`, lastModified: LAST_MODIFIED["/blog"], changeFrequency: "weekly", priority: 0.7 },
    { url: `${SITE_URL}/daily`, lastModified: new Date(), changeFrequency: "daily", priority: 0.7 },
    { url: `${SITE_URL}/booking`, lastModified: LAST_MODIFIED["/booking"], changeFrequency: "yearly", priority: 0.6 },
    { url: `${SITE_URL}/annex`, lastModified: LAST_MODIFIED["/annex"], changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE_URL}/photo-use`, lastModified: LAST_MODIFIED["/photo-use"], changeFrequency: "yearly", priority: 0.3 },
    ...GAMES.map((g) => ({
      url: `${SITE_URL}/annex/${g.slug}`,
      lastModified: LAST_MODIFIED["/annex"],
      changeFrequency: "yearly" as const,
      priority: 0.4,
    })),
  ]

  const blogPages: MetadataRoute.Sitemap = BLOG_POSTS.map((post) => ({
    url: `${SITE_URL}/blog/${post.slug}`,
    lastModified: new Date(post.date),
    changeFrequency: "monthly" as const,
    priority: 0.6,
    images: [`${SITE_URL}${post.image}`],
  }))

  const photoPages: MetadataRoute.Sitemap = ORDERED_GALLERY.map((img) => ({
    url: `${SITE_URL}/gallery/${photoSlug(img)}`,
    lastModified: LAST_MODIFIED["/gallery"],
    changeFrequency: "yearly" as const,
    priority: 0.5,
    images: [`${SITE_URL}${img.src}`],
  }))

  const projectPages: MetadataRoute.Sitemap = PROJECT_PAGES.map((p) => ({
    url: `${SITE_URL}/projects/${p.slug}`,
    lastModified: PROJECT_UPDATED[p.slug] ?? "2026-11-26",
    changeFrequency: "monthly" as const,
    priority: 0.7,
    images: [`${SITE_URL}${p.hero.src}`, ...[...(p.moments ?? []), ...p.shots].map((s) => `${SITE_URL}${s.src}`)],
  }))

  return [...staticPages, ...projectPages, ...blogPages, ...photoPages]
}
