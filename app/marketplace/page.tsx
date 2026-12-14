"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Header } from "@/components/header"
import { MEMBER_MAP, CATEGORIES, LEVELS, DURATIONS } from "@/constants"
import { maybeSeedOnFirstLoad } from "@/lib/storage"
import { type Offer, type Booking, type AppState } from "@/types"
import type { JSX } from "react"

export default function MarketplacePage(): JSX.Element {
  const router = useRouter()

  const [state, setState] = useState<AppState | null>(null)
  const [filter, setFilter] = useState<{ search?: string; category?: string; level?: string }>({})
  const [sort, setSort] = useState<{ by: "cost" | "rating"; direction: "asc" | "desc" }>({ by: "cost", direction: "asc" })

  useEffect(() => {
    const appState = maybeSeedOnFirstLoad()
    setState(appState)
  }, [])

  // Compute filtered/sorted offers
  const offers = state?.offers ?? []
  const memberId = state?.member.id ?? "ayush"

  const filteredOffers = offers.filter((offer) => {
    // Search filter
    if (filter.search && offer.title.toLowerCase().indexOf(filter.search.toLowerCase()) === -1) {
      return false
    }
    // Category filter
    if (filter.category && offer.category !== filter.category) {
      return false
    }
    // Level filter
    if (filter.level && offer.level !== filter.level) {
      return false
    }
    return true
  })

  // Sort
  const sortedOffers = [...filteredOffers].sort((a, b) => {
    let comparison: number
    if (sort.by === "cost") {
      comparison = a.cost - b.cost
    } else {
      // rating: higher rating first
      comparison = b.averageRating - a.averageRating
    }
    return sort.direction === "desc" ? comparison : -comparison
  })

  // Check if a member can book an offer (has credits and under booking limit)
  const canBook = (offer: Offer): { canBook: boolean; message?: string } => {
    const wallet = state?.ledger?.reduce(
      (acc, entry) => entry.memberId === memberId ? acc + entry.amount : acc,
      10
    ) ?? 10
    const bookedCount = (state?.bookings ?? []).filter(
      (b) => b.learnerId === memberId && b.status === "booked"
    ).length

    if (wallet < offer.cost) {
      return { canBook: false, message: `Not enough credits (have ${wallet}, need ${offer.cost})` }
    }
    if (bookedCount >= 3) {
      return { canBook: false, message: "You already have 3 active bookings" }
    }
    // Check own offer
    if (offer.mentorId === memberId) {
      return { canBook: false, message: "You cannot book your own offer" }
    }
    return { canBook: true }
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="py-6 px-4 max-w-4xl mx-auto">
        {state ? (
          <>
            {/* Offers grid */}
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {sortedOffers.map((offer) => {
                const canBookResult = canBook(offer)
                const isFullyBooked = offer.slots.every((slot) => slot.bookedBy !== null)

                return (
                  <div
                    key={offer.id}
                    className="group bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden hover:shadow-md transition-shadow"
                  >
                    {/* Offer header with Fully Booked label */}
                    <div className="p-4 flex justify-between items-start">
                      <div>
                        <h3 className="font-semibold text-gray-900 dark:text-gray-100 truncate line-clamp-2">
                          {offer.title}
                        </h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                          {offer.category} · {offer.level} · {offer.duration} min
                        </p>
                      </div>
                      {isFullyBooked && (
                        <span className="text-xs font-medium bg-red-100 text-red-800 rounded px-2 py-0.5">
                          Fully Booked
                        </span>
                      )}
                    </div>

                    {/* Offer details */}
                    <div className="p-4 flex flex-col space-y-2">
                      <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2">
                        {`A ${offer.duration}-minute ${offer.level.toLowerCase()} session on ${offer.category.toLowerCase()}`}
                      </p>

                      {/* Cost and rating */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1">
                          {[1, 2, 3, 4, 5]
                            .map((i) => (
                              <span
                                key={i}
                                className={`text-yellow-500 text-xs ${
                                  i <= offer.averageRating ? "filled" : "empty"
                                }`}
                              >
                                {i}
                              </span>
                            ))}
                          <span className="text-xs text-gray-500">
                            {offer.ratingCount > 0 ? `${offer.averageRating.toFixed(1)} (${offer.ratingCount})` : "No ratings yet"}
                          </span>
                        </div>

                        {/* Credits cost */}
                        {canBookResult.canBook ? (
                          <button
                            onClick={() => router.push(`/book/${offer.id}`)}
                            className="px-3 py-1.5 text-sm font-medium bg-primary text-white rounded hover:bg-primary-dark transition-colors"
                          >
                            {offer.cost} credits
                          </button>
                        ) : (
                          <span className="text-xs text-gray-400">
                            {canBookResult.message}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Slot availability info */}
                    <div className="p-2 text-xs text-gray-500 dark:text-gray-400">
                      {offer.slots.length} slot{offer.slots.length !== 1 ? "s" : ""} available
                    </div>
                  </div>
                )
              })}
            </section>

            {/* No offers message */}
            {!sortedOffers.length && (
              <p className="text-center py-12 text-gray-500 dark:text-gray-400">
                No offers match your filters.
              </p>
            )}
          </>
        ) : (
          <p className="py-12 text-gray-500 dark:text-gray-400">Loading...</p>
        )}
      </main>
    </div>
  )
}