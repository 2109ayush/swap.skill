"use client"

import { useState, useEffect } from "react"
import { useRouter, useParams } from "next/navigation"
import { useCurrentMember, Header } from "@/components/header"
import { maybeSeedOnFirstLoad } from "@/lib/storage"
import { type AppState, type Offer, type Booking, type LedgerEntry } from "@/types"
import type { JSX } from "react"
import { v4 as uuidv4 } from "uuid"

export default function SessionsPage(): JSX.Element {
  const { memberInfo } = useCurrentMember()
  const router = useRouter()
  const { id } = useParams<{ id: string }>() || {}

  const [state, setState] = useState<AppState | null>(null)

  useEffect(() => {
    const appState = maybeSeedOnFirstLoad()
    setState(appState)
  }, [])

  const memberId = state?.member.id ?? "ayush"
  const bookings = state?.bookings ?? []
  const offers = state?.offers ?? []

  const currentBooking = id
    ? bookings.find((b) => b.id === id)
    : bookings.length > 0 ? bookings[bookings.length - 1] : null

  const getOffer = (offerId: string) => {
    return offers.find((o) => o.id === offerId) ?? null
  }

  const getSlot = (slotId: string) => {
    const offer = offers.find((o) => o.slots.some((s) => s.id === slotId))
    if (!offer) return null
    const slot = offer.slots.find((s) => s.id === slotId)
    if (!slot) return null
    return { start: slot.start, end: slot.end }
  }

  const getSlotStart = (booking: AppState["bookings"][0]): number | null => {
    const offer = getOffer(booking.offerId)
    if (!offer) return null
    const slot = offer.slots.find((s) => s.id === booking.slotId)
    return slot?.start ?? null
  }

  const canComplete = (booking: Booking): boolean => {
    if (booking.status !== "booked") return false
    const slotStart = getSlotStart(booking)
    if (!slotStart) return false
    return Date.now() >= slotStart + 60 * 60 * 1000
  }

  const formatDate = (ms: number): string => {
    const date = new Date(ms)
    return date.toLocaleDateString(undefined, {
      weekday: "short",
      month: "short",
      day: "numeric",
    })
  }

  const formatTime = (ms: number): string => {
    const date = new Date(ms)
    return date.toLocaleTimeString(undefined, {
      hour: "numeric",
      minute: "2-digit",
    })
  }

  const isPast = (ms: number): boolean => ms <= Date.now()

  const timeUntilRefund = (slotStart: number): string => {
    const now = Date.now()
    const timeLeft = slotStart - now

    if (timeLeft <= 0) return "Session started"

    const hours = Math.ceil(timeLeft / (60 * 60 * 1000))
    const minutes = Math.ceil((timeLeft % (60 * 60 * 1000)) / (60 * 1000))

    if (hours > 0) {
      return `${hours}h ${minutes}m until refund deadline`
    }
    return `${minutes}m until refund deadline`
  }

  const isOwnOffer = (offerId: string): boolean => {
    return offers.some((o) => o.id === offerId && o.mentorId === memberId)
  }

  const formatCost = (cost: number): string => `$${cost}`

  const getAvailableSlots = (offer: Offer): { slot: any; index: number }[] => {
    const now = Date.now()
    const available: { slot: any; index: number }[] = []

    offer.slots.forEach((slot, index) => {
      const slotStart = slot.start

      if (slotStart <= now) return

      const bookedCount = bookings.filter(
        (b) => b.slotId === slot.id && b.status === "booked"
      ).length

      if (bookedCount >= slot.capacity) return

      available.push({ slot, index })
    })

    return available
  }

  const handleCancelBooking = (bookingId: string): void => {
    if (!state) return

    const booking = state.bookings.find((b) => b.id === bookingId)
    if (!booking || booking.status !== "booked") return

    const offer = state.offers.find((o) => o.id === booking.offerId)
    if (!offer) return

    const slot = offer.slots.find((s) => s.id === booking.slotId)
    if (!slot) return

    const slotStart = slot.start
    const now = Date.now()
    const timeDiff = slotStart - now
    const hoursUntilStart = timeDiff / (60 * 60 * 1000)

    const refundAmount = hoursUntilStart >= 2 ? offer.cost : Math.floor(offer.cost / 2)

    const updatedState: AppState = {
      ...state,
      bookings: state.bookings.map((b) =>
        b.id === bookingId ? { ...b, status: "cancelled" } : b
      ),
      ledger: [
        ...state.ledger,
        {
          id: uuidv4(),
          memberId: booking.learnerId,
          type: "refund",
          amount: refundAmount,
          date: new Date().toISOString().split("T")[0],
          time: new Date().toISOString().split("T")[1].split(".")[0],
          bookingId: bookingId,
          skillTitle: offer.title,
        },
      ],
    }

    setState(updatedState)
    router.push("/sessions")
  }

  const handleCompleteBooking = (bookingId: string): void => {
    if (!state) return
    setState({
      ...state,
      bookings: state.bookings.map((b) =>
        b.id === bookingId ? { ...b, status: "completed" } : b
      ),
    })
    router.push("/sessions")
  }

  const renderBookingDetails = (booking: Booking) => {
    const offer = getOffer(booking.offerId)
    const slot = getSlot(booking.slotId)

    if (!offer || !slot) return null

    const slotStart = slot.start
    const now = Date.now()
    const past = slotStart <= now

    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-gray-900 dark:text-gray-100">
              {offer.title}
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {offer.level} · {offer.category}
            </p>
          </div>

          <div>
            <span
              className={`text-sm font-medium ${past ? "text-red-600" : "text-green-600"}`}
            >
              {booking.status}
            </span>
          </div>
        </div>

        <div className="mt-4 p-3 rounded bg-gray-100 dark:bg-gray-800">
          <p className="text-xs text-gray-600 dark:text-gray-400">
            {formatDate(slotStart)} at {formatTime(slotStart)}
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Duration: {offer.duration}
          </p>
          {past ? (
            <p className="text-green-600">
              Started {Math.round((now - slotStart) / (60 * 1000))} min ago
            </p>
          ) : (
            <p className="text-gray-500">
              Starts in {Math.max(0, Math.ceil((slotStart - now) / (60 * 60 * 1000)))}h
            </p>
          )}
        </div>

        {booking.status === "booked" && !past && (
          <button
            onClick={() => handleCancelBooking(booking.id)}
            className="mt-4 w-full py-2 px-4 text-sm font-medium text-white bg-red-600 dark:bg-red-500 rounded-lg hover:bg-red-500 dark:hover:bg-red-600 transition-colors"
          >
            Cancel Booking
          </button>
        )}

        {booking.status === "booked" && !past && canComplete(booking) && (
          <button
            onClick={() => handleCompleteBooking(booking.id)}
            className="mt-4 w-full py-2 px-4 text-sm font-medium text-white bg-green-600 dark:bg-green-500 rounded-lg hover:bg-green-500 dark:hover:bg-green-600 transition-colors"
          >
            Mark Completed
          </button>
        )}
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="py-6 px-4 max-w-4xl mx-auto">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-6">
          My Sessions
        </h1>

        {!state ? (
          <p className="text-gray-500 dark:text-gray-400">Loading...</p>
        ) : (
          <>
            {/* Active Bookings Section */}
            <section>
              <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-4">
                Upcoming Sessions
              </h2>

              {bookings.filter((b) => b.status === "booked").length > 0 ? (
                <div className="space-y-4">
                  {bookings
                    .filter((b) => b.status === "booked")
                    .map((booking) => renderBookingDetails(booking))}
                </div>
              ) : (
                <p className="text-gray-400 dark:text-gray-500">
                  No upcoming sessions. Book a session from the Marketplace.
                </p>
              )}
            </section>

            {/* Completed Sessions */}
            {bookings
              .filter((b) => b.status === "completed")
              .length > 0 && (
              <section className="mt-8">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-4">
                  Completed Sessions
                </h2>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {bookings
                    .filter((b) => b.status === "completed")
                    .map((booking) => {
                      const offer = getOffer(booking.offerId)
                      if (!offer) return null

                      const ratingInfo = offer.ratingCount > 0
                        ? `Average: ${offer.averageRating.toFixed(1)}/5 (${offer.ratingCount} votes)`
                        : "No rating yet"

                      return (
                        <div
                          key={booking.id}
                          className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4"
                        >
                          <h3 className="font-semibold text-gray-900 dark:text-gray-100">
                            {offer.title}
                          </h3>
                          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                            {offer.level} · {offer.category}
                          </p>
                          <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                            {ratingInfo}
                          </p>
                        </div>
                      )
                    })}
                </div>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  )
}