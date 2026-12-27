"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { callApi, errorMessage, getAccount, getToken } from "@/lib/account";
import { canPaySharers } from "@/lib/creators";
import { getMyBusiness } from "@/lib/seller";

const BRIEFS = "/marketplace/sell/briefs";

export type BriefInput = {
  id?: string;
  title: string;
  description: string;
  avoid: string;
  mode: "open" | "single";
  needsApproval: boolean;
  reward: number;
  /** Paid to whoever shared an advert, for each view through their link */
  sharedReward: number;
  creatorRate: number;
};
export type ActionResult = { ok: true } | { ok: false; error: string };

const fail = (error: string): ActionResult => ({ ok: false, error });
const words = (value: unknown, max: number) => (typeof value === "string" ? value.trim().slice(0, max) : "");

async function requireSession() {
  const token = await getToken();
  const account = token ? await getAccount() : null;
  if (!token || !account) redirect(`/marketplace/login?next=${BRIEFS}`);
  return { token, account };
}

/** Opens a brief, or saves changes to one. The API holds the rules on rewards, shares and plans. */
export async function saveBrief(input: BriefInput): Promise<ActionResult> {
  const { token } = await requireSession();
  const id = words(input?.id, 60);
  const title = words(input?.title, 120);
  const description = words(input?.description, 2000);
  if (!title) return fail("Give your brief a name.");
  if (!description) return fail("Say what you sell and what the advert should say.");
  const reward = Math.round(Number(input.reward));
  if (!(reward >= 15)) return fail("Pay each viewer ₦15 or more.");
  const sharedReward = Math.round(Number(input.sharedReward) || 0);
  if (sharedReward < 0) return fail("The reward for a shared view can’t be below ₦0.");
  const mode = input.mode === "single" ? "single" : "open";
  const [business, sharers] = await Promise.all([id ? null : getMyBusiness(), canPaySharers()]);

  const res = await callApi(id ? `/creators/briefs/${encodeURIComponent(id)}/edit` : "/creators/briefs", {
    method: "POST",
    token,
    body: {
      title,
      description,
      avoid: words(input.avoid, 1000),
      mode,
      needsApproval: mode === "single" || input.needsApproval !== false,
      reward,
      ...(sharers && { sharedReward }),
      creatorRate: Number(input.creatorRate),
      ...(business && { businessId: business.id }),
    },
  });
  revalidatePath("/marketplace/sell", "layout");
  // No answer is not a refusal: a second try could open the same brief twice
  if (!id && res.status >= 500) return fail("We didn’t hear back in time. Check your briefs before you try again.");
  if (!res.ok) return fail(errorMessage(res, "We couldn’t save your brief. Please try again."));
  // Saved, but the plan can’t pay the new reward, so the API says some adverts aren’t showing
  const short = id && /cannot cover/.test(String(res.body?.message ?? ""));
  redirect(`${BRIEFS}?done=${short ? "short" : id ? "saved" : "opened"}`);
}

export async function closeBrief(id: string): Promise<ActionResult> {
  const { token } = await requireSession();
  const res = await callApi(`/creators/briefs/${encodeURIComponent(words(id, 60))}/close`, { method: "POST", token });
  if (!res.ok) return fail(errorMessage(res, "We couldn’t close the brief. Please try again."));
  revalidatePath("/marketplace/sell", "layout");
  redirect(`${BRIEFS}?done=closed`);
}

/** Starts a monthly plan. Its first month leaves the wallet now, so the button names the amount. */
export async function startPlan(plan: string): Promise<ActionResult> {
  const { token } = await requireSession();
  if (!["starter", "growth", "scale"].includes(plan)) return fail("Choose a plan.");
  const business = await getMyBusiness();
  const res = await callApi("/plans/subscribe", { method: "POST", token, body: { plan, ...(business && { businessId: business.id }) } });
  revalidatePath("/dashboard", "layout");
  revalidatePath("/marketplace/sell", "layout");
  if (res.status >= 500) return fail("We didn’t hear back in time. Refresh this page to see whether your plan started.");
  if (!res.ok) return fail(errorMessage(res, "We couldn’t start your plan. Please try again."));
  return { ok: true };
}

export async function endPlan(): Promise<ActionResult> {
  const { token } = await requireSession();
  const res = await callApi("/plans/cancel", { method: "POST", token });
  revalidatePath("/dashboard", "layout");
  revalidatePath("/marketplace/sell", "layout");
  if (res.status >= 500) return fail("We didn’t hear back in time. Refresh this page to see whether your plan ended.");
  if (!res.ok) return fail(errorMessage(res, "We couldn’t end your plan. Please try again."));
  redirect(`${BRIEFS}?done=ended`);
}

/** Lets the plan pay for views again, which every brief needs. What else it pays for stays as it is. */
export async function turnOnViews(): Promise<ActionResult> {
  const { token } = await requireSession();
  const now = await callApi("/plans", { token });
  const goals: unknown[] = now.ok && Array.isArray(now.body?.data?.mine?.goals) ? now.body.data.mine.goals : [];
  const res = await callApi("/plans/goals", { method: "POST", token, body: { goals: [...new Set([...goals, "seen"])] } });
  if (!res.ok) return fail(errorMessage(res, "We couldn’t change your plan. Please try again."));
  revalidatePath("/marketplace/sell", "layout");
  return { ok: true };
}
