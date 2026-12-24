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

export type Plan = { name: string; monthly: number; balance: number; renewsOn: string | null };

/** Whether creator adverts are switched on. Off, the dashboard never mentions them. */
export const creatorsEnabled = cache(async (): Promise<boolean> => {
  const token = await getToken();
  if (!token) return false;
  const res = await callApi("/creators/config", { token });
  return res.ok && res.body?.data?.enabled === true;
});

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

export async function getMyPlan(): Promise<Plan | null> {
  const token = await getToken();
  if (!token) return null;
  const res = await callApi("/plans", { token });
  const p: Raw = res.ok && res.body?.data?.enabled ? res.body.data.mine : null;
  return p ? { name: p.name, monthly: Number(p.monthlyAmount || 0), balance: Number(p.balance || 0), renewsOn: p.renewsOn ?? null } : null;
}
