"use client";

import { useActionState } from "react";
import SubmitButton from "@/components/marketplace/SubmitButton";
import { setCampaignPaused, type CampaignFormState } from "@/app/campaigns/actions";
import type { CampaignSummary } from "@/lib/campaigns";
import { campaignState } from "@/lib/dashboard";

/**
 * Pauses a running campaign, or resumes a paused one. Shows nothing when there is neither to do.
 *
 * Its budget and what it has spent are untouched either way, and that is said next to the button:
 * "pause" could otherwise read as "refund".
 */
export default function PauseCampaign({ campaign: c }: { campaign: CampaignSummary }) {
  const [state, action] = useActionState<CampaignFormState, FormData>(setCampaignPaused, null);
  const paused = c.status === "inactive";
  if (c.review === "pending" || c.review === "rejected" || (!paused && c.status !== "ongoing")) return null;
  if (paused && c.pausedByAdmin) {
    return <p className="text-sm text-slate-600">RUS paused this campaign. Contact support if you want it to run again.</p>;
  }
  // Out of money. One on a plan may still have more to draw on, so that is left to the API.
  if (!c.planId && campaignState(c).label === "Finished") return null;

  const what = c.questions ? "answers" : "rewards";
  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="id" value={c.id} />
      <input type="hidden" name="paused" value={paused ? "0" : "1"} />
      <SubmitButton variant="secondary" pendingText={paused ? "Resuming…" : "Pausing…"}>
        {paused ? "Resume campaign" : "Pause campaign"}
      </SubmitButton>
      <p className="text-sm text-slate-600">
        {paused
          ? "Nobody can see it while it is paused."
          : c.type === "free"
            ? "Nobody will see it until you resume it."
            : `Nobody will see it until you resume it. What is left of its budget stays with it to pay for ${what}, and isn’t refunded.`}
      </p>
      {state?.error && (
        <p role="alert" className="text-sm font-semibold text-red-700">
          {state.error}
        </p>
      )}
    </form>
  );
}
