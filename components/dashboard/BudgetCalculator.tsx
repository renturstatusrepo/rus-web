"use client";

import { useState } from "react";
import { FORMATS, MIN_BUDGET, MIN_REWARD, REWARD_SHARE, type Format } from "@/lib/campaign-fields";
import { formatPrice } from "@/lib/format";
import { ButtonLink, FIELD, Panel } from "./ui";

export default function BudgetCalculator() {
  const [format, setFormat] = useState<Format>("video");
  const [budget, setBudget] = useState("10000");

  const amount = Math.max(0, Math.floor(Number(budget)) || 0);
  const viewers = amount * REWARD_SHARE;
  const enough = amount >= MIN_BUDGET;

  return (
    <Panel>
      <h2 className="text-lg font-semibold">What will a budget get you?</h2>
      <div className="mt-4 grid gap-8 lg:grid-cols-2">
        <div>
          <fieldset className="flex flex-wrap gap-2.5">
            <legend className="sr-only">Type of advert</legend>
            {[...FORMATS].reverse().map((f) => (
              <label
                key={f.value}
                className="flex min-h-[60px] flex-1 basis-32 cursor-pointer items-center gap-3 rounded-[10px] border border-[#b4bad0] px-3.5 has-checked:border-dash-accent has-checked:bg-dash-tint"
              >
                <input type="radio" name="calc-format" checked={format === f.value} onChange={() => setFormat(f.value)} className="size-[18px] accent-dash-accent" />
                <span>
                  <span className="block text-[15px] font-semibold leading-5">{f.label}</span>
                  <span className="text-[13px] text-dash-muted">from ₦{MIN_REWARD[f.value]}</span>
                </span>
              </label>
            ))}
          </fieldset>
          <label className="mt-4 block text-sm font-semibold">
            Budget (₦)
            <input type="number" inputMode="numeric" min={MIN_BUDGET} step={500} value={budget} onChange={(e) => setBudget(e.target.value)} className={FIELD} />
          </label>
        </div>
        <div aria-live="polite">
          <p className="flex flex-wrap items-baseline gap-x-2.5">
            <strong className="text-[42px] font-bold leading-[50px] tracking-[-0.03em] tabular-nums">{Math.floor(viewers / MIN_REWARD[format]).toLocaleString("en-NG")}</strong>
            <span className="text-[15px]">people paid to {format === "link" ? "visit" : "watch"}, at the lowest reward</span>
          </p>
          <dl className="mt-2 space-y-1.5 text-[15px] tabular-nums">
            <div className="flex justify-between gap-3">
              <dt>Paid to viewers, 70%</dt>
              <dd className="font-semibold">{formatPrice(viewers)}</dd>
            </div>
            <div className="flex justify-between gap-3 text-dash-muted">
              <dt>RUS, 30%</dt>
              <dd>{formatPrice(amount - viewers)}</dd>
            </div>
          </dl>
          {enough ? (
            <ButtonLink href={`/campaigns/new?option=${format}&budget=${amount}`} kind="primary" className="mt-4">
              Start with this budget
            </ButtonLink>
          ) : (
            <p className="mt-4 text-sm font-medium text-[#855000]">The smallest budget is {formatPrice(MIN_BUDGET)}.</p>
          )}
        </div>
      </div>
    </Panel>
  );
}
