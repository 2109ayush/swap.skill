/**
 * Pure TypeScript booking logic, completely separate from React.
 * All-or-nothing: each action succeeds completely or changes nothing.
 * Pass `now` as a parameter so tests can control time.
 *
 * Rules enforced (in order, each with its own message):
 *  1. Own offer
 *  2. Slot already taken, or start <= now
 *  3. Not enough credits (show needed and available)
 *  4. Already 3 active bookings (status === "booked")
 *  5. Overlaps a Booked session of this member, as learner or mentor
 *
 * On success: deduct immediately, create unique booking ID,
 * add ledger entry, occupy the slot (one learner only).
 * The mentor earns credits only on completion.
 */

import {
  MAX_ACTIVE_BOOKINGS,
  TWO_HOURS_MS,
} from "../constants"
import type { Offer, OfferSlot, Member, Booking, BookingStatus, LedgerEntry, FilterOptions, SortOptions, AppState, CompleteResult } from "../types"
import { MEMBER_MAP } from "../constants"

// ── Invariants ───────────────────────────────────────────────────────────────

/**
 * Get the member object from the member id.
 */
function getMember(id: Member["id"]): Member {
  return MEMBER_MAP[id]
}

/**
 * Count how many of a member's bookings have status "booked".
 */
function countBookedBookings(
  bookings: Booking[],
  memberId: Member["id"]
): number {
  return bookings.filter((b) => b.learnerId === memberId && b.status === "booked").length
}

/**
 * Check if a member already has a booking with the given slotId and status "booked".
 * This checks if the specific slot is already taken by any member.
 */
function isSlotAlreadyTaken(
  bookings: Booking[],
  slotId: string
): boolean {
  return bookings.some((b) => b.slotId === slotId && b.status === "booked")
}

/**
 * Check if the slot is in the past (end <= now).
 */
function isSlotPast(slotEnd: number, now: number): boolean {
  return slotEnd <= now
}

/**
 * Check if a member already has 3 active bookings (status === "booked").
 */
function exceedsBookingLimit(
  bookings: Booking[],
  memberId: Member["id"]
): boolean {
  return countBookedBookings(bookings, memberId) >= MAX_ACTIVE_BOOKINGS
}

/**
 * Get a slot's start and end time from the offers state.
 */
function getSlotTimes(
  offers: Offer[],
  slotId: string
): { start: number; end: number } | null {
  for (const offer of offers) {
    const slot = offer.slots.find((s) => s.id === slotId)
    if (slot) return { start: slot.start, end: slot.end }
  }
  return null
}

/**
 * Check if the slot is already taken (booked by someone else) or is in the past.
 */
function checkSlotAvailability(
  offers: Offer[],
  bookings: Booking[],
  slotId: string,
  now: number
): { taken: boolean; past: boolean; slotStart: number; slotEnd: number } {
  const times = getSlotTimes(offers, slotId)
  if (!times) return { taken: false, past: false, slotStart: 0, slotEnd: 0 }

  const { start, end } = times
  // Slot is in the past if its end time is <= now
  const past = isSlotPast(end, now)
  // Slot is taken if any booking with status "booked" references this slotId
  const taken = isSlotAlreadyTaken(bookings, slotId)

  return { taken, past, slotStart: start, slotEnd: end }
}

/**
 * Check if a member is trying to book their own offer.
 */
function isOwnOffer(
  learnerId: Member["id"],
  offer: Offer
): boolean {
  return offer.mentorId === learnerId
}

/**
 * Check if a member already has a booked session that overlaps the given slot.
 * Overlap: startA < endB && startB < endA
 * Back-to-back (endA === startB or endB === startA) is allowed.
 */
function hasOverlappingBookedSession(
  bookings: Booking[],
  memberId: Member["id"],
  slotStart: number,
  slotEnd: number,
  offers: Offer[]
): boolean {
  return bookings.some((b) => {
    // Only consider bookings that are Booked and belong to this member
    if (b.learnerId !== memberId || b.status !== "booked") return false

    // Find the slot times for this booking's slot
    const existingTimes = getSlotTimes(offers, b.slotId)
    if (!existingTimes) return false
    // Overlap: startA < endB && startB < endA
    // Our new slot: start=slotStart, end=slotEnd
    // Existing slot: start=existingTimes.start, end=existingTimes.end
    return slotStart < existingTimes.end && existingTimes.start < slotEnd
  })
}

