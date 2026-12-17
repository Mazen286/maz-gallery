// The words and pictures for each project's own page in the Projects Wing
// (/projects/<slug>). Figment Forever keeps its hand-built page, so it has a
// slug here but no entry in PROJECT_PAGES.
//
// Every fact comes from a source listed in `sources` (the project's live site,
// its repository, or copy already on this site). Anything a page needs that no
// source states sits in square brackets in the copy and is listed in
// `placeholders`, for Maz to fill in. Draft copy, for Maz to read.

export type Fact = { label: string; value: string; note?: string }

export type Shot = {
  src: string
  alt: string
  width: number
  height: number
  caption?: string
  frame?: "phone" | "wide"
}

/** One figure in a page's "Meet the cast" band: a transparent full-body cut-out */
export type CastFigure = {
  name: string
  /** One short line under the name */
  line: string
  src: string
  alt: string
  width: number
  height: number
  /**
   * "standing" (the default): feet on the band's floor. Every standing figure's picture is cut to the same frame,
   * feet on the bottom edge and the crown of the head the same way down, so one height for all keeps them at one scale.
   * "flying": a machine seen from above, looming behind the group.
   */
  kind?: "standing" | "flying"
  /** A standing creature: where its head is across its picture (0 left, 1 right), set over the group's middle */
  head?: number
  /** A person: false keeps them in front at full size even at an end of the group (two looks of one hero, side by side) */
  back?: boolean
  /** A person who shares the figure before them's name (the other look of one hero): no name of their own */
  sameName?: boolean
}

/** A silent looping clip of the thing itself, shown at the top of the page in place of the hero picture */
export type Clip = {
  mp4: string
  webm: string
  /** Its first frame: shown before it plays, and alone with reduced motion */
  poster: string
  /** A tiny copy of the poster, blurred behind the clip on wide screens */
  backdrop: string
  width: number
  height: number
  /** What the clip shows, for the poster's alt */
  alt: string
  /** On phones the clip fills the screen behind the title: the share of its height, from the top, that the action
   * (boss and player) keeps clear of text. The title starts below it */
  clear: number
}

/** A game's own colours for the band from the top of the page to the cast */
export type Mood = {
  /** The band's ground */
  bg: string
  /** The fact strip, a step lighter */
  bg2: string
  /** The game's accent (its brass, say), for lines and the lamp light behind the cast */
  accent: string
}

export type ProjectPage = {
  slug: string
  /** Equals the title in ALL_PROJECTS (src/lib/projects.ts) */
  title: string
  /** One answer-first sentence: meta description, the page's opening line, llms.txt */
  summary: string
  /** One line for the Projects card */
  cardLine: string
  schemaType: "VideoGame" | "WebApplication" | "SoftwareApplication" | "CreativeWork" | "Organization"
  genre?: string
  /** Exactly four, for the fact rail */
  facts: Fact[]
  what: string[]
  built: { heading: string; body: string }[]
  /** The heading over `built`, when "How it was built" does not describe the list (a game's list is how it plays) */
  builtTitle?: string
  hero: Shot
  /** "bleed": text-free wide art that can sit full-bleed behind the title. "framed": logos, dashboards, screenshots */
  heroStyle?: "bleed" | "framed"
  shots: Shot[]
  /** Optional "Meet the cast" band: the people, grouped, and (behind them) a machine */
  cast?: { people: CastFigure[]; machines?: CastFigure[] }
  /** Optional clip at the top (the hero picture stays for link cards and search) */
  clip?: Clip
  /** Optional band in the game's colours, from the top of the page to the cast */
  mood?: Mood
  /** Optional two big moments, shown in the band in place of the phone shots */
  moments?: Shot[]
  link: { href: string; label: string }
  sameAs: string[]
  dateCreated?: string
  /** An Organization's founding year (schema.org foundingDate) */
  foundingDate?: string
  related: string[]
  placeholders: string[]
  /** Where the facts came from. Not shown on the page */
  sources: string[]
}

const IMG = "/images/projects"

