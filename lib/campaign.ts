/**
 * The landing page for a shared campaign link.
 *
 * Sharers get a link carrying their referral code, and the campaign pays them when someone follows
 * it and views the campaign. None of that worked: the link pointed at a host that served nothing, so
 * the click was never recorded and the view never converted, and no sharer was ever paid.
 *
 * These calls are made from the server so they happen whether or not the visitor runs JavaScript,
 * and they never block the page: a campaign that cannot be shown is a worse outcome than a click
 * that goes uncounted.
 */

const API_URL = process.env.API_URL || "https://api.renturstatus.com/api";
const ASSET_URL = process.env.ASSET_URL || "https://rus-assets.fra1.cdn.digitaloceanspaces.com";

export type SharedCampaign = {
  id: string;
  title: string;
  description: string;
  option: "link" | "image" | "video" | "store" | string;
  /** Already an absolute URL: a picture, a video, or an outbound link, depending on `option`. */
  content: string | null;
  advertiser: string | null;
  advertiserPhoto: string | null;
  businessName: string | null;
  category: string | null;
  views: number;
  likes: number;
};

/** Referral codes as the API issues them: `generateReferenceId('REF')` truncated to 10. */
export function normalizeRefCode(code: unknown): string | null {
  const value = String(code ?? "").trim();
  return /^[A-Za-z0-9_-]{4,32}$/.test(value) ? value : null;
}

function assetUrl(file: unknown, kind: "images" | "videos"): string | null {
  if (typeof file !== "string" || !file) return null;
  return file.startsWith("http") ? file : `${ASSET_URL}/${kind}/${file}`;
}

export async function getSharedCampaign(id: string): Promise<SharedCampaign | null> {
  if (!id) return null;
  try {
    const res = await fetch(`${API_URL}/campaign/${encodeURIComponent(id)}`, { next: { revalidate: 60 } });
    if (!res.ok) return null;
    const json = await res.json();
    const c = json?.success ? json.data : null;
    if (!c?.id) return null;

    // A link campaign's content is the destination, not a file to serve from our asset host
    const content =
      c.option === "link"
        ? typeof c.content === "string" && /^https?:\/\//i.test(c.content)
          ? c.content
          : null
        : assetUrl(c.content, c.option === "video" ? "videos" : "images");

    return {
      id: c.id,
      title: c.title ?? "A campaign on RUS",
      description: c.description ?? "",
      option: c.option ?? "image",
      content,
      advertiser: c.users?.name ?? c.users?.username ?? null,
      advertiserPhoto: assetUrl(c.users?.photo, "images"),
      businessName: c.businesses?.name ?? null,
      category: typeof c.category === "string" ? c.category : null,
      views: Number(c.views || 0),
      likes: Number(c.likes || 0),
    };
  } catch (error) {
    console.error(`Shared campaign fetch failed: ${id}`, error);
    return null;
  }
}

/**
 * Counts a click on a sharer's link, then the view that earns them their reward.
 *
 * Both are fire-and-forget: a sharer losing one click is not a reason to fail the page the visitor
 * actually came for. The API decides whether a view pays — it holds the campaign's budget and the
 * shared-view rate — so this only reports that it happened.
 */
export async function trackReferral(refCode: string): Promise<void> {
  const code = normalizeRefCode(refCode);
  if (!code) return;

  const hit = (path: string, body?: unknown) =>
    fetch(`${API_URL}/campaign/referral/${encodeURIComponent(code)}/${path}`, {
      method: "POST",
      cache: "no-store",
      ...(body ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}),
    }).catch((error) => {
      console.error(`Referral ${path} failed: ${code}`, error);
    });

  await Promise.allSettled([hit("click"), hit("conversion", { type: "view" })]);
}
