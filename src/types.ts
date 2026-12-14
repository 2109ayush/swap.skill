/**
 * TypeScript types for the SkillSwap application.
 * All types are pure (no React dependencies) so they can be used
 * in both logic modules and React components.
 */

import type { JSX } from "react"

// ---------------------------------------------------------------------------
// Member
// ---------------------------------------------------------------------------

export type Member =
  | { id: "aarav"; name: "Aarav Sharma"; rollNo: "2601040073"; ownOfferIds: string[] }
  | { id: "priya"; name: "Priya Nair"; rollNo: ""; ownOfferIds: string[] }
  | { id: "rohan"; name: "Rohan Verma"; rollNo: ""; ownOfferIds: string[] }
  | { id: "ananya"; name: "Ananya Iyer"; rollNo: ""; ownOfferIds: string[] }
  | { id: "kabir"; name: "Kabir Das"; rollNo: ""; ownOfferIds: string[] }
  | { id: "ayush"; name: "Ayush Kumar"; rollNo: "2601040072"; ownOfferIds: string[] }

// ---------------------------------------------------------------------------
// Offer (what a mentor posts)
// ---------------------------------------------------------------------------

export type OfferLevel = "Beginner" | "Intermediate" | "Advanced"
export type OfferDuration = "30" | "60"

export type Offer = {
  id: string
  mentorId: Member["id"]
  title: string
  category: "Programming" | "Design" | "Music" | "Languages" | "Academics" | "Data Science"
  level: OfferLevel
  duration: OfferDuration
  cost: 1 | 2 | 3 | 4 | 5
  slots: OfferSlot[]  // time slots
  averageRating: number
  ratingCount: number
  createdAt: number  // unix ms
}

// OfferSlot represents a single time slot for an offer
export type OfferSlot = {
  id: string
  offerId: Offer["id"]
  start: number  // unix ms
  end: number    // unix ms
  capacity: number  // max bookings per slot
  bookedBy: Member["id"] | null  // null = available, otherwise id of booker
}

// ---------------------------------------------------------------------------
// Booking (a learner's reservation of a slot)
// ---------------------------------------------------------------------------

export type BookingStatus = "booked" | "completed" | "cancelled"

export type Booking = {
  id: string              // unique booking ID (e.g. "bk-1234")
  slotId: OfferSlot["id"]
  learnerId: Member["id"]
  offerId: Offer["id"]
  mentorId: Offer["mentorId"]
  status: BookingStatus
  bookingId: string       // the unique ID shown to users
  createdAt: number
  completedAt?: number
  cancelledAt?: number
}

// ---------------------------------------------------------------------------
// Ledger entry (transaction history)
// ---------------------------------------------------------------------------

export type LedgerEntry = {
  id: string
  memberId: Member["id"]
  type: "booking" | "refund" | "earning"
  amount: number  // signed: negative for spending, positive for earning
  date: string    // ISO date string (YYYY-MM-DD)
  time: string    // ISO time string (HH:MM)
  bookingId?: string
  skillTitle: string
}

// ---------------------------------------------------------------------------
// Wallet state (derived; never stored directly)
// ---------------------------------------------------------------------------

export type WalletState = {
  balance: number   // = 10 + sum of ledger entries for this member
  totalEarned: number
  totalSpent: number
  reconciliationOk: boolean  // balance always equals 10 + ledger sum
}

// ---------------------------------------------------------------------------
// App state (per-member, persisted in localStorage)
// ---------------------------------------------------------------------------

export type AppState = {
  member: Member
  offers: Offer[]
  bookings: Booking[]
  ledger: LedgerEntry[]
  version: number  // for localStorage versioning / recovery
}

// ---------------------------------------------------------------------------
// Filter & Sort options (used by UI, pure TS)
// ---------------------------------------------------------------------------

export type FilterOptions = {
  search?: string      // match against title or mentor name
  category?: Offer["category"]
  level?: Offer["level"]
}

export type SortOptions = {
  by: "cost" | "rating"
  direction: "asc" | "desc"
}

// ---------------------------------------------------------------------------
// Cancellation/refund result
// ---------------------------------------------------------------------------

export type CancelResult = {
  success: boolean
  refundAmount: number  // credits refunded (0 if not allowed)
  message: string
  reason?: "not_booked" | "past_session" | "already_cancelled" | "within_2hrs" | "full_refund" | "half_refund"
}

// ---------------------------------------------------------------------------
// Completion result
// ---------------------------------------------------------------------------

export type CompleteResult =
  | { success: true; message: string }
  | { success: false; message: string; reason: "not_booked" | "already_completed" | "already_cancelled" | "before_start" }

// ---------------------------------------------------------------------------
// Rating result
// ---------------------------------------------------------------------------

export type RateResult = {
  success: boolean
  message: string
  reason?: "not_completed" | "already_rated" | "invalid_rating"
}

// ---------------------------------------------------------------------------
// Offer creation result
// ---------------------------------------------------------------------------

export type CreateOfferResult = {
  success: boolean
  message: string
  reason?: "empty_fields" | "invalid_duration" | "invalid_cost" | "no_slots" | "overlapping" | "past_or_duplicate" | "beyond_7days"
}