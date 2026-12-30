"use server";

import { revalidatePath } from "next/cache";
import { callApi, errorMessage, getToken } from "@/lib/account";
import { normalizeRefCode } from "@/lib/campaign";
import { getDrop } from "@/lib/campaigns";

export type WatchResult = { ok: true; earned: number } | { ok: false; error: string };

/**
 * Records that this viewer watched a drop, which is what pays them.
 *
 * The amount is not sent and cannot be: the API pays whatever the advertiser set, to whoever the
 * token belongs to. This only reports that the watch happened, so the worst a tampered page can do
 * is claim a view it did not earn — which the API already limits to one per person per drop, at the
 * advertiser's own rate, out of a budget that has to cover it.
 */
export async function recordWatch(campaignId: string, via?: string | null): Promise<WatchResult> {
  if (!campaignId) return { ok: false, error: "That drop could not be found." };

  const token = await getToken();
  if (!token) return { ok: false, error: "Sign in to earn from this drop." };

  // The sharer whose link brought them here, if any. The API checks the code belongs to this drop.
  const refCode = normalizeRefCode(via);
  const res = await callApi("/activity/create", {
    method: "POST",
    token,
    body: { campaignId, type: "view", ...(refCode && { refCode }) },
  });

  if (!res.ok) return { ok: false, error: errorMessage(res, "We couldn’t record that watch. Please try again.") };

  revalidatePath("/drops");
  revalidatePath(`/drops/${campaignId}`);

  // What it actually paid is the drop's own rate, read back rather than assumed
  const drop = await getDrop(campaignId);
  return { ok: true, earned: drop?.type === "free" ? 0 : (drop?.reward ?? 0) };
}

export type LikeResult = { ok: boolean; error?: string };

export async function likeDrop(campaignId: string): Promise<LikeResult> {
  if (!campaignId) return { ok: false, error: "That drop could not be found." };

  const token = await getToken();
  if (!token) return { ok: false, error: "Sign in to like this drop." };

  const res = await callApi("/activity/create", {
    method: "POST",
    token,
    body: { campaignId, type: "like" },
  });

  if (!res.ok) return { ok: false, error: errorMessage(res, "We couldn’t record that. Please try again.") };

  revalidatePath(`/drops/${campaignId}`);
  return { ok: true };
}

/** A share link that credits this viewer when someone follows it and watches. */
export async function getShareLink(campaignId: string): Promise<{ url: string } | { error: string }> {
  const token = await getToken();
  if (!token) return { error: "Sign in to share this drop and earn." };

  const res = await callApi(`/campaign/${encodeURIComponent(campaignId)}/share-link`, {
    method: "POST",
    token,
    body: { platform: "web" },
  });

  const url = res.ok ? res.body?.data?.share_url : null;
  if (typeof url !== "string" || !url) {
    return { error: errorMessage(res, "We couldn’t make a share link just now.") };
  }

  // Recording the share is what the app does too; it pays coins, not cash
  await callApi("/activity/create", { method: "POST", token, body: { campaignId, type: "share" } });
  return { url };
}
