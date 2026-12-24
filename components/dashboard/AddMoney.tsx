"use client";

import { useActionState } from "react";
import { addMoney, type TopupState } from "@/app/marketplace/sell/wallet-actions";
import SubmitButton from "@/components/marketplace/SubmitButton";
import type { Gateway } from "@/lib/account";
import { BTN, FIELD, Notice } from "./ui";

export default function AddMoney({ gateways, min }: { gateways: Gateway[]; min: number }) {
  const [state, action] = useActionState<TopupState, FormData>(addMoney, null);
  if (gateways.length === 0) return <p className="mt-2 text-sm text-dash-muted">Card payments are unavailable right now.</p>;
  return (
    <form action={action} className="mt-3 space-y-4">
      <label className="block text-sm font-semibold">
        Amount (₦)
        <input name="amount" type="number" inputMode="numeric" min={min} step={1} required className={FIELD} />
      </label>
      {gateways.length > 1 ? (
        <label className="block text-sm font-semibold">
          Pay with
          <select name="gateway" className={FIELD}>
            {gateways.map((g) => (
              <option key={g.id} value={g.id}>
                {g.label}
              </option>
            ))}
          </select>
        </label>
      ) : (
        <input type="hidden" name="gateway" value={gateways[0].id} />
      )}
      {state?.error && <Notice tone="bad">{state.error}</Notice>}
      <SubmitButton bare className={`${BTN.plain} w-full`} pendingText="Opening the payment page…">
        Continue to payment
      </SubmitButton>
    </form>
  );
}