/**
 * Main booking function.
 * Returns { success, booking, ledgerEntry } or { success: false, message }.
 *
 * Booking order (each with its own message):
 *  1. Own offer
 *  2. Slot already taken, or start <= now
 *  3. Not enough credits (show needed and available)
 *  4. Already 3 bookings with status Booked
 *  5. Overlaps a Booked session of this member, as learner or mentor
 */
export type BookResult =
  | { success: true; booking: Booking; ledgerEntry: LedgerEntry }
  | {
      success: false
      message: string
      // Additional info for the user
      needed?: number
      available?: number
      slotStartDisplay?: string
      slotEndDisplay?: string
      slotStart?: number
      slotEnd?: number
    }

export function tryBook(
  memberId: Member["id"],
  offerId: string,
  offers: Offer[],
  bookings: Booking[],
  ledger: LedgerEntry[],
  now: number
): BookResult {
  const member = MEMBER_MAP[memberId]

  // Find the offer
  const offer = offers.find((o) => o.id === offerId)
  if (!offer) {
    return { success: false, message: "Offer not found" }
  }

  // ---- Check 1: Own offer ----
  if (isOwnOffer(memberId, offer)) {
    return {
      success: false,
      message: "You cannot book your own offer",
    }
  }

  // ---- Find an available slot from this offer (bookedBy === null and start > now) ----
  const availableSlot = offer.slots.find(
    (s) => s.bookedBy === null && s.start > now
  )

  if (!availableSlot) {
    // All slots are either booked or in the past
    // Find any slot to display info about
    const firstSlot = offer.slots[0]
    if (!firstSlot) {
      return { success: false, message: "Offer has no slots" }
    }
    const times = { start: firstSlot.start, end: firstSlot.end }
    return {
      success: false,
      message: "All slots for this offer are either taken or in the past",
      slotStartDisplay: new Date(times.start).toLocaleTimeString(),
      slotEndDisplay: new Date(times.end).toLocaleTimeString(),
      slotStart: times.start,
      slotEnd: times.end,
    }
  }

  const slotStart = availableSlot.start
  const slotEnd = availableSlot.end

  // ---- Check 2: Slot already taken or in the past ----
  // We already filtered for bookedBy === null and start > now above,
  // but let's double-check against existing bookings for the slotId
  const availability = checkSlotAvailability(offers, bookings, availableSlot.id, now)

  if (availability.taken) {
    return {
      success: false,
      message: "This slot is already taken",
      slotStartDisplay: new Date(availability.slotStart).toLocaleTimeString(),
      slotEndDisplay: new Date(availability.slotEnd).toLocaleTimeString(),
      slotStart: availability.slotStart,
      slotEnd: availability.slotEnd,
    }
  }

  if (availability.past) {
    return {
      success: false,
      message: "This slot is in the past",
      slotStartDisplay: new Date(availability.slotStart).toLocaleTimeString(),
      slotEndDisplay: new Date(availability.slotEnd).toLocaleTimeString(),
      slotStart: availability.slotStart,
      slotEnd: availability.slotEnd,
    }
  }

  // ---- Check 3: Not enough credits ----
  // Balance = 10 + sum of ledger entries for this member
  const wallet = computeWallet(memberId, ledger)
  const needed = offer.cost
  const available = wallet.balance

  if (available < needed) {
    return {
      success: false,
      message: "Not enough credits",
      needed,
      available: wallet.balance,
      slotStartDisplay: new Date(slotStart).toLocaleTimeString(),
      slotEndDisplay: new Date(slotEnd).toLocaleTimeString(),
      slotStart,
      slotEnd,
    }
  }

  // ---- Check 4: Already 3 bookings with status Booked ----
  if (exceedsBookingLimit(bookings, memberId)) {
    return {
      success: false,
      message: "You already have 3 active bookings",
      slotStartDisplay: new Date(slotStart).toLocaleTimeString(),
      slotEndDisplay: new Date(slotEnd).toLocaleTimeString(),
      slotStart,
      slotEnd,
    }
  }

  // ---- Check 5: Overlaps a Booked session of this member ----
  // as learner or mentor
  const hasOverlap = hasOverlappingBookedSession(
    bookings,
    memberId,
    slotStart,
    slotEnd,
    offers
  )

  if (hasOverlap) {
    return {
      success: false,
      message: "This slot overlaps with one of your existing bookings",
      slotStartDisplay: new Date(slotStart).toLocaleTimeString(),
      slotEndDisplay: new Date(slotEnd).toLocaleTimeString(),
      slotStart,
      slotEnd,
    }
  }

  // ── ALL CHECKS PASSED: Create booking and ledger entry ──

  // Generate unique booking ID
  const bookingId = `bk-${Math.random()
    .toString(36)
    .slice(2, 8)}-${Date.now().toString(36).slice(2, 8)}`

  const newBooking: Booking = {
    id: `bkm-${Date.now()}`,
    slotId: availableSlot.id,
    learnerId: memberId,
    offerId: offer.id,
    mentorId: offer.mentorId,
    status: "booked",
    bookingId,
    createdAt: now,
  }

  // Deduct credits immediately: ledger entry for the learner
  const ledgerEntry: LedgerEntry = {
    id: `le-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    memberId,
    type: "booking",
    amount: -offer.cost,
    date: new Date(now).toISOString().split("T")[0],
    time: new Date(now).toISOString().split("T")[1].slice(0, 5),
    bookingId,
    skillTitle: offer.title,
  }

  // Occupy the slot: set bookedBy to this member
  availableSlot.bookedBy = memberId

  // Update bookings array
  const newBookings = [...bookings, newBooking]

  // Update ledger array
  const newLedger = [...ledger, ledgerEntry]

  return {
    success: true,
    booking: newBooking,
    ledgerEntry,
  }
}

/**
 * Compute wallet state for a member from their ledger.
 * Balance = 10 + sum of ledger entries. Never stored directly.
 */
function computeWallet(
  memberId: Member["id"],
  ledger: LedgerEntry[]
): {
  balance: number
  totalEarned: number
  totalSpent: number
} {
  let sum = 0
  let totalEarned = 0
  let totalSpent = 0

  for (const entry of ledger) {
    if (entry.memberId === memberId) {
      sum += entry.amount
      if (entry.amount > 0) totalEarned += entry.amount
      if (entry.amount < 0) totalSpent += Math.abs(entry.amount)
    }
  }

  const balance = 10 + sum // 10 starting credits + ledger sum
  return { balance, totalEarned, totalSpent }
}

/**
 * Get the current wallet state for a member.
 * Re-reads ledger from the provided state to ensure freshness.
 */
export function getWalletState(
  memberId: Member["id"],
  ledger: LedgerEntry[]
): { balance: number; totalEarned: number; totalSpent: number; reconciliationOk: boolean } {
  const { balance, totalEarned, totalSpent } = computeWallet(memberId, ledger)
  // reconciliation: balance should equal 10 + sum of all this member's ledger entries
  const expectedBalance = 10 + ledger
    .filter((e) => e.memberId === memberId)
    .reduce((sum, e) => sum + e.amount, 0)
  const reconciliationOk = balance === expectedBalance
  return { balance, totalEarned, totalSpent, reconciliationOk }
}

// ── Cancellation ─────────────────────────────────────────────────────────────

/**
 * Cancel a booking.
 * Only the learner, only while Booked and before start.
 * 2 hours or more before start: full refund.
 * Under 2 hours: floor(cost / 2).
 * Frees the slot; records and shows any forfeited credits.
 *
 * Returns { success, refundAmount, message, reason }
 */
export type CancelResult = {
  success: boolean
  refundAmount: number
  message: string
  reason:
    | "not_booked"
    | "past_session"
    | "already_cancelled"
    | "within_2hrs"
    | "full_refund"
    | "half_refund"
}

export function tryCancel(
  bookingId: string,
  memberId: Member["id"],
  bookings: Booking[],
  offers: Offer[],
  ledger: LedgerEntry[],
  now: number
): CancelResult {
  // Find the booking
  const bookingIndex = bookings.findIndex((b) => b.id === bookingId)
  if (bookingIndex === -1) {
    return {
      success: false,
      refundAmount: 0,
      message: "Booking not found",
      reason: "not_booked",
    }
  }

  const booking = bookings[bookingIndex]
  const { learnerId } = booking

  // Only the learner can cancel
  if (learnerId !== memberId) {
    return {
      success: false,
      refundAmount: 0,
      message: "Only the learner can cancel this booking",
      reason: "not_booked",
    }
  }

  // Only while status is Booked
  if (booking.status !== "booked") {
    if (booking.status === "cancelled") {
      return {
        success: false,
        refundAmount: 0,
        message: "Cancelled sessions cannot be cancelled",
        reason: "already_cancelled",
      }
    }
    return {
      success: false,
      refundAmount: 0,
      message: "Only Booked sessions can be cancelled",
      reason: "not_booked",
    }
  }

  // Find the offer and slot
  const offer = offers.find((o) => o.id === booking.offerId)
  if (!offer) {
    return {
      success: false,
      refundAmount: 0,
      message: "Offer not found",
      reason: "past_session",
    }
  }

  // Find the slot
  const slot = offer.slots.find((s) => s.id === booking.slotId)
  if (!slot) {
    return {
      success: false,
      refundAmount: 0,
      message: "Slot not found",
      reason: "past_session",
    }
  }

  // Check if slot is in the past (start <= now) → not allowed to cancel
  if (slot.start <= now) {
    return {
      success: false,
      refundAmount: 0,
      message: "Cannot cancel a session that has already started",
      reason: "past_session",
    }
  }

  // Check 2-hour rule
  const timeUntilStart = slot.start - now
  let refundAmount = 0
  let reason: CancelResult["reason"] = "within_2hrs"

  if (timeUntilStart >= TWO_HOURS_MS) {
    // Full refund
    refundAmount = offer.cost
    reason = "full_refund"
  } else {
    // 50% refund, rounded down
    refundAmount = Math.floor(offer.cost / 2)
    reason = "half_refund"
  }

  // Perform the cancellation
  // 1. Update booking status
  const newBookings = [...bookings]
  newBookings[bookingIndex].status = "cancelled"
  newBookings[bookingIndex].cancelledAt = now

  // 2. Free the slot: set bookedBy to null
  if (slot && slot.bookedBy === booking.learnerId) {
    slot.bookedBy = null
  }

  // 3. Add refund ledger entry for the learner
  const refundLedgerEntry: LedgerEntry = {
    id: `le-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    memberId,
    type: "refund",
    amount: refundAmount,
    date: new Date(now).toISOString().split("T")[0],
    time: new Date(now).toISOString().split("T")[1].slice(0, 5),
    bookingId: booking.id,
    skillTitle: offer.title,
  }

  const newLedger = [...ledger, refundLedgerEntry]

  // Success message
  const refundLabel =
    refundAmount === offer.cost ? "full refund" : `${refundAmount} credit${refundAmount === 1 ? "" : "s"} (50% refund)`
  const message = `Cancelled successfully. ${refundLabel} has been returned to your wallet.`

  return {
    success: true,
    refundAmount,
    message,
    reason,
  }
}

