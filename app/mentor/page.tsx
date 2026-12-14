"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Header } from "@/components/header"
import { maybeSeedOnFirstLoad } from "@/lib/storage"
import { type Offer, type Booking, type OfferLevel, type OfferDuration, type AppState, type OfferSlot } from "@/types"
import { v4 as uuidv4 } from "uuid"
import type { JSX } from "react"

export default function MentorDeskPage(): JSX.Element {
  const router = useRouter()

  const [state, setState] = useState<AppState | null>(null)

  useEffect(() => {
    const appState = maybeSeedOnFirstLoad()
    setState(appState)
  }, [])

  const memberId = state?.member.id ?? "ayush"
  const offers = state?.offers ?? []
  const bookings = state?.bookings ?? []

  // Create new offer form
  const [newOffer, setNewOffer] = useState<Partial<Offer>>({
    title: "",
    category: "" as unknown as "Programming" | "Design" | "Music" | "Languages" | "Academics" | "Data Science",
    level: "Beginner" as OfferLevel,
    duration: "30" as OfferDuration,
    cost: 1 as 1 | 2 | 3 | 4 | 5,
    slots: [],
  })

  const [formErrors, setFormErrors] = useState<{
    title?: string
    category?: string
    level?: string
    cost?: string
    slots?: string
  }>({})

  // Add a new slot to the offer
  const addSlot = (): void => {
    const slot: OfferSlot = {
      id: uuidv4(),
      offerId: "", // Will be set when offer is created
      start: Date.now() + 7 * 24 * 60 * 60 * 1000, // Default within 7 days
      end: Date.now() + 8 * 24 * 60 * 60 * 1000,
      capacity: 1,
      bookedBy: null,
    }
    setNewOffer((prev) => ({
      ...prev,
      slots: [...(prev.slots ?? []), slot],
    }))
  }

  // Remove a slot
  const removeSlot = (slotId: string): void => {
    setNewOffer((prev) => ({
      ...prev,
      slots: (prev.slots ?? []).filter((s) => s.id !== slotId),
    }))
  }

  // Validate offer form
  const validateForm = (): boolean => {
    const errors: typeof formErrors = {}
    let hasErrors = false

    if (!newOffer.title?.trim()) {
      errors.title = "Title is required"
      hasErrors = true
    }

    if (!newOffer.category?.trim()) {
      errors.category = "Category is required"
      hasErrors = true
    }

    if (!newOffer.level) {
      errors.level = "Level is required"
      hasErrors = true
    }

    if (!newOffer.cost || newOffer.cost < 1 || newOffer.cost > 5) {
      errors.cost = "Cost must be an integer between 1-5"
      hasErrors = true
    }

    if (!newOffer.slots || newOffer.slots.length === 0) {
      errors.slots = "At least one slot is required"
      hasErrors = true
    } else {
      const now = Date.now()
      const sevenDays = 7 * 24 * 60 * 60 * 1000

      newOffer.slots.forEach((slot) => {
        if (slot.start <= now) {
          errors.slots = "All slots must be in the future"
          hasErrors = true
        }
        if (slot.start > now + sevenDays) {
          errors.slots = "All slots must be within 7 days"
          hasErrors = true
        }
      })
    }

    setFormErrors(errors)
    return !hasErrors
  }

  // Create offer
  const handleCreateOffer = async (): Promise<void> => {
    if (!validateForm()) return

    const offerId = uuidv4()
    const offer: Offer = {
      id: offerId,
      title: newOffer.title!.trim(),
      category: newOffer.category!.trim() as "Programming" | "Design" | "Music" | "Languages" | "Academics" | "Data Science",
      level: newOffer.level!,
      duration: newOffer.duration!,
      cost: newOffer.cost as 1 | 2 | 3 | 4 | 5,
      mentorId: memberId as "aarav" | "priya" | "rohan" | "ananya" | "kabir" | "ayush",
      slots: (newOffer.slots ?? []).map((s) => ({
        id: s.id,
        offerId,
        start: s.start,
        end: s.end,
        capacity: s.capacity,
        bookedBy: null,
      })),
      averageRating: 0,
      ratingCount: 0,
      createdAt: Date.now(),
    }

    setState((prev) => {
      if (!prev) return { member: state!.member ?? { id: memberId, name: "Ayush Kumar", rollNo: "2601040072" }, offers: [offer], bookings: [], ledger: [], version: 1 }
      return {
        ...prev,
        offers: [...prev.offers, offer],
      }
    })

    // Reset form
    setNewOffer({
      title: "",
      category: "" as unknown as "Programming" | "Design" | "Music" | "Languages" | "Academics" | "Data Science",
      level: "Beginner" as OfferLevel,
      duration: "30" as OfferDuration,
      cost: 1 as 1 | 2 | 3 | 4 | 5,
      slots: [],
    })
    setFormErrors({})

    router.push("/marketplace")
  }

  // Mark booking as completed (mentor action)
  const handleMarkCompleted = (bookingId: string): void => {
    setState((prev) => {
      if (!prev) return prev
      const bookingIndex = prev.bookings.findIndex((b) => b.id === bookingId)
      if (bookingIndex === -1) return prev

      const booking = prev.bookings[bookingIndex]
      const offer = prev.offers.find((o) => o.id === booking.offerId)

      if (booking.status !== "booked") return prev
      if (!offer) return prev

      const slot = offer.slots.find((s) => s.id === booking.slotId)
      if (!slot) return prev
      if (Date.now() < slot.start + 60 * 60 * 1000) return prev

      prev.bookings[bookingIndex] = {
        ...booking,
        status: "completed",
      }

      // Update offer rating (using averageRating)
      const newRatingCount = (offer.ratingCount ?? 0) + 1
      const newAverageRating =
        newRatingCount > 1
          ? ((offer.averageRating ?? 0) * (offer.ratingCount ?? 1) + 0) / newRatingCount // rating defaults to 0
          : 0

      const updatedOffers = prev.offers.map((o) =>
        o.id === offer.id
          ? { ...o, ratingCount: newRatingCount, averageRating: newAverageRating }
          : o
      )

      return {
        ...prev,
        bookings: prev.bookings,
        offers: updatedOffers,
      }
    })
  }

  // Get bookings for this member's offers
  const getMemberBookings = (): Booking[] => {
    return bookings
      .filter((b) => {
        const offer = offers.find((o) => o.id === b.offerId)
        return offer && offer.mentorId === memberId
      })
      .sort((a, b) => {
        const slotA = offers.find((o) => o.id === a.offerId)?.slots.find((s) => s.id === a.slotId)
        const slotB = offers.find((o) => o.id === b.offerId)?.slots.find((s) => s.id === b.slotId)
        return (slotA?.start ?? 0) - (slotB?.start ?? 0)
      })
  }

  // Format date
  const formatDate = (ms: number): string => {
    const date = new Date(ms)
    return date.toLocaleDateString(undefined, {
      weekday: "short",
      month: "short",
      day: "numeric",
    })
  }

  // Format time
  const formatTime = (ms: number): string => {
    const date = new Date(ms)
    return date.toLocaleTimeString(undefined, {
      hour: "numeric",
      minute: "2-digit",
    })
  }

  // Check if session is in the past
  const isPast = (ms: number): boolean => ms <= Date.now()

  // Check if booking can be completed
  const canComplete = (booking: Booking): boolean => {
    if (booking.status !== "booked") return false
    const offer = offers.find((o) => o.id === booking.offerId)
    const slot = offer?.slots.find((s) => s.id === booking.slotId)
    if (!slot) return false
    return Date.now() >= slot.start + 60 * 60 * 1000
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="py-6 px-4 max-w-4xl mx-auto">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-6">
          Mentor Desk
        </h1>

        {!state ? (
          <p className="text-gray-500 dark:text-gray-400">Loading...</p>
        ) : (
          <>
            {/* Offer Creation Form */}
            <section>
              <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-4">
                Create New Offer
              </h2>

              {Object.keys(formErrors).length > 0 && (
                <div className="mb-4 p-3 rounded bg-red-100 dark:bg-red-900">
                  <ul className="text-sm text-red-800 dark:text-red-200">
                    {Object.entries(formErrors).map(([key, message]) => (
                      <li key={key}>&nbsp;&nbsp;{message}</li>
                    ))}
                  </ul>
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  handleCreateOffer()
                }}
              >
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">
                      Title
                    </label>
                    <input
                      value={newOffer.title ?? ""}
                      onChange={(e) =>
                        setNewOffer((prev) => ({ ...prev, title: e.target.value }))
                      }
                      placeholder="Enter offer title"
                      className="w-full px-3 py-2 rounded border border-gray-300 dark:border-gray-600 shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">
                      Category
                    </label>
                    <select
                      value={newOffer.category ?? ""}
                      onChange={(e) =>
                        setNewOffer((prev) => ({ ...prev, category: e.target.value as unknown as "Programming" | "Design" | "Music" | "Languages" | "Academics" | "Data Science" }))
                      }
                      className="w-full px-3 py-2 rounded border border-gray-300 dark:border-gray-600 shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400"
                      required
                    >
                      <option value="">Select category</option>
                      <option value="Programming">Programming</option>
                      <option value="Design">Design</option>
                      <option value="Music">Music</option>
                      <option value="Languages">Languages</option>
                      <option value="Academics">Academics</option>
                      <option value="Data Science">Data Science</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">
                      Level
                    </label>
                    <select
                      value={newOffer.level ?? "Beginner"}
                      onChange={(e) =>
                        setNewOffer((prev) => ({ ...prev, level: e.target.value as OfferLevel }))
                      }
                      className="w-full px-3 py-2 rounded border border-gray-300 dark:border-gray-600 shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400"
                      required
                    >
                      <option value="Beginner">Beginner</option>
                      <option value="Intermediate">Intermediate</option>
                      <option value="Advanced">Advanced</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">
                      Cost (1-5 credits)
                    </label>
                    <select
                      value={newOffer.cost ?? 1}
                      onChange={(e) =>
                        setNewOffer((prev) => ({ ...prev, cost: Number(e.target.value) as 1 | 2 | 3 | 4 | 5 }))
                      }
                      className="w-full px-3 py-2 rounded border border-gray-300 dark:border-gray-600 shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400"
                      required
                    >
                      <option value="1">1</option>
                      <option value="2">2</option>
                      <option value="3">3</option>
                      <option value="4">4</option>
                      <option value="5">5</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">
                      Duration
                    </label>
                    <select
                      value={newOffer.duration ?? "30"}
                      onChange={(e) =>
                        setNewOffer((prev) => ({ ...prev, duration: e.target.value as OfferDuration }))
                      }
                      className="w-full px-3 py-2 rounded border border-gray-300 dark:border-gray-600 shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400"
                      required
                    >
                      <option value="30">30 min</option>
                      <option value="60">60 min</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">
                      Slots
                    </label>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      Add time slots for bookings
                    </p>
                    <div className="mt-2 space-y-2">
                      {(newOffer.slots ?? []).map((slot) => (
                        <div
                          key={slot.id}
                          className="bg-gray-50 dark:bg-gray-900 rounded p-3"
                        >
                          <p className="text-xs text-gray-600 dark:text-gray-400">
                            {formatDate((slot as any).start)} - {formatDate((slot as any).end)}
                          </p>
                          <button
                            type="button"
                            onClick={() => removeSlot((slot as any).id)}
                            className="text-xs text-red-600 hover:text-red-400"
                          >
                            Remove slot
                          </button>
                        </div>
                      ))}

                      <button
                        type="button"
                        onClick={addSlot}
                        className="w-full py-2 px-3 text-sm text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900 rounded-lg hover:text-blue-300 dark:hover:text-blue-300 transition-colors"
                        aria-label="Add booking slot"
                      >
                        Add Slot
                      </button>
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  className="mt-6 w-full py-3 px-6 text-lg font-medium text-white bg-primary-600 dark:bg-primary-500 rounded-lg hover:bg-primary-500 dark:hover:bg-primary-600 transition-colors"
                  disabled={!validateForm()}
                >
                  Create Offer
                </button>
              </form>
            </section>

            {/* Member Bookings */}
            {bookings.length > 0 && (
              <section className="mt-8">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-4">
                  Your Bookings
                </h2>

                <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                  Bookings for your offers, sorted by start time
                </p>

                {getMemberBookings().length === 0 ? (
                  <p className="text-gray-400 dark:text-gray-500 italic">
                    No bookings yet. Create an offer to get started.
                  </p>
                ) : (
                  <div className="space-y-4">
                    {getMemberBookings().map((booking) => {
                      const offer = offers.find((o) => o.id === booking.offerId)
                      if (!offer) return null

                      const slot = offer.slots.find((s) => s.id === booking.slotId)
                      const slotStart = slot?.start ?? 0
                      const now = Date.now()
                      const past = slotStart <= now

                      return (
                        <div
                          key={booking.id}
                          className={`bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4 ${past ? "opacity-70" : ""}`}
                        >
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

                          {!past && (
                            <div className="mt-2 p-2 rounded bg-gray-100 dark:bg-gray-800">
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
                                  Starts soon
                                </p>
                              )}
                            </div>
                          )}

                          {!past && canComplete(booking) && (
                            <button
                              onClick={() => handleMarkCompleted(booking.id)}
                              className="mt-2 w-full py-2 px-3 text-sm font-medium text-white bg-green-600 dark:bg-green-500 rounded-lg hover:bg-green-500 dark:hover:bg-green-600 transition-colors"
                            >
                              Mark Completed
                            </button>
                          )}

                          {booking.status === "booked" && !past && (
                            <button
                              onClick={() => router.push(`/cancel/${booking.id}`)}
                              className="mt-2 w-full py-2 px-3 text-sm font-medium text-white bg-red-600 dark:bg-red-500 rounded-lg hover:bg-red-500 dark:hover:bg-red-600 transition-colors"
                            >
                              Cancel
                            </button>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}
              </section>
            )}
          </>
        )}
      </main>
    </div>
  )
}