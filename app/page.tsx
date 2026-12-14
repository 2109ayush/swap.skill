"use client"

import { Header } from "@/components/header"
import type { JSX } from "react"

export default function Home(): JSX.Element {
  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-gray-900 transition-colors duration-200">
      <Header />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="py-20 px-6 sm:py-32 flex flex-col items-center text-center max-w-5xl mx-auto">
          <h1 className="text-5xl sm:text-7xl font-extrabold text-gray-900 dark:text-white tracking-tight leading-tight">
            Unlock New Skills Through <br />
            <span className="text-primary bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-purple-600">
              Peer Exchange
            </span>
          </h1>
          <p className="mt-8 text-xl text-gray-600 dark:text-gray-400 max-w-2xl leading-relaxed">
            SkillSwap is a peer-to-peer platform where students exchange knowledge.
            No money involved—just your skills, your time, and a community of learners.
          </p>

          <div className="mt-12 flex flex-col sm:flex-row gap-4">
            <a
              href="/marketplace"
              className="px-8 py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-lg shadow-lg shadow-blue-200 dark:shadow-none transition-all hover:scale-105"
            >
              Explore Marketplace
            </a>
            <a
              href="/mentor"
              className="px-8 py-4 bg-white dark:bg-gray-800 text-gray-900 dark:text-white border border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600 rounded-xl font-bold text-lg transition-all"
            >
              Become a Mentor
            </a>
          </div>
        </section>

        {/* Features Section */}
        <section className="py-20 bg-gray-50 dark:bg-gray-800/50">
          <div className="max-w-7xl mx-auto px-6">
            <h2 className="text-3xl font-bold text-center text-gray-900 dark:text-white mb-16">
              How SkillSwap Works
            </h2>

            <div className="grid md:grid-cols-3 gap-12">
              <div className="p-8 bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm transition-transform hover:shadow-md">
                <div className="w-14 h-14 bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center rounded-xl mb-6">
                  <span className="text-2xl">🔍</span>
                </div>
                <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-4">Discover Skills</h3>
                <p className="text-gray-600 dark:text-gray-400">
                  Browse our marketplace to find peers offering mentorship in everything from Python to Piano.
                </p>
              </div>

              <div className="p-8 bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm transition-transform hover:shadow-md">
                <div className="w-14 h-14 bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center rounded-xl mb-6">
                  <span className="text-2xl">⏳</span>
                </div>
                <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-4">Exchange Time</h3>
                <p className="text-gray-600 dark:text-gray-400">
                  Book sessions using your token balance. Earn more tokens by mentoring others in your areas of expertise.
                </p>
              </div>

              <div className="p-8 bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm transition-transform hover:shadow-md">
                <div className="w-14 h-14 bg-green-100 dark:bg-green-900/30 flex items-center justify-center rounded-xl mb-6">
                  <span className="text-2xl">🚀</span>
                </div>
                <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-4">Grow Together</h3>
                <p className="text-gray-600 dark:text-gray-400">
                  Track your learning progress, receive ratings, and build your reputation as a trusted mentor.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-24 text-center">
          <div className="max-w-4xl mx-auto px-6 py-16 bg-gradient-to-r from-blue-600 to-indigo-700 rounded-[3rem] shadow-2xl text-white">
            <h2 className="text-4xl font-bold mb-6">Ready to swap skills?</h2>
            <p className="text-xl text-blue-100 mb-10 max-w-xl mx-auto">
              Join Ayush and 100+ other students sharing their knowledge today.
            </p>
            <a
              href="/marketplace"
              className="px-10 py-5 bg-white text-blue-700 rounded-2xl font-bold text-xl hover:bg-blue-50 transition-all shadow-lg"
            >
              Get Started Now
            </a>
          </div>
        </section>
      </main>

      <footer className="py-12 border-t border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 text-center text-gray-500 dark:text-gray-400">
        <div className="max-w-7xl mx-auto px-6">
          <p>© 2026 SkillSwap | Created by Ayush Kumar (2601040072)</p>
        </div>
      </footer>
    </div>
  )
}
