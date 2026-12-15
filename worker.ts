// The site's Worker: OpenNext's, with one thing in front of it.
//
// Workers Assets answers a Range request with the whole file (200, no Content-Range), and Safari will not play a
// video from a server that does that: it asks for a few bytes first and gives up on a 200. So the project pages'
// clips (public/images/projects/<slug>/clip/) are routed here first (wrangler.jsonc, assets.run_worker_first), and
// a video is cut to the bytes asked for and answered 206. Anything else in a clip folder (the poster, the blurred
// backdrop) is passed to the assets as it is. Every other request goes to OpenNext unchanged.
// (Cloudflare's own fix, workers/static-assets/billing-and-limitations "Range requests", read 15 Dec 2026.)

// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore: made by `opennextjs-cloudflare build`, so absent until a build has run
import openNext from "./.open-next/worker.js"

const CLIP = /^\/images\/projects\/[^/]+\/clip\//
const VIDEO = /\.(mp4|webm)$/
// as public/_headers gives every picture
const CACHE = "public, max-age=86400, stale-while-revalidate=604800"

async function clip(request: Request, assets: Fetcher): Promise<Response> {
  const url = new URL(request.url)
  if (!VIDEO.test(url.pathname)) return assets.fetch(request)
  // the whole file, whatever was asked
  const whole = await assets.fetch(new Request(url.toString(), { method: "GET" }))
  if (!whole.ok) return whole
  const headers = new Headers(whole.headers)
  headers.set("Accept-Ranges", "bytes")
  headers.set("Cache-Control", CACHE)
  const body = await whole.arrayBuffer()
  const size = body.byteLength
  const head = request.method === "HEAD"
  const asked = /^bytes=(\d*)-(\d*)$/.exec((request.headers.get("Range") ?? "").trim())
  if (!asked || (asked[1] === "" && asked[2] === "")) {
    headers.set("Content-Length", String(size))
    return new Response(head ? null : body, { status: 200, headers })
  }
  let start: number
  let end: number
  if (asked[1] === "") {
    // the last n bytes
    start = Math.max(0, size - Number(asked[2]))
    end = size - 1
  } else {
    start = Number(asked[1])
    end = asked[2] === "" ? size - 1 : Math.min(Number(asked[2]), size - 1)
  }
  if (start >= size || start > end) {
    headers.set("Content-Range", `bytes */${size}`)
    headers.delete("Content-Length")
    return new Response(null, { status: 416, headers })
  }
  headers.set("Content-Range", `bytes ${start}-${end}/${size}`)
  headers.set("Content-Length", String(end - start + 1))
  return new Response(head ? null : body.slice(start, end + 1), { status: 206, headers })
}

const worker = {
  async fetch(request: Request, env: CloudflareEnv, ctx: ExecutionContext): Promise<Response> {
    const { pathname } = new URL(request.url)
    if (env.ASSETS && CLIP.test(pathname) && (request.method === "GET" || request.method === "HEAD")) return clip(request, env.ASSETS)
    return openNext.fetch(request, env, ctx)
  },
}

export default worker
