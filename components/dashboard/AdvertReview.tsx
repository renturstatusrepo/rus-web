"use client";

import { useActionState } from "react";
import { reviewAdvert, type ReviewState } from "@/app/marketplace/sell/actions";
import SubmitButton from "@/components/marketplace/SubmitButton";
import { BTN, FIELD, Notice } from "./ui";

export default function AdvertReview({ id, version }: { id: string; version: number }) {
  const [state, action] = useActionState<ReviewState, FormData>(reviewAdvert, null);
  const fields = (decision: string) => (
    <>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="version" value={version} />
      <input type="hidden" name="decision" value={decision} />
    </>
  );
  return (
    <div className="flex flex-col gap-2.5">
      {state?.error && <Notice tone="bad">{state.error}</Notice>}
      <form action={action}>
        {fields("approve")}
        <SubmitButton bare className={`${BTN.primary} w-full`} pendingText="Approving…">Approve</SubmitButton>
      </form>
      <details className="group">
        <summary className={`${BTN.plain} w-full cursor-pointer list-none`}>Ask for changes</summary>
        <form action={action} className="mt-3 space-y-3">
          {fields("changes")}
          <label className="block text-sm font-semibold">
            What should change?
            <textarea name="comment" required minLength={3} maxLength={1000} rows={3} className={`${FIELD} py-2.5`} />
          </label>
          <SubmitButton bare className={`${BTN.plain} w-full`} pendingText="Sending…">Send to the creator</SubmitButton>
        </form>
      </details>
      <form action={action} onSubmit={(e) => { if (!confirm("Turn this advert down? The creator will be told, and it won’t run.")) e.preventDefault(); }}>
        {fields("decline")}
        <SubmitButton bare className="min-h-11 w-full text-sm font-semibold text-dash-muted hover:text-[#9b2417]" pendingText="Saving…">
          Turn it down
        </SubmitButton>
      </form>
    </div>
  );
}