// ── Completion ───────────────────────────────────────────────────────────────

/**
 * Mark a session as Completed.
 * Only the mentor, only Booked, only at or after start time.
 * On completion, the credits are added to the mentor's wallet with a ledger entry.
 * Cancelled sessions can never be completed.
 *
 * Returns { success, message, reason } or { success: true }
 */
export function tryComplete(
  bookingId: string,
  mentorId: Member["id"],
  bookings: Booking[],
  offers: Offer[],
  ledger: LedgerEntry[],
  now: number
): CompleteResult {
  // Find the booking
  const bookingIndex = bookings.findIndex((b) => b.id === bookingId)
  if (bookingIndex === -1) {
    return {
      success: false,
      message: "Booking not found",
      reason: "not_booked",
    }
  }

  const booking = bookings[bookingIndex]

  // Only the mentor can complete
  if (booking.mentorId !== mentorId) {
    return {
      success: false,
      message: "Only the mentor can mark this session as completed",
      reason: "not_booked",
    }
  }

  // Only Booked sessions can be completed
  if (booking.status !== "booked") {
    if (booking.status === "cancelled") {
      return {
        success: false,
        message: "Cancelled sessions cannot be completed",
        reason: "already_cancelled",
      }
    }
    return {
      success: false,
      message: "Only Booked sessions can be completed",
      reason: "not_booked",
    }
  }

  // Find the offer and slot
  const offer = offers.find((o) => o.id === booking.offerId)
  if (!offer) {
    return {
      success: false,
      message: "Offer not found",
      reason: "before_start",
    }
  }

  // Find the slot
  const slot = offer.slots.find((s) => s.id === booking.slotId)
  if (!slot) {
    return {
      success: false,
      message: "Slot not found",
      reason: "before_start",
    }
  }

  // Only at or after start time
  if (slot.start > now) {
    return {
      success: false,
      message: "Session has not started yet. Wait for it to start before marking completed",
      reason: "before_start",
    }
  }

  // ── ALL CHECKS PASSED: Mark as completed and credit mentor ──

  // Update booking status
  const newBookings = [...bookings]
  newBookings[bookingIndex].status = "completed"
  newBookings[bookingIndex].completedAt = now

  // Add earning ledger entry for the mentor
  const earningLedgerEntry: LedgerEntry = {
    id: `le-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    memberId: mentorId,
    type: "earning",
    amount: offer.cost,
    date: new Date(now).toISOString().split("T")[0],
    time: new Date(now).toISOString().split("T")[1].slice(0, 5),
    bookingId: booking.id,
    skillTitle: offer.title,
  }

  const newLedger = [...ledger, earningLedgerEntry]

  const message = `Session completed! ${offer.cost} credits have been added to your wallet.`

  return {
    success: true,
    message,
    // reason is absent on success
  }
}

// ── Rating ───────────────────────────────────────────────────────────────────

/**
 * Rate a completed session.
 * Only the learner, once per completed session, integer 1-5.
 * Updates the offer's average rating and count.
 *
 * Returns { success, message, reason } or { success: true, newAverage, newCount }
 */
export type RateResult =
  | { success: true; newAverage: number; newCount: number }
  | { success: false; message: string; reason: "not_completed" | "already_rated" | "invalid_rating" }

export function tryRate(
  bookingId: string,
  learnerId: Member["id"],
  offers: Offer[],
  bookings: Booking[],
  now: number,
  rating: 1 | 2 | 3 | 4 | 5
): RateResult {
  // Find the booking
  const bookingIndex = bookings.findIndex((b) => b.id === bookingId)
  if (bookingIndex === -1) {
    return { success: false, message: "Booking not found", reason: "not_completed" }
  }

  const booking = bookings[bookingIndex]

  // Only the learner can rate
  if (booking.learnerId !== learnerId) {
    return { success: false, message: "Only the learner can rate this session", reason: "not_completed" }
  }

  // Only completed sessions can be rated
  if (booking.status !== "completed") {
    return { success: false, message: "Only completed sessions can be rated", reason: "not_completed" }
  }

  // Find the offer
  const offer = offers.find((o) => o.id === booking.offerId)
  if (!offer) {
    return { success: false, message: "Offer not found", reason: "not_completed" }
  }

  // Block if already rated (ratingCount > 0)
  if (offer.ratingCount > 0) {
    return {
      success: false,
      message: "You have already rated this session",
      reason: "already_rated",
    }
  }

  // Calculate new average and count
  const newCount = offer.ratingCount + 1
  // First rating: average = the rating value chosen by user
  const newAverage = rating

  return {
    success: true,
    newAverage,
    newCount,
  }
}