import type { Metadata } from "next"
import { Cinzel, Cormorant_Garamond, Amiri, JetBrains_Mono } from "next/font/google"
import "./cafe-maz.css"
import { GalleryLink } from "./_components/GalleryLink"

const cinzel = Cinzel({
  variable: "--font-cinzel",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
})

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  style: ["normal", "italic"],
})

// The Arabic and mono faces are not preloaded: preloading fetches every
// weight and style up front, while without it the browser fetches only the
// faces a page actually draws, once it draws them
const amiri = Amiri({
  variable: "--font-amiri",
  subsets: ["arabic"],
  weight: ["400", "700"],
  style: ["normal", "italic"],
  preload: false,
})

// The variable font (it covers 400 to 600 and between): since 14 Dec 2026 Google serves one file for all three
// weights, and a list of weights made three faces on one file, which the build's font loader cannot take
const jetbrains = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  preload: false,
})

export const metadata: Metadata = {
  title: { absolute: "Café Maz" },
  description: "A one-table café · open whenever you're over.",
  robots: { index: false, follow: false, nocache: true },
  alternates: { canonical: undefined },
  // Override the root layout's MazGallery favicons with the brass
  // diamond keystone served from /cafe-maz/icon (icon.tsx).
  icons: {
    icon: [{ url: "/cafe-maz/icon", type: "image/png", sizes: "32x32" }],
    shortcut: "/cafe-maz/icon",
    apple: "/cafe-maz/icon",
  },
  openGraph: {
    type: "website",
    title: "Café Maz",
    description: "A one-table café · open whenever you're over.",
    siteName: "Café Maz",
  },
  twitter: {
    card: "summary_large_image",
    title: "Café Maz",
    description: "A one-table café · open whenever you're over.",
  },
}

export default function CafeMazLayout({ children }: { children: React.ReactNode }) {
  return (
    <div
      className={`cafe-maz ${cinzel.variable} ${cormorant.variable} ${amiri.variable} ${jetbrains.variable}`}
    >
      {children}
      <GalleryLink />
    </div>
  )
}
