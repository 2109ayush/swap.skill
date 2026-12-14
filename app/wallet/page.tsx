"use client"

import { useState, useEffect } from "react"
import { Header } from "@/components/header"
import { maybeSeedOnFirstLoad } from "@/lib/storage"
import { type AppState, type LedgerEntry, type Booking } from "@/types"
import type { JSX } from "react"

export default function WalletPage(): JSX.Element {
  const [state, setState] = useState<AppState | null>(null)

  useEffect(() => {
    const appState = maybeSeedOnFirstLoad()
    setState(appState)
  }, [])

  const memberId = state?.member.id ?? "ayush"
  const bookings = state?.bookings ?? []
  const offers = state?.offers ?? []
  const ledger = state?.ledger ?? []

  const balance = 10 + ledger.reduce((sum, entry) => sum + entry.amount, 0)

  const formatCost = (cost: number): string => `$${cost}`

  const formatDate = (date: string): string => {
    const dateObj = new Date(date)
    return dateObj.toLocaleDateString(undefined, {
      weekday: "short",
      month: "short",
      day: "numeric",
    })
  }

  const formatTime = (time: string): string => {
    const [hours, minutes] = time.split(":")
    const date = new Date()
    date.setHours(parseInt(hours), parseInt(minutes))
    return date.toLocaleTimeString(undefined, {
      hour: "numeric",
      minute: "2-digit",
    })
  }

  const getEntryTypeLabel = (type: LedgerEntry["type"]): string => {
    switch (type) {
      case "booking": return "Credit spent"
      case "refund": return "Refund"
      case "earning": return "Credit earned"
    }
  }

  const getEntryTypeColor = (type: LedgerEntry["type"]): string => {
    if (type === "refund" || type === "earning") return "text-green-600"
    return "text-red-600"
  }

  const getSlotStart = (booking: Booking): number | null => {
    const offer = offers.find((o) => o.id === booking.offerId)
    if (!offer) return null
    const slot = offer.slots.find((s) => s.id === booking.slotId)
    return slot?.start ?? null
  }

  const isPast = (ms: number | null): boolean => {
    if (ms === null) return false
    return ms <= Date.now()
  }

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

  const getMemberLedgerEntries = (): LedgerEntry[] => {
    return ledger.filter((e) => e.memberId === memberId)
  }

  const memberLedgerEntries = getMemberLedgerEntries()

  const calculateRefund = (cost: number, hoursUntilStart: number): number => {
    if (hoursUntilStart <= 0) return 0
    if (hoursUntilStart >= 2) return cost
    return Math.floor(cost / 2)
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="py-6 px-4 max-w-2xl mx-auto">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-6">
          Credit Wallet
        </h1>

        {!state ? (
          <p className="text-gray-500 dark:text-gray-400">Loading...</p>
        ) : (
          <>
            {/* Balance Display */}
            <div className="grid grid-cols-2 gap-4 mb-8">
              <div className="p-6 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
                <h3 className="text-semibold text-gray-900 dark:text-gray-100 mb-2">
                  Current Balance
                </h3>
                <p className="text-4xl font-bold text-primary dark:text-primary">
                  {balance} credits
                </p>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  10 credit starting balance + ledger entries
                </p>
              </div>

              {/* Ledger Entries */}
              <div>
                <h3 className="text-semibold text-gray-900 dark:text-gray-100 mb-3">
                  Transaction History
                </h3>

                {memberLedgerEntries.length === 0 ? (
                  <p className="text-gray-500 dark:text-gray-400 italic">
                    No transactions yet.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-40 overflow-y-auto">
                    {memberLedgerEntries.map((entry) => {
                      const entryColor = getEntryTypeColor(entry.type)
                      const isEarning = entry.amount > 0
                      const displayAmount = isEarning
                        ? `+$${Math.abs(entry.amount)} credits`
                        : `-$${Math.abs(entry.amount)} credits`

                      return (
                        <div
                          key={entry.id}
                          className="p-3 rounded border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900"
                        >
                          <div className="flex items-center justify-between">
                            <span className={`text-sm font-medium ${entryColor} dark:text-green-400 dark:text-red-400`}>
                              {displayAmount}
                            </span>
                            <span className="text-xs text-gray-500 dark:text-gray-400">
                              {formatDate(entry.date)} at {formatTime(entry.time)}
                            </span>
                          </div>

                          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                            {entry.skillTitle}
                          </p>

                          {entry.type === "refund" && entry.bookingId && (
                            <p className="text-xs text-blue-600 dark:text-blue-400 mt-1">
                              Booking: {entry.bookingId}
                            </p>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Summary */}
            <section>
              <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-4">
                Summary
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                {/* Total Bookings */}
                <div className="p-4 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
                  <p className="text-sm text-gray-500 dark:text-gray-400">Total Bookings</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                    {memberLedgerEntries.filter((e) => e.type === "booking").length}
                  </p>
                </div>

                {/* Total Earnings */}
                <div className="p-4 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
                  <p className="text-sm text-gray-500 dark:text-gray-400">Total Earnings</p>
                  <p className="text-2xl font-bold text-primary dark:text-primary">
                    {ledger.filter((l) => l.amount > 0).reduce((sum, l) => sum + l.amount, 0)} credits
                  </p>
                </div>

                {/* Pending Refunds */}
                <div className="p-4 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
                  <p className="text-sm text-gray-500 dark:text-gray-400">Pending Refunds</p>
                  <p className="text-2xl font-bold text-red-600 dark:text-red-400">
                    {0} credits
                  </p>
                </div>

                {/* Active Sessions */}
                <div className="p-4 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
                  <p className="text-sm text-gray-500 dark:text-gray-400">Active Sessions</p>
                  <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                    {bookings.filter((b) => b.status === "booked").length}
                  </p>
                </div>
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  )
}