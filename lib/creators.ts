// Creator adverts and the monthly plan that pays for them. Server-only reads for the business side.
import "server-only";
import { cache } from "react";
import { callApi, getToken } from "@/lib/account";
import { assetUrl } from "@/lib/marketplace";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Raw = any;
const ASSET_URL = process.env.ASSET_URL || "https://rus-assets.fra1.cdn.digitaloceanspaces.com";

export type AdvertStage =
  | "withdrawn" | "declined" | "changes" | "with_business" | "with_rus" | "failed" | "ready" | "live" | "paused";

export type CreatorAdvert = {
  id: string;
  option: "image" | "video";
  media: string | null;
  caption: string;
  note: string | null;
  version: number;
  stage: AdvertStage;
  createdAt: string;
  updatedAt: string;
  creator: { name: string; photo: string | null };
  /** Reward money its campaign has used so far, once it has run */
  spent: number | null;
  comments: { id: string; from: string; body: string }[];
};

export type Brief = {
  id: string;
  title: string;
  description: string;
  open: boolean;
  /** "open": any creator can take part; "single": the business picks one */
  mode: "open" | "single";
  creatorRate: number;
  reward: number;
  adverts: number;
  waiting: number;
  live: number;
};

export type Plan = {
  id: string;
  name: string;
  monthly: number;
  balance: number;
  renewsOn: string | null;
  /** The last renewal could not be paid; the plan ends if the wallet isn't topped up */
  pastDue: boolean;
  /** Whether it may be spent on views, which is what a brief's adverts use */
  paysForViews: boolean;
  /** Whether it may be spent on answers to questions */
  paysForAnswers: boolean;
};

export type PlanOffer = { key: string; name: string; monthly: number; open: boolean; placesLeft: number | null };

/** A brief as its form needs it. */
export type BriefDetails = {
  id: string;
  title: string;
  description: string;
  avoid: string;
  open: boolean;
  mode: "open" | "single";
  needsApproval: boolean;
  reward: number;
  /** Paid to whoever shared an advert, for each view through their link */
  sharedReward: number;
  creatorRate: number;
  /** A creator has sent an advert, so their share and the way adverts are chosen can't change */
  termsFixed: boolean;
};

const getConfig = cache(async (): Promise<Raw | null> => {
  const token = await getToken();
  if (!token) return null;
  const res = await callApi("/creators/config", { token });
  return res.ok ? (res.body?.data ?? null) : null;
});

/** Whether creator adverts are switched on. Off, the dashboard never mentions them. */
export const creatorsEnabled = cache(async (): Promise<boolean> => (await getConfig())?.enabled === true);

/** Whether RUS takes a reward for shared views, and lets rewards change once creators have sent adverts. */
export const canPaySharers = cache(async (): Promise<boolean> => (await getConfig())?.sharedReward === true);

/** The shares a business can offer: every 5% between the lowest and highest RUS allows, and those two. */
export async function getCreatorRates(): Promise<number[]> {
  const config = await getConfig();
  const min = Number(config?.minRate) || 0.05;
  const max = Number(config?.maxRate) || 0.2;
  const steps = [5, 10, 15, 20, 25, 30, 35, 40, 45, 50].map((p) => p / 100).filter((r) => r > min && r < max);
  return [...new Set([min, ...steps, max])];
}

export const getMyBriefs = cache(async (): Promise<Brief[]> => {
  if (!(await creatorsEnabled())) return [];
  const res = await callApi("/creators/briefs/mine", { token: await getToken() });
  const rows: Raw[] = res.ok && Array.isArray(res.body?.data) ? res.body.data : [];
  return rows.map((b) => ({
    id: String(b.id),
    title: b.title ?? "Untitled brief",
    description: b.description ?? "",
    open: b.status === "open",
    mode: b.mode === "single" ? "single" : "open",
    creatorRate: Number(b.creator_rate || 0),
    reward: Number(b.reward || 0),
    adverts: Number(b.adverts || 0),
    waiting: Number(b.waiting || 0),
    live: Number(b.live || 0),
  }));
});

const FROM: Record<string, string> = { business: "You", creator: "Creator", rus: "RUS" };

export async function getBriefAdverts(briefId: string): Promise<CreatorAdvert[]> {
  const res = await callApi(`/creators/briefs/${encodeURIComponent(briefId)}`, { token: await getToken() });
  if (!res.ok || res.body?.data?.owner !== true) return [];
  const rows: Raw[] = Array.isArray(res.body.data.adverts) ? res.body.data.adverts : [];
  return rows
    .filter((a) => a.stage !== "withdrawn")
    .map((a) => {
      const option = a.option === "image" ? "image" : "video";
      const file = typeof a.content === "string" ? a.content : "";
      return {
        id: String(a.id),
        option,
        media: !file ? null : file.startsWith("http") ? file : `${ASSET_URL}/${option === "video" ? "videos" : "images"}/${file}`,
        caption: a.caption ?? "",
        note: a.note || null,
        version: Number(a.version || 1),
        stage: a.stage as AdvertStage,
        createdAt: a.created_at,
        updatedAt: a.updated_at || a.created_at,
        creator: { name: a.creator?.name || a.creator?.username || "A creator", photo: assetUrl(a.creator?.photo) },
        spent: a.campaign ? Number(a.campaign.spent || 0) : null,
        comments: (Array.isArray(a.comments) ? a.comments : []).map((c: Raw) => ({
          id: String(c.id),
          from: FROM[c.role ?? c.author_role] ?? "Comment",
          body: String(c.body ?? ""),
        })),
      };
    });
}

/** One of the business's own briefs, or null. */
export async function getMyBrief(id: string): Promise<BriefDetails | null> {
  const res = await callApi(`/creators/briefs/${encodeURIComponent(id)}`, { token: await getToken() });
  const b: Raw = res.ok ? res.body?.data : null;
  if (!b?.id || b.owner !== true) return null;
  return {
    id: String(b.id),
    title: b.title ?? "",
    description: b.description ?? "",
    avoid: b.avoid ?? "",
    open: b.status === "open",
    mode: b.mode === "single" ? "single" : "open",
    needsApproval: b.needs_approval !== false,
    reward: Number(b.reward || 0),
    sharedReward: Number(b.shared_reward || 0),
    creatorRate: Number(b.creator_rate || 0),
    termsFixed: b.termsFixed === true,
  };
}

/** The business's running plan and the ones on offer. Null when they couldn't be read. */
export const getPlans = cache(async (): Promise<{ enabled: boolean; mine: Plan | null; offers: PlanOffer[] } | null> => {
  const token = await getToken();
  const res = token ? await callApi("/plans", { token }) : null;
  const d: Raw = res?.ok ? res.body?.data : null;
  if (!d) return null;
  if (!d.enabled) return { enabled: false, mine: null, offers: [] };
  const p: Raw = d.mine;
  return {
    enabled: true,
    mine: p
      ? {
          id: String(p.id),
          name: p.name,
          monthly: Number(p.monthlyAmount || 0),
          balance: Number(p.balance || 0),
          renewsOn: p.renewsOn ?? null,
          pastDue: p.status === "past_due",
          paysForViews: Array.isArray(p.goals) && p.goals.includes("seen"),
          paysForAnswers: Array.isArray(p.goals) && p.goals.includes("feedback"),
        }
      : null,
    offers: (Array.isArray(d.plans) ? d.plans : []).map((o: Raw) => ({
      key: String(o.key),
      name: o.name,
      monthly: Number(o.monthly || 0),
      open: o.open === true,
      placesLeft: o.placesLeft ?? null,
    })),
  };
});