export const PROJECT_PAGES: ProjectPage[] = [
  {
    slug: "figment-analytics",
    title: "Figment Analytics",
    summary:
      "Figment Analytics is Mazen Abugharbieh's San Diego data consultancy, building Power BI and Tableau dashboards for teams whose reports go unused.",
    cardLine: "My data consultancy: dashboards, workshops and better decisions with data.",
    schemaType: "Organization",
    facts: [
      { label: "What", value: "Data consultancy", note: "Power BI and Tableau dashboards" },
      { label: "Where", value: "San Diego", note: "Working with teams across the US" },
      { label: "Team", value: "Three specialists", note: "I'm the founder" },
      { label: "Start here", value: "Dashboard Sprint", note: "Fixed price, ten business days" },
    ],
    what: [
      "Figment Analytics is my data consultancy. We build Power BI and Tableau dashboards for teams whose reports go unused, and the data pipelines, storytelling and forecasting behind them.",
      "I founded it and lead its business intelligence and data storytelling, in a team of three specialists. Every project is led by the people who do the work.",
    ],
    builtTitle: "How it works",
    built: [
      {
        heading: "One fixed-price way in",
        body: "Most work starts with a Dashboard Sprint: one working dashboard on a client's own data in ten business days, for a fixed price. Teams that already have reports can start with a rescue of the ones they have.",
      },
      {
        heading: "Work you can open and try",
        body: "The portfolio is live, not screenshots in a deck. The LA 311 Dashboard runs on public open data, FlightPulse maps aircraft in the browser, and Figment Forge is a Power BI dashboard built pro bono on a real retailer's anonymized data.",
      },
      {
        heading: "Software as well as reports",
        body: "Beyond reports, I build production software around the data: SurfUp's analytics and partner dashboards, and the Figment Gaming platform, with its database, multiplayer and AI opponents.",
      },
    ],
    hero: {
      src: `${IMG}/figment-analytics.png`,
      alt: "The Figment Analytics logo on a dark navy grid, over the words data consultancy, dashboards, workshops and data strategy",
      width: 1200,
      height: 675,
      frame: "wide",
    },
    heroStyle: "framed",
    shots: [
      {
        src: `${IMG}/figment-forge/dashboard.webp`,
        alt: "The Figment Forge Power BI dashboard: revenue by year, year over year change and cumulative revenue charts",
        width: 1500,
        height: 836,
        caption: "Figment Forge, a Power BI retail dashboard",
        frame: "wide",
      },
      {
        src: `${IMG}/la-311/request-map.webp`,
        alt: "A map of Los Angeles with teal clusters showing where recent 311 service requests were made",
        width: 1140,
        height: 788,
        caption: "The LA 311 Dashboard's request map",
        frame: "wide",
      },
      {
        src: `${IMG}/flightpulse/map.webp`,
        alt: "FlightPulse's dark map of the United States with aircraft positions and a time slider",
        width: 1600,
        height: 932,
        caption: "FlightPulse, flight tracking on a map",
        frame: "wide",
      },
    ],
    link: { href: "https://figmentanalytics.com", label: "Visit site" },
    sameAs: ["https://figmentanalytics.com", "https://www.youtube.com/@FigmentAnalytics"],
    related: ["figment-forge", "la-311", "flightpulse"],
    placeholders: [],
    sources: [
      "Maz's answers, 26 Nov 2026 (his part in the work, in his own words; no other names on the gallery)",
      "~/figment-analytics/src/app/page.tsx (home title and description)",
      "~/figment-analytics/src/app/about/page.tsx and src/lib/constants.ts (TEAM, PROJECTS)",
      "~/figment-analytics/src/app/services/page.tsx (Dashboard Sprint and rescue subtitle)",
      "~/figment-analytics/src/app/portfolio/* (LA 311, FlightPulse, Figment Forge, SurfUp, Figment Gaming)",
      "src/lib/projects.ts (existing gallery card copy)",
    ],
  },
  {
    slug: "surfup",
    title: "SurfUp",
    summary:
      "SurfUp makes SurfPods, self-service surfboard rental stations unlocked with a phone app, co-founded by Mazen Abugharbieh and now live in Waikiki.",
    cardLine: "Self-service surfboard rental stations, from San Diego to Waikiki.",
    schemaType: "Organization",
    facts: [
      { label: "What", value: "SurfPod stations", note: "Scan, surf, shaka" },
      { label: "Where", value: "Waikiki", note: "Hyatt Regency Waikiki since October 2026" },
      { label: "My role", value: "CPO and co-founder", note: "Analytics and partner dashboards" },
      { label: "Built with", value: "React Native", note: "Square payments, live maps" },
    ],
    what: [
      "SurfUp makes SurfPods, self-service surfboard rental stations that run around the clock with no staff. You find a SurfPod in the app, scan to unlock a board, surf, and bring it back. No reservations.",
      "The business started in Pacific Beach in San Diego in 2018 and launched at the Hyatt Regency Waikiki in October 2026. I co-founded it and serve as its CPO.",
    ],
    builtTitle: "How it works",
    built: [
      {
        heading: "Scan, surf, shaka",
        body: "The phone app is the whole counter: a live map of SurfPods, a scan that unlocks a board, a timer while you surf, and badges for regulars. It is a React Native app with Square for payments.",
      },
      {
        heading: "Dashboards for the team and the partners",
        body: "As CPO I led SurfUp's analytics platform: an admin view of rentals, revenue, customers and station health across every location, and a partner portal where each venue sees its own numbers without asking for a report.",
      },
      {
        heading: "In the press",
        body: "SurfUp has been covered by Surfer, Pacific Business News, KHON2, AOL, Hoodline, ABC 10 News San Diego, CBS 8, the San Diego Union-Tribune, Spectrum News 1 and UC San Diego.",
      },
    ],
    hero: {
      src: `${IMG}/surfup/surfpod-waikiki.webp`,
      alt: "A SurfPod rental station behind a shop window, with three surfboards racked on top of its lockers",
      width: 1600,
      height: 1067,
      frame: "wide",
    },
    heroStyle: "bleed",
    shots: [
      {
        src: `${IMG}/surfup/app-scan.webp`,
        alt: "The SurfUp app's map of a beach, with a Scan button and a rental guide",
        width: 640,
        height: 1387,
        caption: "Scan: find a SurfPod and unlock a board",
        frame: "phone",
      },
      {
        src: `${IMG}/surfup/app-surf.webp`,
        alt: "The SurfUp app during a rental, with a running timer and directions back to the station",
        width: 640,
        height: 1387,
        caption: "Surf: the timer runs while you're out",
        frame: "phone",
      },
      {
        src: `${IMG}/surfup/app-shaka.webp`,
        alt: "The SurfUp app's rewards screen, with badges for regular renters",
        width: 640,
        height: 1387,
        caption: "Shaka: badges for the regulars",
        frame: "phone",
      },
    ],
    link: { href: "https://surfupapp.com", label: "See it live" },
    sameAs: [
      "https://surfupapp.com",
      "https://apps.apple.com/us/app/surfup/id1525152192",
      "https://play.google.com/store/apps/details?id=com.surfupapp.aloha",
      "https://www.instagram.com/surfupapp",
    ],
    foundingDate: "2018",
    related: ["figment-analytics", "figment-forge", "flightpulse"],
    placeholders: [],
    sources: [
      "Maz's answers, 26 Nov 2026 (his part in the work, in his own words; no other names on the gallery; SurfUp started in 2018)",
      "~/SurfUp/Website-SurfUpApp/public/llms.txt and src/lib/constants.ts (team roles, app store links, Instagram)",
      "~/SurfUp/App-Aloha/package.json (React Native, react-native-square-in-app-payments, react-native-maps)",
      "~/figment-analytics/src/app/portfolio/surfup/page.tsx (CPO role, analytics platform, Pacific Beach, Hyatt Regency Waikiki in October 2026, press list)",
      "src/lib/projects.ts (existing gallery card copy)",
      "~/.claude memory project_surfup.md (Scan, Surf, Shaka; no booking wording)",
    ],
  },
  {
    slug: "cafe-maz",
    title: "Café Maz",
    summary:
      "Café Maz is a one-table home café for friends, made by Mazen Abugharbieh, with a bilingual website, a printable menu, a recipe book and six playlists.",
    cardLine: "A one-table home café for friends, with a bilingual brand system and menu.",
    schemaType: "CreativeWork",
    facts: [
      { label: "What", value: "A one-table café", note: "Open whenever you're over" },
      { label: "Since", value: "2026", note: "Est. 2026, as the menu says" },
      { label: "Pieces", value: "Website, menu, recipe book", note: "Plus a flavor lab and six playlists" },
      { label: "Built with", value: "Next.js and Claude", note: "Cinzel, Cormorant and Amiri" },
    ],
    what: [
      "I always offered friends coffee from \"Café Maz\", which meant me walking to the kitchen to make whatever they felt like. After a friend sent me a video of a director who hands guests a menu at his house, the joke became a project.",
      "It is a way of setting the table I grew up at in Amman, where the host decides what the guest needs. The menu is for guests who already know. If you don't, tafaddal.",
    ],
    builtTitle: "What's in it",
    built: [
      {
        heading: "A brand system in two languages",
        body: "The look is a candlelit Levantine lounge: coffee-black background, brass accents, Cinzel for the wordmarks, Amiri for the Arabic and italic Cormorant for the small things. Every page is in English and Arabic, because that is how the house sounds.",
      },
      {
        heading: "Four pieces, one for each moment",
        body: "A one-page website to send guests before they come over, a printable A5 menu with drinks on the front and hookah on the back, a recipe book that stays behind the bar, and a flavor lab where Claude suggests hookah blends from the flavors on the shelf.",
      },
      {
        heading: "Music as architecture",
        body: "Six playlists, one for each mood the café might hold across a day, with a picker on the website so the music fits the room.",
      },
    ],
    hero: {
      src: `${IMG}/cafe-maz/website.webp`,
      alt: "The Café Maz website: the name in brass capitals over its Arabic, on a coffee-black background",
      width: 1600,
      height: 810,
      frame: "wide",
    },
    heroStyle: "framed",
    shots: [
      {
        src: `${IMG}/cafe-maz/print-menu.webp`,
        alt: "The printable Café Maz menu: drinks on one arched card and hookah combos on the other",
        width: 1440,
        height: 836,
        caption: "The print menu, A5 and duplex",
        frame: "wide",
      },
      {
        src: `${IMG}/cafe-maz/come-over.webp`,
        alt: "The Come over section of the Café Maz website, with house hours, the address line and a playlist picker",
        width: 1440,
        height: 836,
        caption: "The welcome, with the playlist picker",
        frame: "wide",
      },
    ],
    link: { href: "/cafe-maz/cafe", label: "Step inside" },
    sameAs: [],
    dateCreated: "2026",
    related: ["figment-forever", "surfup"],
    placeholders: [],
    sources: [
      "src/components/blog/posts/cafe-maz.tsx (the story, the design, the playlists, the four pieces)",
      "src/app/cafe-maz/page.tsx (Est. 2026, the four tiles)",
      "src/app/cafe-maz/layout.tsx (Cinzel, Cormorant Garamond, Amiri)",
      "src/app/api/cafe-maz/flavor-lab/route.ts (the flavor lab asks Claude)",
      "src/lib/projects.ts (existing gallery card copy)",
    ],
  },
  {
    slug: "la-311",
    title: "LA 311 Dashboard",
    summary:
      "The LA 311 Dashboard is an interactive analysis of 369,000+ Los Angeles 311 service requests from early 2025, built end to end by Mazen Abugharbieh.",
    cardLine: "Interactive analytics from 369,000+ City of LA service requests.",
    schemaType: "WebApplication",
    facts: [
      { label: "Data", value: "369,000+ requests", note: "Q1 2025, public open data" },
      { label: "Source", value: "LA Open Data portal", note: "Pulled through the SODA API" },
      { label: "Built with", value: "Next.js and Recharts", note: "Maps in Mapbox GL JS" },
      { label: "Made by", value: "Me, end to end", note: "Data, analysis, design and code" },
    ],
    what: [
      "311 is the City of Los Angeles non-emergency service line. Residents use it to report illegal dumping, graffiti, potholes and more, and every request is logged as public data.",
      "The dashboard breaks 369,000+ requests from the first quarter of 2025 down by type, neighborhood, response time and place, so a journalist, a community organizer or a city official can spot patterns for themselves.",
    ],
    built: [
      {
        heading: "From raw records to small files",
        body: "I pull the records from the City of LA's open data API and aggregate them on the server ahead of time into small static datasets. The page makes no live API calls, so it opens without spinners.",
      },
      {
        heading: "Charts and a map",
        body: "I drew the time series, categories, neighborhoods and resolution times in Recharts. A Mapbox GL JS map clusters the most recent requests across the city and expands a cluster when you click it.",
      },
      {
        heading: "Findings between the charts",
        body: "I wrote the key findings and set them between the charts, so the numbers read as a story instead of a wall of figures.",
      },
    ],
    hero: {
      src: `${IMG}/la-311.webp`,
      alt: "An aerial rendering of a city grid glowing teal where activity is densest",
      width: 1600,
      height: 1066,
      frame: "wide",
    },
    heroStyle: "framed",
    shots: [
      {
        src: `${IMG}/la-311/request-map.webp`,
        alt: "A map of Los Angeles with teal clusters showing where recent 311 service requests were made, from Burbank to Inglewood",
        width: 1140,
        height: 788,
        caption: "Request locations, clustered on a Mapbox map",
        frame: "wide",
      },
    ],
    link: { href: "https://figmentanalytics.com/portfolio/la-311", label: "View project" },
    sameAs: ["https://figmentanalytics.com/portfolio/la-311"],
    related: ["flightpulse", "figment-forge", "figment-analytics"],
    placeholders: [],
    sources: [
      "Maz's answers, 26 Nov 2026 (his part in the work, in his own words; no other names on the gallery)",
      "~/figment-analytics/src/app/portfolio/la-311/page.tsx (369,000+ requests, Q1 2025, SODA API, Recharts, Mapbox GL JS, static aggregations, findings between charts)",
      "~/figment-analytics/src/lib/constants.ts PROJECTS (technologies)",
      "src/lib/projects.ts (existing gallery card copy)",
    ],
  },
  {
    slug: "flightpulse",
    title: "FlightPulse",
    summary:
      "FlightPulse is an interactive flight tracking map of aircraft positions, paths and altitude; Mazen Abugharbieh did its GIS work and built the app.",
    cardLine: "Interactive flight tracking that brings aircraft data to life on the map.",
    schemaType: "WebApplication",
    facts: [
      { label: "What", value: "Flight tracking map", note: "Positions, paths and altitude" },
      { label: "Data", value: "ADSBExchange", note: "A snapshot of public flight data" },
      { label: "Built with", value: "React and TypeScript", note: "Mapbox GL JS" },
      { label: "My part", value: "The GIS and the app", note: "Data with the Figment Analytics team" },
    ],
    what: [
      "FlightPulse turns raw aircraft coordinates into a map you can explore. It shows a snapshot of aircraft activity with each flight's identifier, position, direction and altitude.",
      "The data, extracted with the Figment Analytics team, comes from ADSBExchange, a community-run, publicly available flight tracking network. I did the GIS work and built the app on top of it. Pan, zoom, pick a plane and follow it.",
    ],
    built: [
      {
        heading: "Many aircraft on one map",
        body: "I draw every aircraft marker at once with Mapbox GL JS and a custom map style, and keep panning and zooming smooth.",
      },
      {
        heading: "Paths colored by altitude",
        body: "Flight paths can be switched on and off, with altitude carried along each line and a legend that tells high cruising apart from an approach.",
      },
      {
        heading: "Time and one plane at a time",
        body: "A time slider filters the flights by period, and selecting an aircraft isolates its path and shows its details.",
      },
    ],
    hero: {
      src: `${IMG}/flightpulse/map.webp`,
      alt: "FlightPulse's dark map of the United States with aircraft positions, a side panel of controls and a time slider",
      width: 1600,
      height: 932,
      frame: "wide",
    },
    heroStyle: "framed",
    shots: [],
    link: { href: "https://flightpulse.figmentanalytics.com", label: "Launch app" },
    sameAs: ["https://flightpulse.figmentanalytics.com", "https://figmentanalytics.com/portfolio/flightpulse"],
    related: ["la-311", "figment-forge", "figment-analytics"],
    placeholders: [],
    sources: [
      "Maz's answers, 26 Nov 2026 (his part in the work, in his own words; no other names on the gallery)",
      "~/figment-analytics/src/app/portfolio/flightpulse/page.tsx (features, ADSBExchange, React, TypeScript, Mapbox GL JS)",
      "~/airplane-tracker (the FlightPulse repository: README, src/components/Header.tsx)",
      "src/lib/projects.ts (existing gallery card copy)",
    ],
  },
  {
    slug: "figment-forge",
    title: "Figment Forge",
    summary:
      "Figment Forge is a Power BI retail dashboard Mazen Abugharbieh built pro bono on a real business's anonymized data, with sales forecasts and customer segments.",
    cardLine: "A Power BI retail dashboard with ML forecasts and customer segmentation.",
    schemaType: "CreativeWork",
    facts: [
      { label: "What", value: "Retail dashboard", note: "Six Power BI pages" },
      { label: "Data", value: "Over $1M in revenue", note: "100K+ orders, figures altered" },
      { label: "Built with", value: "Power BI and Python", note: "DAX, SQL and ML forecasts" },
      { label: "Basis", value: "Pro bono", note: "A real retailer agreed to it" },
    ],
    what: [
      "Figment Forge is a portfolio piece built on real data, not a tidy sample set. A retail business agreed to let me build on its sales, inventory and customer records, to show what a small retailer can see when that data lives in one place.",
      "Before anything was published the data was anonymized: dollar amounts were randomized within realistic ranges and product names were replaced with invented ones. The patterns, scale and structure are true to the original.",
    ],
    built: [
      {
        heading: "One pipeline for three kinds of data",
        body: "Sales, inventory and customer data were brought together in a single pipeline, with the Figment Analytics team, before any chart was drawn.",
      },
      {
        heading: "Forecasts in Python",
        body: "Machine learning models in Python, built with the Figment Analytics team, project future sales to help with inventory and marketing plans.",
      },
      {
        heading: "Six pages in Power BI",
        body: "I made the dashboard and every analysis in it: sales performance, brand analysis, customer segmentation, inventory health, trend forecasting and an executive summary, built on over $1M in revenue across 100K+ orders.",
      },
    ],
    hero: {
      src: `${IMG}/figment-forge/dashboard.webp`,
      alt: "The Figment Forge overview page in Power BI: total revenue by year, year over year change and cumulative revenue",
      width: 1500,
      height: 836,
      frame: "wide",
    },
    heroStyle: "framed",
    shots: [],
    link: { href: "https://figmentanalytics.com/portfolio/figment-forge", label: "View project" },
    sameAs: ["https://figmentanalytics.com/portfolio/figment-forge"],
    related: ["la-311", "figment-analytics", "surfup"],
    placeholders: [],
    sources: [
      "Maz's answers, 26 Nov 2026 (his part in the work, in his own words; no other names on the gallery)",
      "~/figment-analytics/src/app/portfolio/figment-forge/page.tsx (pro bono, anonymized, over $1M, 100K+ orders, six pages, Python ML forecasts, Power BI)",
      "~/figment-analytics/src/lib/constants.ts PROJECTS (Power BI, Python, Machine Learning, DAX, SQL)",
      "src/lib/projects.ts (existing gallery card copy)",
    ],
  },
  {
    slug: "figment-gaming",
    title: "Figment Gaming",
    summary:
      "Figment Gaming is a free site of original browser games and companion tools for card and tabletop games, made by Mazen Abugharbieh.",
    cardLine: "Original browser games plus free companion tools for card and tabletop games.",
    schemaType: "WebApplication",
    facts: [
      { label: "What", value: "Games and tools", note: "Everything on it is free" },
      { label: "Began as", value: "A cube drafting tool", note: "And grew one game at a time" },
      { label: "Built with", value: "React 19 and Supabase", note: "On Cloudflare Workers" },
      { label: "Made by", value: "Me", note: "Every game and tool on it" },
    ],
    what: [
      "Figment Gaming is two things under one roof: games of my own for the browser, and free companion tools for card and tabletop games people already play.",
      "It began as a cube drafting tool and grew one game at a time: Runes and Reagents, Runes: Brewstorm, Ink & Knuckles 2, Descent and CubeCraft. I made every one, and I run it.",
    ],
    built: [
      { heading: "One codebase, many games", body: "A React 19 app on Cloudflare Workers runs every game and tool on one account." },
      { heading: "A database written by hand", body: "Supabase Postgres, shaped by 300+ raw SQL migrations instead of an ORM." },
      { heading: "Live rooms", body: "Drafting rooms and duels in real time, with room codes, spectating and reconnection." },
      { heading: "Bots that play", body: "Draft bots follow an archetype, and the fighting game's CPU is tuned by simulation." },
    ],
    hero: {
      src: `${IMG}/figment-gaming/table.webp`,
      alt: "A purple felt play mat on a wooden table, with cards, coins, meeples and a lit candle around it",
      width: 1600,
      height: 905,
      frame: "wide",
    },
    heroStyle: "bleed",
    shots: [],
    mood: { bg: "#130d1d", bg2: "#1b1428", accent: "#f5b02a" },
    moments: [
      {
        src: `${IMG}/figment-gaming/moments/home.webp`,
        alt: "The Figment Gaming home page: Your table for every game, a row of game chips from CubeCraft to Pokémon, and cards for Runes and Reagents and CubeCraft on a purple felt table",
        width: 1600,
        height: 1000,
        caption: "Your table for every game",
        frame: "wide",
      },
      {
        src: `${IMG}/figment-gaming/moments/brewstorm-map.webp`,
        alt: "The Runes: Brewstorm map on a phone: a winding path of numbered levels through the Nearby Forest, from the walls of Emberhollow up into the trees",
        width: 780,
        height: 1688,
        caption: "The Brewstorm map on a phone",
        frame: "phone",
      },
    ],
    cast: {
      people: [
        {
          name: "Truth",
          line: "From Ink & Knuckles 2",
          src: `${IMG}/ink-and-knuckles-2/cast/truth.webp`,
          alt: "Truth, an island warrior with long braids in a teal and cream wrap, a coiled rope at her hip, in a fighting stance",
          width: 804,
          height: 1100,
        },
        {
          name: "Pax",
          line: "From Descent",
          src: `${IMG}/descent/cast/pax.webp`,
          alt: "Pax, with spiky blond hair and a purple bomber jacket, holding up an arcade token",
          width: 359,
          height: 1100,
        },
        {
          name: "Ser Adeline",
          line: "From Runes & Reagents",
          src: `${IMG}/runes-and-reagents/cast/ser-adeline.webp`,
          alt: "Ser Adeline, a knight in silver armour with a blue plume and a blue tabard, her sword raised and a shield with a gold fleur-de-lis",
          width: 764,
          height: 1100,
        },
        {
          name: "Nestor",
          line: "From Runes: Brewstorm",
          src: `${IMG}/runes-brewstorm/cast/nestor-painted.webp`,
          alt: "Nestor, a fox with round glasses in a blue cape and waistcoat, clapping, a bottle of yellow brew at his belt",
          width: 594,
          height: 1067,
        },
      ],
      machines: [
        {
          name: "The Young Dragon",
          line: "From Runes & Reagents",
          src: `${IMG}/runes-and-reagents/cast/young-dragon.webp`,
          alt: "A young red dragon with dark horns and wide wings, a flame curling from its jaws",
          width: 1289,
          height: 1100,
          kind: "standing",
          head: 0.22,
        },
      ],
    },
    link: { href: "https://figmentgaming.com", label: "Play now" },
    sameAs: ["https://figmentgaming.com", "https://figmentanalytics.com/portfolio/figment-gaming"],
    related: ["descent", "runes-brewstorm", "ink-and-knuckles-2"],
    placeholders: [],
    sources: [
      "Maz's answers, 26 Nov 2026 (his part in the work, in his own words; no other names on the gallery)",
      "~/figment-gaming/src/pages/About.tsx (two things under one roof, built by Figment Analytics, began as a cube drafting tool, our games)",
      "~/figment-analytics/src/app/portfolio/figment-gaming/page.tsx (React 19, Cloudflare Workers, Supabase, 300+ raw SQL migrations, Realtime rooms, purpose-built AI)",
      "~/figment-gaming/src/pages/aboutData.ts (own games list)",
      "Moments (15 Dec 2026): the live site through a muted browser, the cookie notice declined: the home page at 1440x900 2x, the Brewstorm map at 390x844 2x (no account)",
      "Cast (15 Dec 2026): one from each game, the same pictures as their own pages (Descent, Ink & Knuckles 2, Runes & Reagents, Runes: Brewstorm)",
      "src/lib/projects.ts (existing gallery card copy)",
    ],
  },
  {
    slug: "runes-and-reagents",
    title: "Runes & Reagents",
    summary:
      "Runes and Reagents is a free alchemy crafting RPG for the browser from Figment Gaming: combine elements, discover recipes, battle and recruit companions.",
    cardLine: "Combine elements, discover recipes, recruit companions and cross into new worlds.",
    schemaType: "VideoGame",
    genre: "Alchemy crafting RPG",
    facts: [
      { label: "Genre", value: "Alchemy crafting RPG", note: "Turn based battles" },
      { label: "Where", value: "In the browser", note: "Free, with cloud saves" },
      { label: "Worlds", value: "Areena, Verdigris, Aurum", note: "Across the Rift and beyond" },
      { label: "Made by", value: "Me", note: "On Figment Gaming" },
    ],
    what: [
      "You play an apprentice alchemist: mix elements into new reagents, work out recipes, fight what lives on the road and recruit companions. It is free and runs in the browser.",
      "It begins in Areena, a world of magic and dragons, and crosses the Rift to Verdigris and Aurum. I made it myself, from the design to the code.",
    ],
    builtTitle: "How it plays",
    built: [
      { heading: "Recipes you work out", body: "Every new mix at the bench goes into your Discoveries, and quests give clues when you are stuck." },
      { heading: "Fights you read", body: "Turn based, with Focus to spend and wind-ups to guard against." },
      { heading: "A party that grows", body: "Dozens of companions join as the story goes, each with their own moves." },
      { heading: "Worlds worth walking twice", body: "A finished chapter makes its world Runebound: sharper fights, better drops." },
    ],
    hero: {
      src: `${IMG}/runes-and-reagents/dragon-battle.webp`,
      alt: "A hooded young alchemist holds a potion as a red dragon breathes fire at their hand",
      width: 1280,
      height: 853,
      frame: "wide",
    },
    heroStyle: "bleed",
    shots: [],
    clip: {
      mp4: `${IMG}/runes-and-reagents/clip/workroom-bench.mp4`,
      webm: `${IMG}/runes-and-reagents/clip/workroom-bench.webm`,
      poster: `${IMG}/runes-and-reagents/clip/workroom-bench-poster.webp`,
      backdrop: `${IMG}/runes-and-reagents/clip/workroom-bench-backdrop.webp`,
      width: 756,
      height: 802,
      alt: "The workroom's bench in Emberhollow: Water and Earth go into the dishes and the result dish already shows Mud, a mix worked out before. Then Fire and Water, an unknown mix: Combine bubbles and a card announces a new discovery, Steam. Then Fire and Air, and the next card: Lightning",
      clear: 1,
    },
    mood: { bg: "#150e09", bg2: "#1f150d", accent: "#e3ad4f" },
    moments: [
      {
        src: `${IMG}/runes-and-reagents/moments/crystal-colossus.webp`,
        alt: "In a cave of blue crystals, Ser Adeline guards in a blue glow beside the apprentice as the Crystal Colossus, glowing orange, winds up a double blow at her",
        width: 1600,
        height: 900,
        caption: "Ser Adeline reads the Crystal Colossus's wind-up",
        frame: "wide",
      },
      {
        src: `${IMG}/runes-and-reagents/moments/magic-discovery.webp`,
        alt: "A new discovery on a phone: Fire, Water and Air make Magic, a rare find, shown large on a blue burst with its name, the mix that made it and the experience it paid",
        width: 786,
        height: 1704,
        caption: "Fire, Water and Air: Magic, a rare find",
        frame: "phone",
      },
    ],
    cast: {
      people: [
        {
          name: "Captain Bess Harrow",
          line: "Splits every purse down the middle",
          src: `${IMG}/runes-and-reagents/cast/captain-bess-harrow.webp`,
          alt: "Captain Bess Harrow, a pirate in a tricorn hat and a navy coat with gold trim, a cutlass in one hand and a coil of rope and a hook on her shoulder",
          width: 707,
          height: 1100,
        },
        {
          name: "Ser Adeline",
          line: "A wall with a sword",
          src: `${IMG}/runes-and-reagents/cast/ser-adeline.webp`,
          alt: "Ser Adeline, a knight in silver armour with a blue plume and a blue tabard, her sword raised and a shield with a gold fleur-de-lis",
          width: 764,
          height: 1100,
        },
        {
          name: "Brother Caedmon",
          line: "Certainty in white and gold",
          src: `${IMG}/runes-and-reagents/cast/brother-caedmon.webp`,
          alt: "Brother Caedmon, a paladin in white and gold armour with a sun on his chest, holding a great hammer",
          width: 563,
          height: 1100,
        },
        {
          name: "Wren",
          line: "Never in the same place twice",
          src: `${IMG}/runes-and-reagents/cast/wren.webp`,
          alt: "Wren, a ranger in a green hood and cloak, an arrow on her longbow",
          width: 785,
          height: 1100,
        },
      ],
      machines: [
        {
          name: "The Young Dragon",
          line: "Hatched in the Volcanic Wastes",
          src: `${IMG}/runes-and-reagents/cast/young-dragon.webp`,
          alt: "A young red dragon with dark horns and wide wings, a flame curling from its jaws",
          width: 1289,
          height: 1100,
          kind: "standing",
          head: 0.22,
        },
      ],
    },
    link: { href: "https://figmentgaming.com/runes", label: "Play it" },
    sameAs: ["https://figmentgaming.com/runes"],
    related: ["runes-brewstorm", "ink-and-knuckles-2", "figment-gaming"],
    placeholders: [],
    sources: [
      "Maz's answers, 26 Nov 2026 (his part in the work, in his own words; no other names on the gallery)",
      "~/figment-gaming/src/config/runesSeo.ts (pitch, crawler body, worlds, screenshots and their alt text)",
      "~/figment-gaming/src/games/runes/data/aurumNames.ts (Aurum, Lustre)",
      "~/figment-gaming/src/games/runes/data/partyMembers.ts and companionNames.ts (companion names and lines), docs/LORE.md (all four are Emberhollow companions)",
      "~/figment-gaming/src/games/runes/data/encounters.ts (Young Dragon of the Volcanic Wastes; Celestial Dragon, Crystal Colossus and Goblin Warchief, Chapter 1 bosses)",
      "~/figment-gaming/src/games/runes/data/abilities.ts, engine/battle (Focus, wind-ups, Guard)",
      "Clip and moments (15 Dec 2026, re-filmed the same day; Maz: about combining, not fighting): filmed from origin/master on the dev server through a muted browser, on a local page that builds a new save in memory and opens the game's own workroom (no sign in, nothing saved; not committed). Seventeen early finds made first through the play hook, so the satchel fills three rows and Mud is a known recipe. The clip is real taps on the satchel and Combine at 1340x1100, recorded in real time through the browser's own screencast (no stepped clock; a frame the screencast sent late is mixed with the next by time, never held) at 30 fps, cropped to the workroom panel from its painted band down to the third row. For the film the band's title and fact chips are hidden and its own painting is shown closer on its right side (the candle, the window and the still), so no empty wall sits where the title was; the phone hero's site bar sits over the clip's top. Order: Mud remade (its ghost in the result dish), then Steam and Lightning discovered. Under the last discovery card the save is put back to where the clip began, so it loops on the same bench; its last 0.4 s blended into the frames before its first. 21.5 s. The Crystal Colossus moment is a single frame from a real fight (frame by frame on Chrome's virtual clock, health raised so the fight runs on). The Magic moment is the game's own discovery card on a 393x852 phone at 2x, its mix made through the play hook",
      "Cast (15 Dec 2026): the game's own battle figures (public/images/runes/images/battle_sprites, live copies checked equal to git) from their 2048 masters (~/Downloads/Runes Art/audit_1205/redraw/ch1_out/fig, the 5 Dec slim redraw that ships), feet on one edge at one scale. The Young Dragon is its shipped encounter art (512) enlarged once. Wizard and Druid left out (old), Fairy (small), and the secret companions",
      "src/lib/projects.ts (existing gallery card copy)",
    ],
  },
  {
    slug: "runes-brewstorm",
    title: "Runes: Brewstorm",
    summary:
      "Runes: Brewstorm is a free match-3 puzzle game for the browser from Figment Gaming, set in the world of Runes and Reagents, now in early access.",
    cardLine: "A free match-3 in the browser, set in the world of Runes and Reagents.",
    schemaType: "VideoGame",
    genre: "Match-3 puzzle",
    facts: [
      { label: "Genre", value: "Match-3 puzzle", note: "Levels with goals, rescues and bosses" },
      { label: "Where", value: "In the browser", note: "Free, no account, no download" },
      { label: "Status", value: "Early access", note: "The first regions are open" },
      { label: "Built with", value: "PixiJS and React", note: "Made by me, on Figment Gaming" },
    ],
    what: [
      "Nestor the fox carves puzzle boards, and the runes on them are real: a brew made on the board goes off for real a few paces away.",
      "Each level has a goal: collect pieces, clear moss and vines, rescue a local or drive off a boss. I made it myself, from the design to the code.",
    ],
    builtTitle: "How it plays",
    built: [
      { heading: "Only Runes brew", body: "Four in a line make a Rune. Push a Rune into another element and they brew, like Fire and Water making Steam." },
      { heading: "Rescues and bosses", body: "Matches push fire, floods and vines back from a local, and each region's boss marks the pieces it will hit next." },
      { heading: "Tuned by a bot", body: "A bot fitted to real players plays every level to set how hard it is." },
      { heading: "Kind to a phone", body: "It plays upright with a finger or a mouse, with a battery saver for long sittings." },
    ],
    hero: {
      src: `${IMG}/runes-brewstorm/key-art.webp`,
      alt: "Nestor the fox lifts a carved puzzle board in a forest glade as a rainbow storm of runes and bottled brews pours toward a vine-covered stag",
      width: 1600,
      height: 600,
      frame: "wide",
    },
    heroStyle: "bleed",
    shots: [],
    clip: {
      mp4: `${IMG}/runes-brewstorm/clip/nettlecrown-vines.mp4`,
      webm: `${IMG}/runes-brewstorm/clip/nettlecrown-vines.webm`,
      poster: `${IMG}/runes-brewstorm/clip/nettlecrown-vines-poster.webp`,
      backdrop: `${IMG}/runes-brewstorm/clip/nettlecrown-vines-backdrop.webp`,
      width: 720,
      height: 1180,
      alt: "Old Nettlecrown, a grey stag with vines on his back, stands over Nila in a forest glade while the board below is played, its outer rows tinted green behind the pieces where his vines have crept in",
      clear: 1,
    },
    mood: { bg: "#0d1710", bg2: "#132116", accent: "#ffd56b" },
    moments: [
      {
        src: `${IMG}/runes-brewstorm/moments/saltjaw-lunge-2.webp`,
        alt: "Saltjaw, a green sea serpent with a hook in its jaw, lunges out of the sea at Gus in his fishing boat, above a board on the sand",
        width: 1179,
        height: 1050,
        caption: "Saltjaw, the Sunken Coast's boss",
        frame: "wide",
      },
      {
        src: `${IMG}/runes-brewstorm/moments/smokehouse-kofi.webp`,
        alt: "A rescue on the Sunken Coast: fire burns through Kofi's smokehouse above the board, and a lower row of the board glows orange behind the pieces where the flames have reached",
        width: 780,
        height: 1688,
        caption: "A rescue in Kofi's smokehouse",
        frame: "phone",
      },
    ],
    cast: {
      people: [
        {
          name: "The apprentice",
          line: "You, as him or her",
          src: `${IMG}/runes-brewstorm/cast/apprentice-boy-painted.webp`,
          alt: "The apprentice as a boy, waving, with brown hair under a violet hood, a teal tunic, a satchel and a blue vial",
          width: 635,
          height: 892,
          back: false,
        },
        {
          name: "Nestor",
          line: "Carves the puzzle boards",
          src: `${IMG}/runes-brewstorm/cast/nestor-painted.webp`,
          alt: "Nestor, a fox with round glasses in a blue cape and waistcoat, clapping, a bottle of yellow brew at his belt",
          width: 594,
          height: 1067,
        },
        {
          name: "The apprentice",
          line: "You, as him or her",
          sameName: true,
          src: `${IMG}/runes-brewstorm/cast/apprentice-girl-painted.webp`,
          alt: "The apprentice as a girl, waving, with long brown hair under a violet hood, a teal tunic, a satchel and a blue vial",
          width: 565,
          height: 844,
          back: false,
        },
      ],
      machines: [
        {
          name: "Old Nettlecrown",
          line: "The Forest's boss",
          src: `${IMG}/runes-brewstorm/cast/old-nettlecrown-painted.webp`,
          alt: "Old Nettlecrown, a grey stag facing out, his wide antlers grown with leaves and white flowers and his back covered in moss",
          width: 1173,
          height: 1100,
          kind: "standing",
          head: 0.5,
        },
      ],
    },
    link: { href: "https://figmentgaming.com/brewstorm", label: "Play it" },
    sameAs: ["https://figmentgaming.com/brewstorm"],
    dateCreated: "2026-10-28",
    related: ["runes-and-reagents", "ink-and-knuckles-2", "figment-gaming"],
    placeholders: [],
    sources: [
      "Maz's answers, 26 Nov 2026 (his part in the work, in his own words; no other names on the gallery)",
      "~/figment-gaming/src/config/brewstorm.ts (title, route, pitch, early access line, wide card art)",
      "~/figment-gaming/src/config/brewstormSeo.ts (story, how brewing works, rescues, bosses, play on any screen)",
      "~/figment-gaming/docs/match3/DESIGN.md (started 28 Oct 2026; brews read Runes' one-result table)",
      "~/figment-gaming/docs/match3/BOT_CALIBRATION.md (bot fitted to real players' results)",
      "~/figment-gaming/docs/match3/BATTERY.md (battery and heat measured on a slowed phone profile)",
      "~/figment-gaming/package.json (pixi.js)",
      "~/figment-gaming/public/images/guides/brewstorm/* (board, rescue, boss, map screenshots, no longer shown)",
      "Clip and moments (15 Dec 2026): filmed from origin/master on the dev harness (src/games/brewline/dev/, local saves only, no sign in) at 393x852 through a muted browser, the clip at 2x frame by frame on a paused clock, the moments at 3x. The game's own bot plays (the play hook's autoplay); the boss's health is topped up so the fight runs on; hints and new brew cards marked as seen. The clip is the stage and the board of level 25 (Old Nettlecrown), 8.3 s, its last 0.4 s blended into the frames before its first. Moments: level 225 (Saltjaw) and level 211 (Kofi's smokehouse rescue), contrast or brightness a few percent. Re-filmed 15 Dec 2026 (Maz: the vines' see-through green over the gems made them hard to read) on release 455 (b5d0af2e7, the danger's tint behind the pieces): level 25 and level 211 again, the danger's meter set through the play hook's patch so the vines reach two or three rows in and the fire two, and put back when the bot's moves took it under half way or near the brink. Nila, Gus and Kofi are named in the game's own HUD. Level 211 re-filmed 16 Dec 2026 (Maz: Kofi looked see-through): an empty code drawn layer behind him carried the fire glow's additive blend onto his drawing, fixed in the game (stageView.ts skipEmptyGraphics) and filmed on that build, probe frame p004 at 3x, smokehouse-kofi.webp. Level 225 re-filmed 16 Dec 2026 (Maz: Saltjaw's teeth were see-through): the cutout of seven of his stills had taken the white of his teeth with the background, fixed in the game's pictures (new names, saltjaw_*_t2.webp) and filmed on that build with the danger's meter high so Gus is worried as before, probe frame p025 at 3x, saltjaw-lunge.webp. Filmed again 17 Dec 2026 on Saltjaw's hand-retouched teeth (saltjaw_*_t6.webp), probe frame p031 at 3x, saltjaw-lunge-2.webp",
      "Cast (15 Dec 2026): the game's own painted art, so the band matches the screens. The apprentices are the map avatars at full size (~/Downloads/Runes Art/brewline_map/cut/ps/avatar_girl.png and avatar_boy.png, shipped small as public/images/brewline/map/forest/avatar_*.webp), Nestor is the win screen's clap (public/images/brewline/win/nestor_clap.webp), Old Nettlecrown is his boss key art (~/Downloads/Runes Art/brewline_boss/review/nettlecrown_key_dark.png, the stage sprites' look) cut from its dark ground by Apple Vision. \"Your apprentice\" with a girl or boy look is the game's own wording (ui/ApprenticePick.tsx); Nestor carves the boards (brewstormSeo.ts); Old Nettlecrown is the Forest's boss",
    ],
  },
  {
    slug: "ink-and-knuckles-2",
    title: "Ink & Knuckles 2",
    summary:
      "Ink & Knuckles 2 is a free one on one fighting game for the browser from Figment Gaming, with Arcade, Training and Combo Trials.",
    cardLine: "A free one on one fighting game in the browser, with fighters from across Runes and Reagents.",
    schemaType: "VideoGame",
    genre: "Fighting",
    facts: [
      { label: "Genre", value: "One on one fighter", note: "Single player against the CPU" },
      { label: "Where", value: "In the browser", note: "Keyboard, game pad or touch" },
      { label: "Modes", value: "Arcade, Training, Combo Trials", note: "No account needed" },
      { label: "Built with", value: "Canvas and React", note: "Made by me, on Figment Gaming" },
    ],
    what: [
      "A free fighting game in the browser against the CPU: pick a fighter and a stage, and climb a ladder that gets tougher as you go.",
      "The roster comes from every chapter of Runes and Reagents, each fighter with their own moves, supers and finishers. I made it myself, from the design to the code.",
    ],
    builtTitle: "How it plays",
    built: [
      { heading: "Every move animated", body: "Every fighter and every stage has a look of its own, and supers cut in across the screen." },
      { heading: "A fair CPU", body: "Tuned by simulation, so every fighter wins about half its matches." },
      { heading: "Any controller", body: "A keyboard, a game pad or touch, with a command list for every move." },
      { heading: "Three ways in", body: "Arcade, Training and Combo Trials, with no account needed." },
    ],
    hero: {
      src: `${IMG}/ink-and-knuckles-2/key-art.webp`,
      alt: "Fighters squaring off across a split city skyline at night, a blue side with a police brawler and a schoolgirl, a purple side under a full moon",
      width: 1600,
      height: 600,
      frame: "wide",
    },
    heroStyle: "bleed",
    shots: [],
    clip: {
      mp4: `${IMG}/ink-and-knuckles-2/clip/truth-alchemist.mp4`,
      webm: `${IMG}/ink-and-knuckles-2/clip/truth-alchemist.webm`,
      poster: `${IMG}/ink-and-knuckles-2/clip/truth-alchemist-poster.webp`,
      backdrop: `${IMG}/ink-and-knuckles-2/clip/truth-alchemist-backdrop.webp`,
      width: 960,
      height: 720,
      alt: "Truth and the Alchemist trade blows in a sunlit market square, with supers, a swirl of fire and water and a golden lasso",
      clear: 1,
    },
    mood: { bg: "#0d0c1a", bg2: "#141327", accent: "#ffd23f" },
    moments: [
      {
        src: `${IMG}/ink-and-knuckles-2/moments/fire-and-water.webp`,
        alt: "A swirl of fire and water fills the market square as the Alchemist's super lands on Truth for five hits",
        width: 1600,
        height: 900,
        caption: "The Alchemist's super lands",
        frame: "wide",
      },
      {
        src: `${IMG}/ink-and-knuckles-2/moments/truth-cut-in.webp`,
        alt: "Truth's super cuts in across the screen: a close-up of her with the Oath Cord coiled in her fist",
        width: 1600,
        height: 900,
        caption: "Truth's super cuts in",
        frame: "wide",
      },
    ],
    cast: {
      people: [
        {
          name: "Hala",
          line: "The longest reach in the room",
          src: `${IMG}/ink-and-knuckles-2/cast/hala.webp`,
          alt: "Hala, in a hijab, light armor and a starry navy cloak, holding a long glaive",
          width: 1018,
          height: 1100,
        },
        {
          name: "Truth",
          line: "The island warrior with the Oath Cord",
          src: `${IMG}/ink-and-knuckles-2/cast/truth.webp`,
          alt: "Truth, an island warrior with long braids in a teal and cream wrap, a coiled rope at her hip, in a fighting stance",
          width: 804,
          height: 1100,
        },
        {
          name: "Haymaker",
          line: "Farm strong and very polite",
          src: `${IMG}/ink-and-knuckles-2/cast/haymaker.webp`,
          alt: "Haymaker, in a white shirt and rolled jeans, throwing a punch",
          width: 774,
          height: 1100,
        },
        {
          name: "Golden Hour",
          line: "Lights the fires he puts out",
          src: `${IMG}/ink-and-knuckles-2/cast/golden-hour.webp`,
          alt: "Golden Hour, a firefighter in a black and gold turnout coat and helmet, in a fighting stance",
          width: 803,
          height: 1100,
        },
      ],
      machines: [
        {
          name: "The Salt Baron",
          line: "Smuggler king of the harbor",
          src: `${IMG}/ink-and-knuckles-2/cast/the-salt-baron.webp`,
          alt: "The Salt Baron, a grinning harbor captain in a navy greatcoat with gold buttons, a fist raised",
          width: 943,
          height: 1100,
          kind: "standing",
          head: 0.45,
        },
      ],
    },
    link: { href: "https://figmentgaming.com/ink-and-knuckles-2", label: "Play it" },
    sameAs: ["https://figmentgaming.com/ink-and-knuckles-2"],
    related: ["runes-and-reagents", "runes-brewstorm", "figment-gaming"],
    placeholders: [],
    sources: [
      "Clip and moments (15 Dec 2026): an Arcade bout filmed from origin/master on the dev server (/ink-and-knuckles-2) at 1280x720, 2x, frame by frame on a paused clock through a muted browser. Truth picked, the ladder brought the Alchemist; the CPU plays both sides (the frame budget harness's own auto hook), ink kept full so supers come, health topped up so the bout runs on. The clip is a 4:3 window panning with the pair, 9.5 s, its last 0.4 s blended into the frames before its first. The moments are two full frames",
      "Cast (15 Dec 2026): the game's own select renders (art.figmentgaming.com .../cabinet/ink2/select/*.webp, v11), trimmed. Names from engine/fighters.ts, lines from each fighter's epithet (ik2/lore/aurumHeroes.ts, aurumVillains.ts, areena.ts). Full Stop and the Rooftop DJ left out (young); Volume 2's secret house and Story Mode's boss left out",
      "Maz's answers, 26 Nov 2026 (his part in the work, in his own words; no other names on the gallery)",
      "~/figment-gaming/src/config/ink2.ts (title, route, pitch)",
      "~/figment-gaming/src/config/gamesSeo.ts (crawler body: single player against the CPU, crossover roster, arcade ladder; genre Fighting)",
      "~/figment-gaming/src/pages/About.tsx (fighters and painted stages drawn by us, keyboard, game pad or touch, no account)",
      "~/figment-analytics/src/app/portfolio/figment-gaming/page.tsx (CPU tuned by simulation, about half its matches)",
      "~/figment-gaming/src/games/runes/minigames/inkAndKnuckles (canvas rendering)",
      "~/figment-gaming/public/images/guides/*ink-and-knuckles-2* (screenshots)",
    ],
  },
  {
    slug: "descent",
    title: "Descent",
    summary:
      "Descent is a free vertical shooter for the browser from Figment Gaming: fly a courier up the Anchor's tether, sector by sector, now in early access.",
    cardLine: "A free vertical shooter in the browser, flown up the Anchor's tether sector by sector.",
    schemaType: "VideoGame",
    genre: "Vertical shooter",
    facts: [
      { label: "Genre", value: "Vertical shooter", note: "A legend at the top of every sector" },
      { label: "Where", value: "In the browser", note: "Free, no account, no download" },
      { label: "Status", value: "Early access", note: "Open since 2 December 2026" },
      { label: "Built with", value: "Canvas and React", note: "Made by me, on Figment Gaming" },
    ],
    what: [
      "Fly one of Yan's couriers up the Anchor's tether, sector by sector, through places from the freight line's rails to the cranes of Tidewall Docks. Each sector ends with its legend, a machine with a signature move, always warned before it lands.",
      "It began on Pax's arcade cabinet in Runes and Reagents and opened in early access on 2 December 2026. I made it myself, from the design to the code.",
    ],
    builtTitle: "How it plays",
    built: [
      { heading: "Two guns and Yan's reel", body: "Swap between two guns, and take one of Yan's three picks as each wave comes in." },
      { heading: "Six pilots", body: "The Blackout's own, each with a special to fire when it charges." },
      { heading: "Nadia's yard", body: "Salvage buys ships, drones, mods and paint. Nothing costs money." },
      { heading: "The boards", body: "Today's climb sends everyone the same waves, with a board for the day and one for all time." },
    ],
    hero: {
      src: `${IMG}/descent/key-art.webp`,
      alt: "Three of Yan's courier ships fire along a quay at Tidewall Docks toward a great brass machine in a ring of dishes, with cargo barges, cranes and drones around them",
      width: 1200,
      height: 630,
      frame: "wide",
    },
    heroStyle: "bleed",
    shots: [],
    clip: {
      mp4: `${IMG}/descent/clip/harbormaster-dodge.mp4`,
      webm: `${IMG}/descent/clip/harbormaster-dodge.webm`,
      poster: `${IMG}/descent/clip/harbormaster-dodge-poster.webp`,
      backdrop: `${IMG}/descent/clip/harbormaster-dodge-backdrop.webp`,
      width: 720,
      height: 1558,
      alt: "Close on a fight in Tidewall Docks: a courier weaves under the Harbormaster, a brass machine with a ship's wheel in a ring of light, slipping between the arcs of its shots, then opens the Snare, catches its white rounds and throws them back into it",
      clear: 0.7,
    },
    mood: { bg: "#0b1520", bg2: "#101d2b", accent: "#e9b658" },
    moments: [
      {
        src: `${IMG}/descent/moments/deadman.webp`,
        alt: "The Deadman, a brass machine with a red core and four burning exhausts, rides his line of armored cars across the freight line while a courier's shots climb toward him",
        width: 1170,
        height: 1050,
        caption: "The Deadman, the freight line's legend",
        frame: "wide",
      },
      {
        src: `${IMG}/descent/moments/the-stack.webp`,
        alt: "A courier at the bottom of the screen under a dense wave of brass machines and glowing shots over the stacked containers of the stack",
        width: 780,
        height: 1688,
        caption: "A wave over the stack",
        frame: "phone",
      },
    ],
    cast: {
      people: [
        {
          name: "Nadia",
          line: "Salvage runner",
          src: `${IMG}/descent/cast/nadia.webp`,
          alt: "Nadia, a raven in a charcoal work jacket, a crowbar on her shoulder and a coil of cable across her chest",
          width: 441,
          height: 900,
        },
        {
          name: "Pax",
          line: "Arcade keeper",
          src: `${IMG}/descent/cast/pax.webp`,
          alt: "Pax, with spiky blond hair and a purple bomber jacket, holding up an arcade token",
          width: 359,
          height: 1100,
        },
        {
          name: "Suki",
          line: "Night trader",
          src: `${IMG}/descent/cast/suki.webp`,
          alt: "Suki, a gecko in a navy hooded cloak, holding up a lit paper lantern",
          width: 553,
          height: 1100,
        },
        {
          name: "Bez",
          line: "Noodle cook",
          src: `${IMG}/descent/cast/bez.webp`,
          alt: "Bez, a beaver in a navy chef's jacket and a cream apron, with a ladle and a bowl of noodle soup",
          width: 608,
          height: 1100,
        },
      ],
      machines: [
        {
          name: "The Deadman",
          line: "The freight line's legend",
          src: `${IMG}/descent/cast/the-deadman.webp`,
          alt: "The Deadman, a brass machine with a red core and four burning exhausts, seen from above",
          width: 420,
          height: 452,
          kind: "flying",
        },
      ],
    },
    link: { href: "https://figmentgaming.com/minigames/descent", label: "Play it" },
    sameAs: ["https://figmentgaming.com/minigames/descent"],
    related: ["runes-brewstorm", "ink-and-knuckles-2", "figment-gaming"],
    placeholders: [],
    sources: [
      "Maz's yes, 14 Dec 2026 (a card and a page like Ink & Knuckles 2, marked early access)",
      "Maz's answers, 26 Nov 2026 (his part in the work, in his own words; no other names on the gallery)",
      "~/figment-gaming/src/games/minigames/descent/title.ts (title, route, CLIMB_LINE)",
      "~/figment-gaming/src/config/figmentMinigames.ts (early access since 2 Dec 2026, scores and progress cleared)",
      "~/figment-gaming/src/config/figmentMinigamesSeo.ts and descentLaunchSeo.ts (vertical shooter, no account, legends warned, the Snare, boards, cabinet origin)",
      "~/figment-gaming/docs/runes/CANON.md 'Descent on its own' (painted places, voice lines, Yan's reel and three picks, guns found on the reel, no stewards or top of the Anchor named)",
      "~/figment-gaming/src/games/minigames/descent: ships.ts (the yard's ships, upgrade tracks, tricks), pilots.ts, reel.ts, leaderboard.ts, backdrop.ts, bay.ts, mods.ts, ClimbGame.tsx (canvas)",
      "~/figment-gaming/public/images/og/figment-minigames.jpg (key art: the game's own ships, machines and Tidewall Docks, the hub's link picture)",
      "Meet the cast (Maz's yes, 14 Dec 2026): names and trades from pilots.ts PILOTS; the Deadman as the freight line's legend from figmentMinigamesSeo.ts",
      "Clip and moments (Maz's yes, 14 Dec 2026): filmed from origin/master on the dev server (/dev/descent) at 390x844, 2x for the clip and 3x for the stills, frame by frame on a paused clock through a muted browser. Staged with the dev hooks: Nadia flying, Storm Lance and Spark Bolts at level 4, lives held at three, the legend's health and the score held still, the courier stepping out of the legend's lanes and off the hook's line as a pilot would, and, for the moments only, enemy shots touching it cleared, so no hit lands on camera. The clip was re-filmed on 15 Dec 2026 (Maz: the ship sat on its path and took every shot) at 3x with the game's HTML HUD hidden: the courier is flown through a real finger on the field, steered through the gaps in the Harbormaster's shots a few frames ahead so they pass close (the game's own graze sparks and +40s), and once it lifts the finger near the white live rounds so the Snare opens and catches them, then touches again to throw the Backfire into the Harbormaster. No shot is taken away; the closest any shot comes to the courier in the loop is 11 units past its edge (a hit is under 4.5). The hook is held back and no lane comes down, and a container about to land on the courier is taken away, as in the earlier clip. It is cropped close (277 by 600 of the 390 by 844 screen, panning with the pair, leaning to the courier) and runs 11.2 s, its last 0.4 s blended into the frames before its first so it loops. Light grade only (brightness and contrast a few percent). The Harbormaster is already named in figmentMinigamesSeo.ts",
      "Cast art, the shipped look: Pax, Suki and Bez from the cast library's fullbody.png, the paintings their Descent loops were animated from; Nadia from frame one of nadia_sheet_h1_raw.png (bird_audit/nadia_hands/descent), the hands look Descent ships as nadia_h1_sheet.webp since 8 Dec 2026; the Deadman from frame one of the art bucket's foes/the_deadman.webp",
    ],
  },
]

/** Every project in ALL_PROJECTS, by title, to the slug of its page */
export const PROJECT_SLUGS: Record<string, string> = {
  "Figment Analytics": "figment-analytics",
  "Figment Forever": "figment-forever",
  SurfUp: "surfup",
  "Café Maz": "cafe-maz",
  "LA 311 Dashboard": "la-311",
  FlightPulse: "flightpulse",
  "Figment Forge": "figment-forge",
  "Figment Gaming": "figment-gaming",
  "Runes & Reagents": "runes-and-reagents",
  "Runes: Brewstorm": "runes-brewstorm",
  "Ink & Knuckles 2": "ink-and-knuckles-2",
  Descent: "descent",
}
