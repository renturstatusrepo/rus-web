"use client";

import { useState, useTransition } from "react";
import { closeBrief, endPlan, turnOnViews, type ActionResult } from "@/app/marketplace/sell/brief-actions";
import { formatPrice } from "@/lib/format";
import { BTN, Notice } from "./ui";

function ActionButton({ run, ask, label, busy, className }: { run: () => Promise<ActionResult>; ask?: string; label: string; busy: string; className: string }) {
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, start] = useTransition();
  return (
    <>
      <button
        type="button"
        disabled={pending}
        className={className}
        onClick={() => {
          if (!ask || confirm(ask)) start(async () => setResult(await run()));
        }}
      >
        {pending ? busy : label}
      </button>
      {result && !result.ok && <Notice tone="bad">{result.error}</Notice>}
    </>
  );
}

export function CloseBrief({ id, live }: { id: string; live: number }) {
  return (
    <ActionButton
      run={() => closeBrief(id)}
      ask={`Close this brief? Creators can’t send any more adverts${live > 0 ? ", the ones running now will stop, and money they haven’t used goes back to your plan" : ""}. You can’t open it again.`}
      label="Close brief"
      busy="Closing…"
      className={BTN.danger}
    />
  );
}

export function EndPlan({ balance }: { balance: number }) {
  return (
    <ActionButton
      run={endPlan}
      ask={`End your plan?${balance > 0 ? ` ${formatPrice(balance)} not yet used goes back to your wallet.` : ""} Adverts already running spend what they hold, then stop.`}
      label="End plan"
      busy="Ending…"
      className={BTN.plain}
    />
  );
}

export function TurnOnViews() {
  return <ActionButton run={turnOnViews} label="Let my plan pay for views" busy="Saving…" className={BTN.primary} />;
}
