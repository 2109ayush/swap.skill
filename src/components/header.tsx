/**
 * Shared header component used across all pages.
 * Includes:
 * - "Ayush Kumar | Roll No: 2601040072" in top corner
 * - Member switcher dropdown
 * - Light/dark mode toggle (system preference respected, remembered after refresh)
 * - Reset demo button (clears localStorage and reloads with seed data)
 */
"use client"

import { useEffect, useState } from "react"
import type { JSX } from "react"
import { MEMBER_MAP, MEMBERS } from "../constants"
import { type Member } from "../types"

// Type for valid member IDs
type MemberId = Member["id"]

// Helper to check if a string is a valid member ID
const isValidMemberId = (id: string): id is MemberId =>
  MEMBERS.some((m) => m.id === id)

export function useMemberSwitcher() {
  const [currentMemberId, setCurrentMemberId] = useState<Member["id"]>("ayush")
  const members = ["aarav", "priya", "rohan", "ananya", "kabir", "ayush"] as MemberId[]

  // Load the saved member from localStorage, or default to ayush
  useEffect(() => {
    const stored = localStorage.getItem("skillswap-current-member")
    if (stored && isValidMemberId(stored)) {
      setCurrentMemberId(stored)
    } else {
      setCurrentMemberId("ayush")
    }
  }, [])

  // Persist member change to localStorage
  useEffect(() => {
    localStorage.setItem("skillswap-current-member", currentMemberId)
  }, [currentMemberId])

  const switchMember = (id: Member["id"]) => {
    setCurrentMemberId(id)
  }

  return { currentMemberId, members, switchMember }
}

export function useLightDarkMode() {
  const [isDark, setIsDark] = useState(() => {
    // Check localStorage first, then system preference
    // Guard against server-side rendering (localStorage undefined)
    if (typeof localStorage === "undefined") {
      return false
    }
    const stored = localStorage.getItem("skillswap-dark-mode")
    if (stored !== null) {
      return stored === "true"
    }
    // Respect system preference
    return window.matchMedia("(prefers-color-scheme: dark)").matches
  })

  useEffect(() => {
    const root = window.document.documentElement
    if (isDark) {
      root.classList.add("dark")
    } else {
      root.classList.remove("dark")
    }
    // Save preference
    localStorage.setItem("skillswap-dark-mode", isDark.toString())
  }, [isDark])

  const toggleDarkMode = () => setIsDark((prev) => !prev)

  return { isDark, toggleDarkMode }
}

export function useResetDemo() {
  const reset = () => {
    localStorage.removeItem("skillswap-app-v1")
    localStorage.removeItem("skillswap-current-member")
    localStorage.removeItem("skillswap-dark-mode")
    // Re-seed on next load
    window.location.reload()
  }
  return { reset }
}

export function useCurrentMember() {
  const { currentMemberId, switchMember } = useMemberSwitcher()
  const member = MEMBER_MAP[currentMemberId]

  // Derived values for the current member
  const memberInfo = {
    id: currentMemberId,
    name: member.name,
    rollNo: member.rollNo,
    displayName: `${member.name} | Roll No: ${member.rollNo}`,
  }

  return { memberInfo, switchMember }
}

export function Header(): JSX.Element {
  const { memberInfo, switchMember } = useCurrentMember()
  const { isDark, toggleDarkMode } = useLightDarkMode()
  const { reset } = useResetDemo()
  const { members, currentMemberId } = useMemberSwitcher()

  const [dropdownOpen, setDropdownOpen] = useState(false)

  return (
    <header className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-6 py-4">
        <div className="flex items-center justify-between flex-wrap gap-4">
          {/* Left section: Ayush Kumar display and navigation */}
          <div className="flex items-center gap-3">
            {/* Ayush Kumar | Roll No: 2601040072 - always displayed */}
            <div className="flex items-center gap-2">
              <span className="text-xl font-bold text-gray-900 dark:text-gray-100">
                Ayush Kumar
              </span>
              <span className="text-sm text-gray-500 dark:text-gray-400">
                | Roll No: {memberInfo.rollNo}
              </span>
            </div>

            {/* Main navigation */}
            <nav className="hidden md:block">
              <ul className="flex gap-8">
                <li>
                  <a href="/"
                    className="text-gray-600 hover:text-primary dark:hover:text-primary"
                    aria-label="Home">
                    Home
                  </a>
                </li>
                <li>
                  <a href="/marketplace"
                    className="text-gray-600 hover:text-primary dark:hover:text-primary"
                    aria-label="Marketplace">
                    Marketplace
                  </a>
                </li>
                <li>
                  <a href="/wallet"
                    className="text-gray-600 hover:text-primary dark:hover:text-primary"
                    aria-label="Wallet">
                    Wallet
                  </a>
                </li>
                <li>
                  <a href="/sessions"
                    className="text-gray-600 hover:text-primary dark:hover:text-primary"
                    aria-label="My Sessions">
                    My Sessions
                  </a>
                </li>
                <li>
                  <a href="/mentor"
                    className="text-gray-600 hover:text-primary dark:hover:text-primary"
                    aria-label="Mentor Desk">
                    Mentor Desk
                  </a>
                </li>
              </ul>
            </nav>
          </div>

          {/* Right section: Member switcher, theme, reset */}
          <div className="flex items-center gap-3">
            {/* Member switcher */}
            <div className="relative">
              <button
                onClick={() => setDropdownOpen(!dropdownOpen)}
                className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100"
                aria-label="Switch member"
              >
                <span>{memberInfo.name}</span>
                <svg
                  className="w-3 h-3"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </button>

              {/* Dropdown menu */}
              {dropdownOpen && (
                <ul
                  id="member-dropdown"
                  role="menu"
                  className="absolute right-0 mt-2 w-48 rounded-md bg-white shadow-lg p-1 border border-gray-200 dark:bg-gray-800 dark:border-gray-700 z-10"
                >
                  {members.map((id) => {
                    const m = MEMBER_MAP[id]
                    const isActive = id === currentMemberId
                    return (
                      <li
                        key={id}
                        role="menuitem"
                        onClick={() => switchMember(id)}
                        className={`flex items-center gap-2 px-2 py-1 text-sm ${
                          isActive
                            ? "bg-primary-100 text-primary dark:bg-primary-900 dark:text-primary-100"
                            : "hover:bg-gray-100 dark:hover:bg-gray-900"
                        }`}
                      >
                        <span>{m.name}</span>
                        {isActive && (
                          <span className="text-xs font-medium text-primary">✓</span>
                        )}
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>

            {/* Light/dark mode toggle */}
            <button
              onClick={toggleDarkMode}
              className="p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-900 transition-colors"
              aria-label="Toggle light/dark mode"
            >
              {isDark ? (
                <svg
                  className="w-5 h-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M20.39 4.28a10 10 0 1 0-14.62 14.62" />
                  <path d="M20.39 4.28L19.7 2.12a7 7 0 0 1 1.48-9.99" />
                </svg>
              ) : (
                <svg
                  className="w-5 h-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <circle cx="12" cy="12" r="5" />
                  <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42" />
                </svg>
              )}
            </button>

            {/* Reset demo button */}
            <button
              onClick={reset}
              className="px-3 py-1 text-xs text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300"
              aria-label="Reset demo data"
            >
              Reset demo
            </button>
          </div>
        </div>
      </div>
    </header>
  )
}