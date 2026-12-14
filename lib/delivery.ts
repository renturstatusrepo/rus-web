// Kwik delivery: quotes at checkout, sellers' pickup addresses, and shipment status for orders.
import "server-only";
import { cookies } from "next/headers";
import { callApi, errorMessage, getToken } from "@/lib/account";
import type { PricedCart } from "@/lib/cart";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Raw = any;

export type Dropoff = {
  name: string;
  phone: string;
  address: string;
  state: string;
  latitude: number;
  longitude: number;
  placeId: string;
};

export type DeliveryQuote = {
  id: string;
  sellerId: string;
  productIds: string[];
  provider: "kwik" | "seller";
  fee: number;
  reason: string | null;
};

/** The quotes for this checkout, remembered through a card top-up. The API charges its own stored
 *  fees whatever this says; the total here only decides how much to top up. */
export type DeliveryChoice = { placeId: string; quotes: DeliveryQuote[]; fee: number };

const DELIVERY_COOKIE = "rus_delivery";
const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/marketplace/checkout",
  maxAge: 60 * 60,
};

export async function quoteDelivery(
  token: string,
  cart: PricedCart,
  dropoff: Dropoff,
): Promise<{ ok: true; choice: DeliveryChoice } | { ok: false; error: string }> {
  const items = cart.lines.filter((l) => l.kwik).map((l) => ({ product_id: l.productId, quantity: l.quantity }));
  if (items.length === 0) return { ok: true, choice: { placeId: dropoff.placeId, quotes: [], fee: 0 } };

  const res = await callApi("/delivery/quote", {
    method: "POST",
    token,
    body: {
      items,
      dropoff: {
        name: dropoff.name,
        phone: dropoff.phone,
        address: dropoff.address,
        state: dropoff.state,
        latitude: dropoff.latitude,
        longitude: dropoff.longitude,
        place_id: dropoff.placeId,
      },
    },
  });
  if (!res.ok) return { ok: false, error: errorMessage(res, "We couldn’t price delivery just now. Please try again.") };

  const quotes: DeliveryQuote[] = (Array.isArray(res.body?.data?.quotes) ? res.body.data.quotes : []).map((q: Raw) => ({
    id: String(q.quote_id),
    sellerId: String(q.seller_id),
    productIds: Array.isArray(q.product_ids) ? q.product_ids.map(String) : [],
    provider: q.provider === "kwik" ? "kwik" : "seller",
    fee: Number(q.fee || 0),
    reason: q.reason ? String(q.reason) : null,
  }));
  const choice = { placeId: dropoff.placeId, quotes, fee: quotes.reduce((sum, q) => sum + q.fee, 0) };
  (await cookies()).set(DELIVERY_COOKIE, JSON.stringify(choice), cookieOptions);
  return { ok: true, choice };
}

export async function readDeliveryChoice(): Promise<DeliveryChoice | null> {
  const raw = (await cookies()).get(DELIVERY_COOKIE)?.value;
  if (!raw) return null;
  try {
    const c = JSON.parse(raw);
    if (typeof c?.placeId !== "string" || !Array.isArray(c?.quotes)) return null;
    return c as DeliveryChoice;
  } catch {
    return null;
  }
}

export async function clearDeliveryChoice() {
  (await cookies()).delete({ name: DELIVERY_COOKIE, path: "/marketplace/checkout" });
}

// ── Sellers ───────────────────────────────────────────────────────────────────

export type PickupAddress = {
  contactName: string;
  phone: string;
  address: string;
  state: string;
  latitude: number;
  longitude: number;
  placeId: string;
};

/** The seller's default pickup address, which every product of theirs uses. */
export async function getPickupAddress(): Promise<PickupAddress | null> {
  const token = await getToken();
  if (!token) return null;
  const res = await callApi("/delivery/pickup-addresses", { token });
  const rows: Raw[] = res.ok && Array.isArray(res.body?.data) ? res.body.data : [];
  const p = rows.find((r) => !r.business_id) ?? rows[0];
  if (!p) return null;
  return {
    contactName: p.contact_name ?? "",
    phone: p.phone ?? "",
    address: p.address ?? "",
    state: p.state ?? "",
    latitude: Number(p.latitude),
    longitude: Number(p.longitude),
    placeId: p.place_id ?? "",
  };
}

export type ShipmentStatus =
  | "awaiting_pickup"
  | "booking"
  | "booked"
  | "assigned"
  | "picked_up"
  | "delivered"
  | "failed"
  | "cancelled";

export type Shipment = {
  id: string;
  status: ShipmentStatus;
  trackingUrl: string | null;
  needsReview: boolean;
  quotedFee: number;
};

function toShipment(s: Raw): Shipment {
  return {
    id: String(s.id),
    status: s.status,
    // Kwik's tracking page is only useful once a rider is on it
    trackingUrl: typeof s.tracking_url === "string" && s.tracking_url.startsWith("http") ? s.tracking_url : null,
    needsReview: s.needs_review === true,
    quotedFee: Number(s.quoted_fee || 0),
  };
}

/** The seller's Kwik shipments, by id, to show alongside their orders. */
export async function getSellerShipments(): Promise<Map<string, Shipment>> {
  const token = await getToken();
  if (!token) return new Map();
  const res = await callApi("/shipments/seller", { token });
  const rows: Raw[] = res.ok && Array.isArray(res.body?.data) ? res.body.data : [];
  return new Map(rows.map((s) => [String(s.id), toShipment(s)]));
}

/** The buyer's shipments for the given ids (a checkout has one per seller). */
export async function getShipments(ids: string[]): Promise<Map<string, Shipment>> {
  const token = await getToken();
  if (!token || ids.length === 0) return new Map();
  const unique = [...new Set(ids)].slice(0, 30);
  const results = await Promise.all(unique.map((id) => callApi(`/shipments/${encodeURIComponent(id)}`, { token })));
  const map = new Map<string, Shipment>();
  results.forEach((res) => {
    const s = res.ok ? res.body?.data : null;
    if (s?.id) map.set(String(s.id), toShipment(s));
  });
  return map;
}

/** What a shipment's status means, for buyers and sellers. */
export const SHIPMENT_LABEL: Record<ShipmentStatus, { buyer: string; seller: string }> = {
  awaiting_pickup: { buyer: "The seller is preparing your order", seller: "Pack the item, then book the rider" },
  booking: { buyer: "Booking a Kwik rider", seller: "Booking a Kwik rider…" },
  booked: { buyer: "A Kwik rider has been booked", seller: "Rider booked, waiting for one to accept" },
  assigned: { buyer: "A Kwik rider is on the way to the seller", seller: "A rider is on the way to collect it" },
  picked_up: { buyer: "On its way to you with Kwik", seller: "Collected by Kwik, on its way to the buyer" },
  delivered: { buyer: "Delivered by Kwik", seller: "Delivered by Kwik" },
  failed: { buyer: "Kwik couldn’t complete the pickup; the seller is rebooking", seller: "Kwik couldn’t complete it. Book another rider." },
  cancelled: { buyer: "Delivery cancelled", seller: "Delivery cancelled" },
};
