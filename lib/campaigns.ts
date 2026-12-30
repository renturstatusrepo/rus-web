// Server-only helpers for an advertiser's own campaigns ("drops").
//
// The app has run the whole advertising product since launch and the web had none of it: an
// advertiser could not see what a campaign had spent, let alone start one. Everything here talks to
// the same endpoints the app uses, so the two cannot drift apart on what a campaign is.
import "server-only";
import { cache } from "react";
import { callApi, getToken } from "@/lib/account";
// The form that collects these runs in the browser, so the choices and limits live apart from this
// server-only module rather than being duplicated either side
export * from "@/lib/campaign-fields";

const API_URL = process.env.API_URL || "https://api.renturstatus.com/api";
const ASSET_URL = process.env.ASSET_URL || "https://rus-assets.fra1.cdn.digitaloceanspaces.com";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Raw = any;

export type CampaignStatus = "ongoing" | "draft" | "inactive" | "completed" | "awaiting-icon" | "declined" | "cancelled" | "deleted";

export type CampaignSummary = {
  id: string;
  title: string;
  description: string;
  type: string;
  option: string;
  status: CampaignStatus;
  statusIndicator: "active" | "low_funds" | "inactive" | null;
  media: string | null;
  /** The outbound destination for a link drop; null for every other format. */
  link: string | null;
  category: string | null;
  locations: string[];
  budget: number;
  /** What rewards have already cost, in naira. */
  spent: number;
  /** The slice of the budget rewards are paid from — not the whole budget. */
  rewardBudget: number;
  reward: number;
  sharedReward: number;
  views: number;
  likes: number;
  shares: number;
  clicks: number;
  comments: number;
  createdAt: string | null;
  /** What a campaign that pays for answers asks; null for one that pays for views. */
  questions: { text: string; options: string[] }[] | null;
  review: "pending" | "approved" | "rejected" | null;
  /** The monthly plan that funds it, when the wallet doesn't. */
  planId: string | null;
};

function mediaUrl(file: unknown, option: string): string | null {
  if (typeof file !== "string" || !file) return null;
  if (option === "link") return null;
  if (file.startsWith("http")) return file;
  return `${ASSET_URL}/${option === "video" ? "videos" : "images"}/${file}`;
}

function toSummary(c: Raw): CampaignSummary {
  const option = String(c.option ?? "image");
  const budget = Number(c.budget || 0);
  return {
    id: c.id,
    title: c.title ?? "Untitled campaign",
    description: c.description ?? "",
    type: String(c.type ?? "free"),
    option,
    status: (c.status ?? "ongoing") as CampaignStatus,
    statusIndicator: c.statusIndicator ?? null,
    media: mediaUrl(c.content, option),
    link: option === "link" && typeof c.content === "string" ? c.content : null,
    category: typeof c.category === "string" ? c.category : null,
    locations: typeof c.location === "string" ? c.location.split(",").map((s: string) => s.trim()).filter(Boolean) : [],
    budget,
    spent: Number(c.current || 0),
    // Only a metered campaign has one; a free drop pays nothing, so there is nothing to meter
    rewardBudget: Number(c.rewardBudget || 0),
    reward: Number(c.reward || 0),
    sharedReward: Number(c.shared_reward ?? c.sharedReward ?? 0),
    views: Number(c.views || 0),
    likes: Number(c.likes || 0),
    shares: Number(c.shares || 0),
    clicks: Number(c.clicks || 0),
    comments: Number(c.comments || 0),
    createdAt: c.created_at ?? null,
    questions:
      c.goal === "feedback"
        ? (Array.isArray(c.questions) ? c.questions : []).map((q: Raw) => ({ text: String(q?.text ?? ""), options: Array.isArray(q?.options) ? q.options.map(String) : [] }))
        : null,
    review: c.review ?? null,
    planId: c.plan_id ?? null,
  };
}

/** The signed-in advertiser's own drops, newest first. */
export const getMyCampaigns = cache(async (): Promise<CampaignSummary[]> => {
  const token = await getToken();
  if (!token) return [];
  const res = await callApi(`/campaigns/user?page=1&limit=100&all=true`, { token });
  const rows: Raw[] = Array.isArray(res.body?.data) ? res.body.data : [];
  return rows.filter((c) => !c.deleted).map(toSummary);
});

/**
 * One drop, for its owner.
 *
 * The campaign endpoint is public, so ownership is checked here: a campaign id is guessable and the
 * figures on this page — what it has spent, what is left — are the advertiser's business alone.
 */
export async function getMyCampaign(id: string, userId: string): Promise<CampaignSummary | null> {
  if (!id) return null;
  const res = await callApi(`/campaign/${encodeURIComponent(id)}`, { token: await getToken() });
  const c = res.ok ? res.body?.data : null;
  if (!c?.id) return null;
  const owns = c.advertiser_id === userId || c.user_id === userId;
  return owns ? toSummary(c) : null;
}

