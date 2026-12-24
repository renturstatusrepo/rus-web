"use client";

import { BTN } from "@/components/dashboard/ui";

export default function DashboardError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="rounded-[14px] border border-dash-line bg-white px-6 py-14 text-center">
      <h1 className="text-xl font-semibold">We couldn’t load this page</h1>
      <p className="mx-auto mt-2 max-w-md text-[15px] text-dash-muted">Your orders and money are safe. Please try again in a moment.</p>
      <button type="button" onClick={reset} className={`${BTN.primary} mt-5`}>
        Try again
      </button>
    </div>
  );
}
