"use client";

import { useState } from "react";
import type { SalesDay } from "@/lib/dashboard";
import { formatPrice } from "@/lib/format";

const short = (n: number) =>
  n === 0 ? "0" : n >= 1_000_000 ? `₦${+(n / 1_000_000).toFixed(2)}m` : n >= 1000 ? `₦${+(n / 1000).toFixed(2)}k` : `₦${+n.toFixed(2)}`;

export default function SalesChart({ days, total, orders, max }: { days: SalesDay[]; total: number; orders: number; max: number }) {
  const [active, setActive] = useState<number | null>(null);
  const day = active === null ? null : days[active];
  const count = day ? day.orders : orders;

  return (
    <>
      <p className="mt-2.5 flex flex-wrap items-baseline gap-x-2.5">
        <strong className="text-[26px] font-bold leading-[34px] tracking-[-0.02em]">{formatPrice(day ? day.value : total)}</strong>
        <span className="text-sm text-dash-muted">
          from {count} {count === 1 ? "order" : "orders"} {day ? `on ${day.label}` : "in the last 30 days"}
        </span>
      </p>
      <div role="group" aria-label="Sales by day" className="relative ml-12 mt-4 h-[190px]" onMouseLeave={() => setActive(null)}>
        {[0, 0.5, 1].map((g) => (
          <div key={g} className={`absolute inset-x-0 border-t ${g === 0 ? "border-[#b9bfd3]" : "border-[#e9ebf3]"}`} style={{ bottom: `${g * 100}%` }}>
            <span className="absolute -left-12 -top-2 w-10 text-right text-xs leading-4 text-dash-muted">{short(max * g)}</span>
          </div>
        ))}
        <div className="absolute inset-0 flex">
          {days.map((d, i) => (
            <button
              key={d.day}
              type="button"
              // Empty days are skipped by the keyboard: there is nothing to read on them
              tabIndex={d.orders ? 0 : -1}
              aria-label={`${d.label}: ${formatPrice(d.value)} from ${d.orders} ${d.orders === 1 ? "order" : "orders"}`}
              onMouseEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(null)}
              onClick={() => setActive(i)}
              className="flex min-w-0 flex-1 cursor-default items-end justify-center px-px focus-visible:outline-2 focus-visible:outline-dash-accent"
            >
              <span
                className={`block w-[78%] max-w-4 rounded-t ${active === i ? "bg-dash-ink" : "bg-[#4a5fb0]"}`}
                style={{ height: `${(d.value / max) * 100}%`, minHeight: d.value > 0 ? 3 : 0 }}
              />
            </button>
          ))}
        </div>
      </div>
      <p aria-hidden="true" className="ml-12 mt-1.5 flex justify-between text-xs leading-4 text-dash-muted">
        <span>{days[0].label}</span>
        <span>{days[Math.floor(days.length / 2)].label}</span>
        <span>{days[days.length - 1].label}</span>
      </p>
    </>
  );
}
