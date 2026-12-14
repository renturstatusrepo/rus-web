"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

export default function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const playStoreUrl = "https://play.google.com/store/apps/details?id=com.renturstatus.rus";

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-8 py-3.5">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        {/* Brand Logo */}
        <Link href="/" className="flex items-center gap-3 group">
          <div className="relative size-10 flex items-center justify-center transition-transform group-hover:scale-105">
            <Image
              src="/logo-192.webp"
              alt="RUS Logo"
              width={40}
              height={40}
              className="object-contain"
              priority
            />
          </div>
          <span className="text-xl font-extrabold tracking-tight text-purple-700">
            RUS
          </span>
        </Link>

        {/* Desktop Nav */}
        {/* gap-6, not gap-8: six items at gap-8 wrap on a narrow laptop */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-slate-600">
          <Link href="/marketplace" className="text-purple-700 hover:text-purple-900 transition-colors">
            Marketplace
          </Link>
          <Link href="/drops" className="text-purple-700 hover:text-purple-900 transition-colors">
            Drops
          </Link>
          {/* Goes to the advertiser's own drops, behind the sign-in the page itself asks for — the
              same shape as "Sell" in the marketplace nav */}
          <Link href="/campaigns" className="hover:text-purple-700 transition-colors">
            Advertise
          </Link>
          <Link href="/#features" className="hover:text-purple-700 transition-colors">
            About
          </Link>
          <Link href="/#download" className="hover:text-purple-700 transition-colors">
            Mobile App
          </Link>
          <Link href="/#how-it-works" className="hover:text-purple-700 transition-colors">
            How it works
          </Link>
        </nav>

        {/* Primary CTA */}
        <div className="hidden md:flex items-center gap-3">
          <a
            href={playStoreUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-purple-700 hover:bg-purple-800 text-white text-xs sm:text-sm font-bold shadow-lg shadow-purple-700/20 transition-all hover:scale-[1.02] active:scale-[0.98]"
          >
            <span>Download App</span>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3" />
            </svg>
          </a>
        </div>

        {/* Mobile menu trigger */}
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="md:hidden p-2 text-slate-700 hover:text-purple-700 transition-colors"
          aria-label="Toggle menu"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            {mobileMenuOpen ? (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            ) : (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
            )}
          </svg>
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden pt-4 pb-3 border-t border-slate-100 mt-3 animate-fade-in-up">
          <div className="flex flex-col gap-3">
            <Link
              href="/marketplace"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2 text-sm font-bold text-purple-700 hover:text-purple-900"
            >
              Marketplace
            </Link>
            <Link
              href="/drops"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2 text-sm font-bold text-purple-700 hover:text-purple-900"
            >
              Drops
            </Link>
            <Link
              href="/campaigns"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2 text-sm font-semibold text-slate-700 hover:text-purple-700"
            >
              Advertise
            </Link>
            <Link
              href="/#features"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2 text-sm font-semibold text-slate-700 hover:text-purple-700"
            >
              About
            </Link>
            <Link
              href="/#download"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2 text-sm font-semibold text-slate-700 hover:text-purple-700"
            >
              Mobile App
            </Link>
            <Link
              href="/#how-it-works"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2 text-sm font-semibold text-slate-700 hover:text-purple-700"
            >
              How it works
            </Link>

            <a
              href={playStoreUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-purple-700 hover:bg-purple-800 text-white font-bold text-sm shadow-md"
            >
              <span>Download Mobile App</span>
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
