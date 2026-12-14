/**
 * What a drop is made of: the choices the form offers and the limits the API enforces.
 *
 * Deliberately free of server-only imports. The form that collects these runs in the browser, and
 * the action that validates them runs on the server, so both have to be able to read the same
 * numbers — a minimum that disagreed between the two would reject a form that looked valid.
 */

export const FORMATS = [
  { value: "image", label: "Photo", hint: "A picture people watch to earn" },
  { value: "video", label: "Video", hint: "Up to 20 seconds" },
  { value: "link", label: "Link", hint: "Send people to a page of yours" },
] as const;

export type Format = (typeof FORMATS)[number]["value"];

/** Paid types are metered against a budget; a free drop pays nobody and needs none. */
export const TYPES = [
  { value: "sponsored", label: "Sponsored", hint: "Pays viewers from your budget" },
  { value: "free", label: "Free", hint: "No budget, no rewards" },
] as const;

/** The API's own minimums, so the form can refuse before a round trip. */
export const MIN_BUDGET = 500;
export const MIN_REWARD: Record<string, number> = { link: 10, image: 15, video: 25, store: 15 };

/** The share of a budget that rewards are paid from; the rest covers the platform. */
export const REWARD_SHARE = 0.7;

export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
export const VIDEO_TYPES = ["video/mp4", "video/quicktime", "video/webm"];
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
export const MAX_VIDEO_BYTES = 100 * 1024 * 1024;