export type Category = { slug: string; title: string };

export async function getCategories(): Promise<Category[]> {
  try {
    const res = await fetch(`${API_URL}/categories?page=1&limit=100`, { next: { revalidate: 3600 } });
    if (!res.ok) return [];
    const json = await res.json();
    const rows: Raw[] = Array.isArray(json?.data) ? json.data : [];
    return rows.map((c) => ({ slug: String(c.slug ?? ""), title: String(c.title ?? c.slug ?? "") })).filter((c) => c.slug);
  } catch (error) {
    console.error("Categories fetch failed", error);
    return [];
  }
}

/** Uploads a drop's picture or video and returns the stored filename. */
export async function uploadMedia(token: string, file: File, kind: "image" | "video"): Promise<string | null> {
  const body = new FormData();
  body.append("file", file, file.name || kind);
  try {
    const res = await fetch(`${API_URL}/upload/${kind}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body,
      cache: "no-store",
    });
    const json = await res.json().catch(() => null);
    const name = json?.data?.file;
    return res.ok && json?.success !== false && typeof name === "string" ? name : null;
  } catch (error) {
    console.error(`${kind} upload failed`, error);
    return null;
  }
}

/** What rewards may still be paid out of, and how far through it the campaign is. */
export function spend(campaign: CampaignSummary) {
  const cap = campaign.rewardBudget;
  const spent = Math.min(campaign.spent, cap || Infinity);
  return {
    cap,
    spent,
    remaining: Math.max(0, cap - spent),
    percent: cap > 0 ? Math.min(100, (spent / cap) * 100) : 0,
    // One on a monthly plan that used nothing has given all its money back, but it was never a free campaign
    metered: cap > 0 || campaign.planId !== null,
  };
}

// ── Watching drops to earn ────────────────────────────────────────────────────

export type WatchableDrop = CampaignSummary & {
  advertiser: string | null;
  advertiserPhoto: string | null;
  /** Whether this viewer has already been paid for watching. One view per person, ever. */
  watched: boolean;
  liked: boolean;
};

function toWatchable(c: Raw): WatchableDrop {
  return {
    ...toSummary(c),
    advertiser: c.users?.name ?? c.users?.username ?? c.businesses?.name ?? null,
    advertiserPhoto:
      typeof c.users?.photo === "string" && c.users.photo
        ? c.users.photo.startsWith("http")
          ? c.users.photo
          : `${ASSET_URL}/images/${c.users.photo}`
        : null,
    watched: c.viewExists === true,
    liked: c.likeExists === true,
  };
}

/**
 * Drops anyone can watch right now.
 *
 * The API serves only campaigns that are ongoing, and reports one that can no longer afford its own
 * reward as inactive — so those are dropped here rather than offered to someone who would watch an
 * advert and not be paid for it. One that asks questions pays for answers, never for watching.
 */
export async function getWatchableDrops(page = 1): Promise<{ drops: WatchableDrop[]; total: number }> {
  const token = await getToken();
  const res = await callApi(`/campaigns/public?page=${page}&limit=24`, { token });
  const rows: Raw[] = Array.isArray(res.body?.data) ? res.body.data : [];
  return {
    drops: rows.filter((c) => c.statusIndicator !== "inactive" && c.goal !== "feedback").map(toWatchable),
    total: Number(res.body?.total || rows.length),
  };
}

/** One drop to watch. Sends the token when there is one, so the page knows if it was already watched. */
export async function getDrop(id: string): Promise<WatchableDrop | null> {
  if (!id) return null;
  const res = await callApi(`/campaign/${encodeURIComponent(id)}`, { token: await getToken() });
  const c = res.ok ? res.body?.data : null;
  return c?.id && c.goal !== "feedback" ? toWatchable(c) : null;
}

export type LeaderboardEntry = {
  userId: string;
  name: string;
  username: string | null;
  photo: string | null;
  points: number;
};

export async function getLeaderboard(): Promise<LeaderboardEntry[]> {
  try {
    const res = await fetch(`${API_URL}/activity/leaderboard?page=1&limit=25`, { next: { revalidate: 300 } });
    if (!res.ok) return [];
    const json = await res.json();
    const rows: Raw[] = Array.isArray(json?.data) ? json.data : [];
    return rows.map((r) => ({
      userId: String(r.user_id ?? r.userId ?? ""),
      name: r.name || r.username || "Someone",
      username: r.username ?? null,
      photo:
        typeof r.photo === "string" && r.photo
          ? r.photo.startsWith("http")
            ? r.photo
            : `${ASSET_URL}/images/${r.photo}`
          : null,
      points: Number(r.points ?? r.total ?? r.count ?? 0),
    }));
  } catch (error) {
    console.error("Leaderboard fetch failed", error);
    return [];
  }
}
