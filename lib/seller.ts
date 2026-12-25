// Server-only reads for the seller dashboard. Every call runs with the signed-in seller's token,
// and the API only returns their own business, products and orders.
import "server-only";
import { cache } from "react";
import { callApi, errorMessage, getToken, readCancellation, type Order } from "@/lib/account";
import { assetUrl, type Variant } from "@/lib/marketplace";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Raw = any;

export type Business = {
  id: string;
  name: string;
  handle: string | null;
  category: string | null;
  state: string | null;
  address: string | null;
  logo: string | null;
};

export const getMyBusiness = cache(async (): Promise<Business | null> => {
  const token = await getToken();
  if (!token) return null;
  const res = await callApi("/business", { token });
  const b: Raw = res.ok && Array.isArray(res.body?.data) ? res.body.data[0] : null;
  if (!b?.id) return null;
  return {
    id: b.id,
    name: b.name,
    handle: b.handle ?? null,
    category: b.category ?? null,
    state: b.state ?? null,
    address: b.address ?? null,
    logo: assetUrl(b.logo),
  };
});

/** Where a business page sends someone who has no business yet, and back again once they do. */
export const registerBusinessPath = (next?: string) => `/marketplace/sell/setup${next ? `?next=${encodeURIComponent(next)}` : ""}`;

const PAGE = 100; // The most the API returns at once
const MAX_PAGES = 20;

/**
 * Every row of one of the seller's lists. The dashboard adds these up (sales, money on its way), so a
 * missing page would show a wrong total: any failure is thrown for the error screen instead.
 */
async function fetchAll(path: string): Promise<Raw[]> {
  const token = await getToken();
  if (!token) return [];
  const page = async (n: number) => {
    const res = await callApi(`${path}${path.includes("?") ? "&" : "?"}limit=${PAGE}&page=${n}`, { token });
    if (!res.ok || !Array.isArray(res.body?.data)) throw new Error(`Could not load ${path}: ${res.body?.message ?? res.status}`);
    return res.body as { data: Raw[]; total?: number; count?: number };
  };
  const rows = (await page(1)).data;
  let last = rows.length;
  for (let n = 2; last === PAGE && n <= MAX_PAGES; n++) {
    const next = (await page(n)).data;
    last = next.length;
    rows.push(...next);
  }
  return rows;
}

export type ProductStatus = "available" | "sold out" | "draft";

export type SellerProduct = {
  id: string;
  title: string;
  description: string;
  price: number;
  quantity: number;
  deliveryFee: number;
  /** "kwik": a Kwik rider collects it and the buyer pays Kwik's price; "seller": the seller delivers for deliveryFee */
  deliveryMode: "seller" | "kwik";
  /** Kwik vehicle: 0 bike, 1 small, 2 medium, 3 large */
  packageSize: number;
  /** Percentage offered to affiliates; 0 when not offered */
  affiliateRate: number;
  category: string;
  location: string;
  status: ProductStatus;
  /** Stored file names, as the API expects them back */
  imageFiles: string[];
  /** The same images as displayable URLs */
  images: string[];
  sizes: Variant[];
  colors: Variant[];
  createdAt: string;
};

const toVariants = (list: unknown): Variant[] =>
  Array.isArray(list)
    ? list
        .map((v: Raw) => (typeof v === "string" ? { name: v, price: 0 } : { name: String(v?.name ?? ""), price: Number(v?.price || 0) }))
        .filter((v) => v.name)
    : [];

function toSellerProduct(p: Raw): SellerProduct {
  const files: string[] = (Array.isArray(p.images) ? p.images : []).filter((f: unknown) => typeof f === "string" && f);
  return {
    id: p.id,
    title: p.title ?? "",
    description: p.description ?? "",
    price: Number(p.price || 0),
    quantity: Number(p.quantity || 0),
    deliveryFee: Number(p.delivery_fee || 0),
    deliveryMode: p.delivery_mode === "kwik" ? "kwik" : "seller",
    packageSize: Math.min(3, Math.max(0, Number(p.package_size) || 0)),
    affiliateRate: Number(p.affiliate_rate || 0),
    category: p.category ?? "",
    location: p.location ?? "",
    status: p.status === "sold out" || p.status === "draft" ? p.status : "available",
    imageFiles: files,
    images: files.map(assetUrl).filter(Boolean) as string[],
    sizes: toVariants(p.sizes),
    colors: toVariants(p.colors),
    createdAt: p.created_at,
  };
}

export const getMyProducts = cache(async (): Promise<SellerProduct[]> => {
  const rows = await fetchAll("/products/user");
  return rows.filter((p) => p.category !== "plan").map(toSellerProduct);
});

/** One of the seller's own products, drafts included, for the edit form. */
export async function getMyProduct(id: string, sellerId: string): Promise<SellerProduct | null> {
  const token = await getToken();
  if (!token) return null;
  const res = await callApi(`/product/${encodeURIComponent(id)}`, { token });
  const p: Raw = res.ok ? res.body?.data : null;
  // The API refuses edits from anyone else anyway; this just avoids showing them the form
  return p?.id && p.user_id === sellerId ? toSellerProduct(p) : null;
}

