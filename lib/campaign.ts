/**
 * The landing page for a shared campaign link.
 *
 * Sharers get a link carrying their code, and are credited when someone follows it. The visit is counted
 * from the server, so it happens whether or not the visitor runs JavaScript; the open that can pay the
 * sharer is reported by the visitor's browser (see ReportOpen).
 */

const API_URL = process.env.API_URL || "https://api.renturstatus.com/api";
const ASSET_URL = process.env.ASSET_URL || "https://rus-assets.fra1.cdn.digitaloceanspaces.com";

export type SharedCampaign = {
  id: string;
  title: string;
  description: string;
  image: string | null;
  video: string | null;
  by: { name: string; username: string | null; photo: string | null } | null;
  /** What watching, or answering, pays; 0 when it pays nothing. */
  reward: number;
  /** Still open, with budget left to pay from. */
  running: boolean;
  /** Pays for answers rather than for watching. */
  asksQuestions: boolean;
};

/** Share codes as the API issues them: `generateReferenceId('REF')` cut to 10 characters. */
export function normalizeRefCode(code: unknown): string | null {
  const value = String(code ?? "").trim();
  return /^[A-Za-z0-9_-]{4,32}$/.test(value) ? value : null;
}

function assetUrl(file: unknown, kind: "images" | "videos"): string | null {
  if (typeof file !== "string" || !file) return null;
  return file.startsWith("http") ? file : `${ASSET_URL}/${kind}/${file}`;
}

export async function getSharedCampaign(idOrSlug: string): Promise<SharedCampaign | null> {
  if (!idOrSlug) return null;
  try {
    // Old links can carry the campaign's slug instead of its id
    for (const path of ["campaign", "campaign/slug"]) {
      const res = await fetch(`${API_URL}/${path}/${encodeURIComponent(idOrSlug)}`, { next: { revalidate: 60 } });
      const json = res.ok ? await res.json() : null;
      const c = json?.success ? json.data : null;
      if (!c?.id || c.deleted) continue;

      const name = c.businesses?.name || c.users?.name || c.users?.username;
      const budget = Number(c.rewardBudget || 0);
      const spent = budget > 0 && Number(c.current || 0) >= budget;
      return {
        id: c.id,
        title: c.title || "A campaign on RUS",
        description: c.description ?? "",
        // A link campaign's content is an address, not a picture
        image: assetUrl(c.thumbnail, "images") ?? (c.option === "image" ? assetUrl(c.content, "images") : null),
        video: c.option === "video" ? assetUrl(c.content, "videos") : null,
        by: name
          ? { name, username: c.users?.username ?? null, photo: assetUrl(c.businesses?.logo || c.users?.photo, "images") }
          : null,
        reward: c.type === "free" ? 0 : Number(c.reward || 0),
        running: c.status === "ongoing" && c.statusIndicator !== "inactive" && !spent,
        asksQuestions: c.goal === "feedback",
      };
    }
    return null;
  } catch (error) {
    console.error(`Shared campaign fetch failed: ${idOrSlug}`, error);
    return null;
  }
}

/** Where the visitor's browser reports that a share link was opened. */
export const openReportUrl = (code: string) => `${API_URL}/campaign/referral/${encodeURIComponent(code)}/open`;

/**
 * Counts a visit on the campaign and, when it came through someone's link, on that link.
 * A visit that goes uncounted is not a reason to fail the page the visitor came for.
 */
export async function trackVisit(campaignId: string, code: string | null): Promise<void> {
  const hit = (path: string, body?: unknown) =>
    fetch(`${API_URL}/campaign/${path}`, {
      method: "POST",
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
      ...(body ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}),
    }).catch((error) => console.error(`Counting a visit failed: ${path}`, error));

  await Promise.all([
    hit("track-click", { id: campaignId, ...(code && { refCode: code }) }),
    ...(code ? [hit(`referral/${encodeURIComponent(code)}/click`)] : []),
  ]);
}
