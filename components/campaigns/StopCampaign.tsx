"use client";

import { useActionState } from "react";
import SubmitButton from "@/components/marketplace/SubmitButton";
import { stopCampaign, type CampaignFormState } from "@/app/campaigns/actions";

/**
 * Takes a campaign out of circulation.
 *
 * There is no paused state in the API, so this is the same soft stop the app uses: the campaign and
 * everything it has spent stay exactly as they are, it simply stops being shown. Said plainly on
 * the button, because "stop" could otherwise read as "delete and refund".
 */
export default function StopCampaign({ id }: { id: string }) {
  const [state, action] = useActionState<CampaignFormState, FormData>(stopCampaign, null);

  return (
    <form action={action} className="flex items-center gap-3">
      <input type="hidden" name="id" value={id} />
      <SubmitButton variant="secondary" pendingText="Stopping…">
        Stop showing this campaign
      </SubmitButton>
      {state?.error && (
        <span role="alert" className="text-sm font-semibold text-red-700">
          {state.error}
        </span>
      )}
    </form>
  );
}
