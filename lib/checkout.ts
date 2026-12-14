import "server-only";
import { cookies, headers } from "next/headers";
import { callApi, errorMessage } from "@/lib/account";
import type { PricedCart } from "@/lib/cart";
import { getReferralCode } from "@/lib/affiliate";

// Remembers a card top-up while the buyer is on the gateway's page, so the return
// handler verifies the reference we created rather than one from the URL.
const PENDING_COOKIE = "rus_checkout";

/** Where the order goes. name, phone and coordinates come from the address search, and Kwik needs them. */
export type Shipping = {
  state: string;
  address: string;
  name?: string;
  phone?: string;
  latitude?: number;
  longitude?: number;
  place_id?: string;
};

const str = (v: unknown, max = 500) => (typeof v === "string" ? v.slice(0, max) : undefined);
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : undefined);

function readShipping(raw: unknown): Shipping {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const s: any = raw ?? {};
  return {
    state: String(s.state ?? ""),
    address: String(s.address ?? ""),
    ...(str(s.name, 255) && { name: str(s.name, 255) }),
    ...(str(s.phone, 32) && { phone: str(s.phone, 32) }),
    ...(num(s.latitude) !== undefined && { latitude: num(s.latitude) }),
    ...(num(s.longitude) !== undefined && { longitude: num(s.longitude) }),
    ...(str(s.place_id, 300) && { place_id: str(s.place_id, 300) }),
  };
}
export type PendingPayment = { reference: string; gateway: string; shipping: Shipping };

export async function savePendingPayment(pending: PendingPayment) {
  (await cookies()).set(PENDING_COOKIE, JSON.stringify(pending), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/marketplace/checkout",
    maxAge: 60 * 60,
  });
}

/** Reads and clears the pending payment, so a reloaded return page can't place the order twice. */
export async function takePendingPayment(): Promise<PendingPayment | null> {
  const store = await cookies();
  const raw = store.get(PENDING_COOKIE)?.value;
  if (!raw) return null;
  store.delete({ name: PENDING_COOKIE, path: "/marketplace/checkout" });
  try {
    const p = JSON.parse(raw);
    if (typeof p?.reference !== "string" || typeof p?.gateway !== "string") return null;
    return { reference: p.reference, gateway: p.gateway, shipping: readShipping(p.shipping) };
  } catch {
    return null;
  }
}

export async function siteUrl(): Promise<string> {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

export type OrderResult = { ok: true; orderId: string } | { ok: false; error: string };

/**
 * Pays for the cart from the buyer's wallet. The API recomputes prices and charges the token's owner.
 * Any affiliate code the buyer arrived with goes along; the API decides which items it earns on.
 */
export async function placeCartOrder(
  token: string,
  cart: PricedCart,
  shipping: Shipping,
  deliveryQuotes: string[] = [],
): Promise<OrderResult> {
  const ref = await getReferralCode();
  const res = await callApi("/order/checkout-cart", {
    method: "POST",
    token,
    body: {
      items: cart.lines.map((l) => ({
        product_id: l.productId,
        quantity: l.quantity,
        price: l.unitPrice,
        ...(l.size && { selected_size: l.size }),
        ...(l.color && { selected_color: l.color }),
      })),
      shipping_details: shipping,
      ...(deliveryQuotes.length > 0 && { delivery_quotes: deliveryQuotes }),
      ...(ref && { ref }),
    },
  });
  if (!res.ok) return { ok: false, error: errorMessage(res, "We couldn’t place your order. Please try again.") };
  return { ok: true, orderId: String(res.body?.data?.parentOrderId ?? "") };
}

export function newPaymentReference(): string {
  return `RUSWEB-${crypto.randomUUID().replace(/-/g, "").slice(0, 24).toUpperCase()}`;
}
