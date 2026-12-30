// What people share from the app: posts, profiles, events, causes, coupons and vouchers.
// (Campaigns are in lib/campaign, products in lib/marketplace.)
//
// Every loader picks out the fields a page shows. The API's answers can carry far more about a person than
// a public page should, so nothing raw leaves this file.
import "server-only";
import { cache } from "react";
import { formatPrice } from "@/lib/format";

const API_URL = process.env.API_URL || "https://api.renturstatus.com/api";
const ASSET_URL = process.env.ASSET_URL || "https://rus-assets.fra1.cdn.digitaloceanspaces.com";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Raw = any;

export type SharedItem = {
  id: string;
  title: string;
  description: string;
  image: string | null;
  video: string | null;
  by: { name: string; username: string | null; photo: string | null } | null;
  /** Short label and value pairs, such as the date and price of an event. */
  facts: { label: string; value: string }[];
};

export type SharedProfile = {
  id: string;
  name: string;
  username: string;
  photo: string | null;
  bio: string;
  verified: boolean;
};

async function load(path: string): Promise<Raw | null> {
  try {
    const res = await fetch(`${API_URL}${path}`, { headers: { Accept: "application/json" }, next: { revalidate: 60 } });
    if (!res.ok) return null;
    const body = await res.json();
    return body?.success && body.data?.id && !body.data.deleted ? body.data : null;
  } catch (error) {
    console.error(`Shared item fetch failed: ${path}`, error);
    return null;
  }
}

const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");

function asset(file: unknown, kind: "images" | "videos" = "images"): string | null {
  const name = text(file);
  if (!name) return null;
  return /^https?:\/\//i.test(name) ? name : `${ASSET_URL}/${kind}/${name}`;
}

function person(user: Raw): SharedItem["by"] {
  const name = text(user?.name) || text(user?.username);
  return name ? { name, username: text(user.username) || null, photo: asset(user.photo) } : null;
}

function day(value: unknown): string | null {
  const date = new Date(typeof value === "number" ? value : text(value));
  if (!value || Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("en-NG", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Lagos" });
}

const facts = (list: [string, string | null | undefined][]) =>
  list.flatMap(([label, value]) => (value ? [{ label, value }] : []));

const enc = encodeURIComponent;

export const getPost = cache(async (id: string): Promise<SharedItem | null> => {
  const p = await load(`/post/${enc(id)}`);
  if (!p) return null;
  const media = p.option === "image" || p.option === "video";
  return {
    id: p.id,
    title: text(p.title) || "A moment on RUS",
    description: text(p.description) || (media ? "" : text(p.content)),
    image: p.option === "image" ? asset(p.content) : null,
    video: p.option === "video" ? asset(p.content, "videos") : null,
    by: person(p.users),
    facts: [],
  };
});

export const getEvent = cache(async (id: string): Promise<SharedItem | null> => {
  const e = await load(`/event/${enc(id)}`);
  if (!e) return null;
  const price = Number(e.price) || 0;
  return {
    id: e.id,
    title: text(e.title) || "An event on RUS",
    description: text(e.description),
    image: asset(e.image),
    video: null,
    by: person(e.users),
    facts: facts([
      ["Date", day(e.date)],
      ["Where", e.type === "online" ? "Online" : text(e.address) || text(e.location)],
      ["Ticket", price > 0 ? formatPrice(price) : "Free"],
    ]),
  };
});

export const getGood = cache(async (id: string): Promise<SharedItem | null> => {
  const g = await load(`/socialgood/${enc(id)}`);
  if (!g) return null;
  const goal = Number(g.amount) || 0;
  return {
    id: g.id,
    title: text(g.title) || "A cause on RUS",
    description: text(g.description),
    image: asset(g.image),
    video: asset(g.video, "videos"),
    by: person(g.users),
    facts: facts([
      ["Raised", formatPrice(Number(g.totalDonation) || 0)],
      ["Goal", goal > 0 ? formatPrice(goal) : null],
    ]),
  };
});

export const getVoucher = cache(async (id: string): Promise<SharedItem | null> => {
  const v = await load(`/voucher/${enc(id)}`);
  if (!v) return null;
  const worth = Number(v.amount) || 0;
  const off = Number(v.discount) || 0;
  return {
    id: v.id,
    title: text(v.title) || "A voucher on RUS",
    description: text(v.description),
    image: asset(v.image),
    video: null,
    by: person(v.users),
    facts: facts([
      ["Worth", worth > 0 ? formatPrice(worth) : null],
      ["Discount", off > 0 ? `${off}%` : null],
      ["Ends", day(v.expiry)],
    ]),
  };
});

export const getCoupon = cache(async (id: string): Promise<SharedItem | null> => {
  const c = (await load(`/coupon/${enc(id)}`)) ?? (await load(`/coupon/slug/${enc(id)}`));
  if (!c) return null;
  return {
    id: c.id,
    title: text(c.title) || text(c.slug) || "A coupon on RUS",
    description: text(c.description),
    image: asset(c.image),
    video: null,
    by: person(c.merchant),
    facts: facts([["Ends", day(c.expiry)]]),
  };
});

export const getProfile = cache(async (username: string): Promise<SharedProfile | null> => {
  const u = await load(`/user/slug/${enc(username)}`);
  if (!u || u.banned || !text(u.username)) return null;
  return {
    id: u.id,
    name: text(u.name) || u.username,
    username: u.username,
    photo: asset(u.photo),
    bio: text(u.bio),
    verified: u.verified === true,
  };
});
