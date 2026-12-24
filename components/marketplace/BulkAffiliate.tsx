"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { bulkAffiliate, type BulkAffiliateState } from "@/app/marketplace/sell/actions";
import { BTN, FIELD, Notice, Panel } from "@/components/dashboard/ui";

/**
 * A submit button that carries which scope was chosen. The browser sends the name and value of the
 * button that was actually pressed, so "ticked" and "all" need no state of their own.
 */
function ScopeButton({ scope, kind, children }: { scope: "selected" | "all"; kind: "primary" | "plain"; children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" name="scope" value={scope} disabled={pending} aria-busy={pending} className={BTN[kind]}>
      {pending ? "Applying…" : children}
    </button>
  );
}

/**
 * Sets the affiliate commission across a catalogue in one go. It wraps the product list, so the
 * checkboxes beside each product are part of this form.
 */
export default function BulkAffiliate({
  children,
  productCount,
  minRate,
  maxRate,
}: {
  children: React.ReactNode;
  /** The seller's whole catalogue, which "all" covers whatever the list is filtered to */
  productCount: number;
  minRate: number;
  maxRate: number;
}) {
  const [state, action] = useActionState<BulkAffiliateState, FormData>(bulkAffiliate, null);

  return (
    <form action={action} className="flex flex-col gap-6">
      {state?.error && <Notice tone="bad">{state.error}</Notice>}
      {state?.done && <Notice tone="good">{state.done}</Notice>}
      {children}
      <Panel>
        <h2 className="text-base font-semibold">Let affiliates sell for you</h2>
        <p className="mt-0.5 max-w-2xl text-sm leading-5 text-dash-muted">
          They share your products and earn a commission on each sale, from {minRate}% to {maxRate}%, taken from your share. Set 0 to stop offering it.
          Sales already made keep their rate.
        </p>
        <div className="mt-3 flex flex-wrap items-end gap-2.5">
          <label className="text-sm font-semibold">
            Commission (%)
            <input name="rate" type="number" inputMode="decimal" min={0} max={maxRate} step={0.5} defaultValue={minRate} required className={`${FIELD} !w-32 block`} />
          </label>
          <ScopeButton scope="selected" kind="primary">
            Apply to ticked
          </ScopeButton>
          <ScopeButton scope="all" kind="plain">
            Apply to all {productCount}
          </ScopeButton>
        </div>
      </Panel>
    </form>
  );
}
