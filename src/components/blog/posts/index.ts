import type { ComponentType } from "react"
import { CafeMaz } from "./cafe-maz"
import { TopTenVideoGames } from "./top-10-video-games"
import { CafePour } from "../cafe-pour"

export const POST_CONTENT: Record<string, ComponentType> = {
  "cafe-maz": CafeMaz,
  "top-10-video-games": TopTenVideoGames,
}

// A post that opens on something other than its picture: the café post opens on the espresso pour. The
// picture stays the post's card where it is shared.
export const POST_HERO: Record<string, ComponentType> = {
  "cafe-maz": CafePour,
}
