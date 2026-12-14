/**
 * Static seed data and constants.
 * Generated relative to "now" on first load and on Reset demo.
 * All offers/times are computed at runtime so we always have fresh
 * "next 7 days" slots anchored to the current time.
 */

import type { Member, OfferLevel, OfferDuration } from "./types"

// ── Members ──────────────────────────────────────────────────────────────────

export const MEMBERS: Member[] = [
  {
    id: "aarav",
    name: "Aarav Sharma",
    rollNo: "2601040073",
    ownOfferIds: [],
  },
  {
    id: "priya",
    name: "Priya Nair",
    rollNo: "",
    ownOfferIds: [],
  },
  {
    id: "rohan",
    name: "Rohan Verma",
    rollNo: "",
    ownOfferIds: [],
  },
  {
    id: "ananya",
    name: "Ananya Iyer",
    rollNo: "",
    ownOfferIds: [],
  },
  {
    id: "kabir",
    name: "Kabir Das",
    rollNo: "",
    ownOfferIds: [],
  },
  {
    id: "ayush",
    name: "Ayush Kumar",
    rollNo: "2601040072",
    ownOfferIds: [],
  },
] as const

export const MEMBER_MAP: Record<Member["id"], Member> = MEMBERS.reduce(
  (acc, m) => ({ ...acc, [m.id]: m }),
  {} as Record<Member["id"], Member>
)

// ── Offer categories & levels ────────────────────────────────────────────────

export const CATEGORIES = [
  "Programming",
  "Design",
  "Music",
  "Languages",
  "Academics",
  "Data Science",
] as const

export const LEVELS: OfferLevel[] = ["Beginner", "Intermediate", "Advanced"]

export const DURATIONS: OfferDuration[] = ["30", "60"]

// ── Booking rules ───────────────────────────────────────────────────────────

export const MAX_ACTIVE_BOOKINGS = 3  // status must be "booked"

// ── localStorage ──────────────────────────────────────────────────────────────

export const STORAGE_KEY = "skillswap-app-v1"
export const STORAGE_VERSION = 1

// ── Time utils ────────────────────────────────────────────────────────-------

/** Minutes in 2 hours */
export const TWO_HOURS_MS = 2 * 60 * 60 * 1000

/** 7 days in ms */
export const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000

/** Default cost for new offers */
export const DEFAULT_COST = 3

/** Default duration for new offers */
export const DEFAULT_DURATION: OfferDuration = "60"