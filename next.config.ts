import type { NextConfig } from "next"
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare"

// Makes Cloudflare bindings and .dev.vars secrets available to `next dev`
// through getCloudflareContext(), so secrets never need to live in .env files.
initOpenNextCloudflareForDev()

const nextConfig: NextConfig = {
  trailingSlash: false,
  // Pictures are made ahead of time (scripts/build-images.mjs) and addressed by src/lib/image-loader.ts.
  // Keep these widths in step with WIDTHS in that script.
  images: {
    loader: "custom",
    loaderFile: "./src/lib/image-loader.ts",
    deviceSizes: [640, 828, 1080, 1440, 1920, 2560, 3840],
    imageSizes: [96, 256, 384],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "geolocation=(), microphone=(), camera=()" },
        ],
      },
    ]
  },
}

export default nextConfig