export type OrderStatus = "paid" | "in-transit" | "delivered" | "completed" | "cancelled";

export type SellerOrder = {
  id: string;
  orderId: string;
  status: OrderStatus;
  amount: number;
  /** RUS's 3% and any affiliate's share, and what is left for the seller */
  fee: number;
  affiliateShare: number;
  receives: number;
  quantity: number;
  size: string | null;
  color: string | null;
  createdAt: string;
  buyerName: string;
  deliveryState: string;
  deliveryAddress: string;
  product: { id: string; title: string; image: string | null } | null;
  cancellation: Order["cancellation"];
  /** Set when an affiliate's link brought the sale: the rate they earn on it */
  affiliateRate: number | null;
  /** Set when Kwik delivers this item; several items from one checkout share a shipment */
  shipmentId: string | null;
};

const COMMISSION_RATE = 0.03;
const round2 = (n: number) => Math.round(n * 100) / 100;

/** The same split the API makes when it releases the money, so the seller sees what will arrive. */
function split(o: Raw, shipping: Raw) {
  const price = Number(o.price || 0);
  const discount = Number(shipping.discount || 0);
  // Kwik's fee pays the rider and never reaches the seller
  const delivery = shipping.delivery_provider === "kwik" ? 0 : Number(shipping.delivery_fee || 0);
  const total = round2(Math.max(0, price + delivery - discount + Number(shipping.voucher_paid || 0)));
  const fee = round2(total * COMMISSION_RATE);
  const rate = o.affiliate_id ? Number(o.affiliate_rate || 0) : 0;
  const affiliateShare = Math.min(round2((Math.max(0, price - discount + Number(shipping.voucher_paid || 0)) * rate) / 100), round2(total - fee));
  return { fee, affiliateShare, receives: round2(Math.max(0, total - fee - affiliateShare)) };
}

/** All of the seller's orders, newest first. */
export const getSellerOrders = cache(async (): Promise<SellerOrder[]> => {
  const rows = await fetchAll("/orders/merchant");
  return rows.map((o) => {
    const shipping = o.shipping_details ?? {};
    return {
      id: String(o.id),
      orderId: o.order_id ?? String(o.id),
      status: o.status,
      // What the buyer paid for this item, which is also what a cancellation refunds. A Kwik fee is
      // refunded too, but it never reaches the seller; it pays the rider.
      amount: Math.max(0, Number(o.price || 0) + Number(shipping.delivery_fee || 0) - Number(shipping.discount || 0)),
      ...split(o, shipping),
      quantity: Number(shipping.quantity || 1),
      size: o.selected_size || null,
      color: o.selected_color || null,
      createdAt: o.created_at,
      buyerName: o.users?.name || o.users?.username || "Buyer",
      deliveryState: shipping.state ?? "",
      // Kwik orders keep the exact address the rider goes to
      deliveryAddress: shipping.dropoff?.address ?? shipping.address ?? "",
      product: o.product ? { id: o.product.id, title: o.product.title ?? "Product", image: assetUrl(o.product.images?.[0]) } : null,
      cancellation: readCancellation(shipping),
      affiliateRate: o.affiliate_id && Number(o.affiliate_rate) > 0 ? Number(o.affiliate_rate) : null,
      shipmentId: o.shipment_id ? String(o.shipment_id) : null,
    };
  });
});

const API_URL = process.env.API_URL || "https://api.renturstatus.com/api";

export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const MAX_PRODUCT_IMAGES = 6;

/** Sends one image to the API's upload endpoint and returns the stored file name. */
export async function uploadImage(token: string, file: File): Promise<string | null> {
  const body = new FormData();
  body.append("file", file, file.name || "image");
  try {
    const res = await fetch(`${API_URL}/upload/image`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body,
      cache: "no-store",
    });
    const json = await res.json().catch(() => null);
    const name = json?.data?.file;
    return res.ok && json?.success !== false && typeof name === "string" ? name : null;
  } catch (error) {
    console.error("Image upload failed", error);
    return null;
  }
}

/**
 * Sets the affiliate commission on many products at once. `all` covers the seller's whole catalogue;
 * otherwise only the ids given, and the API returns any it would not change as `skipped`.
 */
export async function setAffiliateRateInBulk(
  rate: number,
  { ids, all }: { ids?: string[]; all?: boolean },
): Promise<{ ok: true; updated: number; skipped: string[]; message: string } | { ok: false; error: string }> {
  const token = await getToken();
  if (!token) return { ok: false, error: "Please log in again." };

  const res = await callApi("/products/affiliate/bulk", {
    method: "POST",
    token,
    body: all ? { allProducts: true, rate } : { productIds: ids ?? [], rate },
  });

  if (!res.ok) {
    return { ok: false, error: errorMessage(res, "We couldn’t update your products. Please try again.") };
  }

  const data = res.body?.data ?? {};
  return {
    ok: true,
    updated: Number(data.updated || 0),
    skipped: Array.isArray(data.skipped) ? data.skipped : [],
    message: res.body?.message || "Products updated",
  };
}
