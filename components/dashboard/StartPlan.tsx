"use client";

import { useState, useTransition } from "react";
import { startPlan } from "@/app/marketplace/sell/brief-actions";
import { formatPrice } from "@/lib/format";
import type { PlanOffer } from "@/lib/creators";
import { BTN, ButtonLink, Notice } from "./ui";

export default function StartPlan({ offers, balance }: { offers: PlanOffer[]; balance: number }) {
  const free = (o: PlanOffer) => o.open && o.placesLeft !== 0;
  const [key, setKey] = useState(offers.find(free)?.key ?? "");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const chosen = offers.find((o) => o.key === key);
  const short = chosen ? chosen.monthly - balance : 0;

  if (!chosen) return <p className="mt-4 text-[15px] text-dash-muted">Every plan is full right now. Please check again soon.</p>;

  return (
    <form
      className="mt-4 space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (short > 0) return;
        start(async () => {
          setError("");
          const res = await startPlan(chosen.key);
          if (!res.ok) setError(res.error);
        });
      }}
    >
      <fieldset disabled={pending} className="grid gap-3 sm:grid-cols-3">
        <legend className="sr-only">Choose a plan</legend>
        {offers.map((o) => (
          <label
            key={o.key}
            className={`flex gap-3 rounded-[10px] border p-4 has-checked:border-dash-accent has-checked:bg-dash-tint ${free(o) ? "cursor-pointer border-[#c9cee0]" : "border-dash-line text-dash-muted"}`}
          >
            <input type="radio" name="plan" value={o.key} checked={o.key === key} disabled={!free(o)} onChange={() => setKey(o.key)} className="mt-1 size-4 shrink-0 accent-dash-accent" />
            <span className="min-w-0">
              <span className="block text-[15px] font-semibold">{o.name}</span>
              <span className="block text-lg font-bold tabular-nums">{formatPrice(o.monthly)}</span>
              <span className="block text-sm text-dash-muted">
                a month{!o.open ? ", opening soon" : o.placesLeft === 0 ? ", full for now" : o.placesLeft !== null ? `, ${o.placesLeft} left` : ""}
              </span>
            </span>
          </label>
        ))}
      </fieldset>
      {error && <Notice tone="bad">{error}</Notice>}
      {short > 0 ? (
        <div className="space-y-3">
          <p className="text-[15px]">
            You have {formatPrice(balance)} in your wallet. Add {formatPrice(short)} more to start this plan.
          </p>
          <ButtonLink href="/dashboard/wallet#add-money" kind="primary">
            Add money
          </ButtonLink>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-[15px]">
            {formatPrice(chosen.monthly)} leaves your wallet now, and again each month until you end the plan. You have {formatPrice(balance)}.
          </p>
          <button type="submit" disabled={pending} className={BTN.primary}>
            {pending ? "Starting…" : `Pay ${formatPrice(chosen.monthly)} and start`}
          </button>
        </div>
      )}
    </form>
  );
}
