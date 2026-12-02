import type { Metadata } from "next"
import { Inter_Tight, Newsreader } from "next/font/google"
import { Navbar } from "@/components/layout/navbar"
import { Footer } from "@/components/layout/footer"
import { PageTransition } from "@/components/shared/page-transition"
import { SITE_NAME, SITE_URL, SITE_DESCRIPTION, NAV_LINKS } from "@/lib/constants"
import "./globals.css"

// Only the weights and styles actually used. Each extra combination is
// another preloaded font file on every page.
const interTight = Inter_Tight({
  variable: "--font-inter-tight",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal"],
})

// Headings: Newsreader (Maz's pick on Review, 26 Nov 2026, in place of Fraunces)
const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  weight: ["400", "600"],
  style: ["normal", "italic"],
})

export const metadata: Metadata = {
  title: {
    default: `${SITE_NAME} | Mazen Abugharbieh`,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  metadataBase: new URL(SITE_URL),
  icons: {
    icon: [
      { url: "/favicon.png", type: "image/png", sizes: "32x32" },
      { url: "/favicon-512.png", type: "image/png", sizes: "512x512" },
    ],
    apple: "/apple-touch-icon.png",
    shortcut: "/favicon.png",
  },
  manifest: "/manifest.json",
  alternates: {
    types: {
      "application/rss+xml": "/feed.xml",
    },
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: SITE_URL,
    siteName: SITE_NAME,
    title: `${SITE_NAME} | Mazen Abugharbieh`,
    description: SITE_DESCRIPTION,
    images: [{ url: "/images/og-default.jpg", width: 1200, height: 630, alt: "Mazen Abugharbieh - Data Analyst, Photographer, San Diego" }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME} | Mazen Abugharbieh`,
    description: SITE_DESCRIPTION,
    images: [{ url: "/images/og-default.jpg", width: 1200, height: 630, alt: "Mazen Abugharbieh - Data Analyst, Photographer, San Diego" }],
  },
}

const AVIF_FALLBACK =
  'addEventListener("error",function(e){var t=e.target;if(!t||t.tagName!=="IMG"||t.dataset.webp)return;' +
  'var u=t.currentSrc||t.src||"";if(!/\\/i\\/[^/]+\\.avif$/.test(u))return;t.dataset.webp="1";' +
  'var f=function(x){if(x.srcset)x.srcset=x.srcset.replace(/\\.avif/g,".webp")};' +
  'if(t.parentNode&&t.parentNode.tagName==="PICTURE")[].forEach.call(t.parentNode.querySelectorAll("source"),f);' +
  'f(t);t.src=t.src.replace(/\\.avif$/,".webp")},true)'

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={`${interTight.variable} ${newsreader.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-background text-foreground">
        {/* Pictures are served as AVIF (src/lib/image-loader.ts). A browser too old to read one (Safari
            before 16.4) fails to load it; this swaps in the WebP made beside it, once per picture. */}
        <script dangerouslySetInnerHTML={{ __html: AVIF_FALLBACK }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "WebSite",
            name: "MazGallery",
            url: "https://maz.gallery",
            description: "Mazen Abugharbieh. Data analyst, photographer, and startup co-founder based in San Diego.",
            author: { "@type": "Person", name: "Mazen Abugharbieh" },
          }) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "SiteNavigationElement",
            name: "Main Navigation",
            url: SITE_URL,
            hasPart: NAV_LINKS.map((link) => ({
              "@type": "WebPage",
              name: link.label,
              url: `${SITE_URL}${link.href}`,
            })),
          }) }}
        />
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-md focus:bg-teal focus:px-4 focus:py-2 focus:text-white"
        >
          Skip to main content
        </a>
        <Navbar />
        <main id="main-content" className="flex-1">
          <PageTransition>
            {children}
          </PageTransition>
        </main>
        <Footer />
      </body>
    </html>
  )
}
