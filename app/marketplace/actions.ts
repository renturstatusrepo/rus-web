"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { callApi, errorMessage, getAccount, getGateways, getToken, startSession, TOKEN_COOKIE } from "@/lib/account";
import { lineKey, MAX_LINES, MAX_QUANTITY, priceCart, readCart, writeCart } from "@/lib/cart";
import { newPaymentReference, placeCartOrder, savePendingPayment, siteUrl, type Shipping } from "@/lib/checkout";
import { clearDeliveryChoice, quoteDelivery, readDeliveryChoice, type Dropoff } from "@/lib/delivery";
import { inNigeria, locationKey, placesEnabled } from "@/lib/places";
import { NIGERIAN_STATES, safeNext } from "@/lib/format";
import { getProduct } from "@/lib/marketplace";

const text = (value: FormDataEntryValue | null) => (typeof value === "string" ? value.trim() : "");
const quantityOf = (value: FormDataEntryValue | null) => {
  const n = Number(value);
  return Number.isInteger(n) ? n : 1;
};

// ── Cart ──────────────────────────────────────────────────────────────────────

export type CartActionState = { ok?: boolean; error?: string } | null;

export async function addToCart(_prev: CartActionState, formData: FormData): Promise<CartActionState> {
  const productId = text(formData.get("productId"));
  const size = text(formData.get("size")) || undefined;
  const color = text(formData.get("color")) || undefined;
  const quantity = Math.min(MAX_QUANTITY, Math.max(1, quantityOf(formData.get("quantity"))));

  const product = await getProduct(productId);
  if (!product?.available) return { error: "This product is no longer available." };
  if (product.sizes.length > 0 && !product.sizes.some((s) => s.name === size)) return { error: "Please choose a size." };
  if (product.colors.length > 0 && !product.colors.some((c) => c.name === color)) return { error: "Please choose a colour." };

  const lines = await readCart();
  const key = lineKey({ productId, size, color });
  const existing = lines.find((l) => lineKey(l) === key);
  if (existing) {
    existing.quantity = Math.min(MAX_QUANTITY, existing.quantity + quantity);
  } else {
    if (lines.length >= MAX_LINES) return { error: `Your cart can hold up to ${MAX_LINES} different items.` };
    lines.push({ productId, quantity, ...(size && { size }), ...(color && { color }) });
  }
  await writeCart(lines);
  return { ok: true };
}

export async function setCartQuantity(formData: FormData) {
  const key = text(formData.get("key"));
  const quantity = Math.min(MAX_QUANTITY, quantityOf(formData.get("quantity")));
  const lines = await readCart();
  await writeCart(
    quantity < 1 ? lines.filter((l) => lineKey(l) !== key) : lines.map((l) => (lineKey(l) === key ? { ...l, quantity } : l)),
  );
}

export async function removeFromCart(formData: FormData) {
  const key = text(formData.get("key"));
  await writeCart((await readCart()).filter((l) => lineKey(l) !== key));
}

// ── Sign in ───────────────────────────────────────────────────────────────────

export type LoginState = { step: "password" | "code"; email?: string; challenge?: string; error?: string };

export async function requestLoginCode(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = text(formData.get("email")).toLowerCase();
  const password = typeof formData.get("password") === "string" ? (formData.get("password") as string) : "";
  if (!email || !password) return { step: "password", email, error: "Enter your email and password." };

  const res = await callApi("/user/login", { method: "POST", body: { email, password } });
  if (!res.ok) return { step: "password", email, error: errorMessage(res, "Those details didn’t work. Please try again.") };
  return { step: "code", email, challenge: typeof res.body?.token === "string" ? res.body.token : "" };
}

export async function verifyLoginCode(prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = text(formData.get("email")).toLowerCase();
  const code = text(formData.get("code"));
  const challenge = text(formData.get("challenge"));
  if (!code) return { ...prev, error: "Enter the code we emailed you." };

  const res = await callApi("/user/verify-otp", { method: "POST", body: { email, code, token: challenge } });
  if (!res.ok || !(await startSession(res.body))) {
    return { step: "code", email, challenge, error: errorMessage(res, "That code didn’t work. Please try again.") };
  }
  redirect(safeNext(text(formData.get("next"))));
}

export async function logout() {
  (await cookies()).delete(TOKEN_COOKIE);
  redirect("/marketplace");
}

// ── Checkout ──────────────────────────────────────────────────────────────────

/** A Nigerian phone number as +234…, or null; Kwik's riders call the buyer on it. */
function nigerianPhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("234") && digits.length === 13) return `+${digits}`;
  if (digits.startsWith("0") && digits.length === 11) return `+234${digits.slice(1)}`;
  if (digits.length === 10) return `+234${digits}`;
  return null;
}

export type DropoffInput = {
  name: string;
  phone: string;
  placeId: string;
  address: string;
  state: string;
  latitude: number;
  longitude: number;
  landmark?: string;
};

function readDropoff(input: DropoffInput): { error: string } | { dropoff: Dropoff } {
  const name = String(input.name ?? "").trim().slice(0, 255);
  const phone = nigerianPhone(String(input.phone ?? ""));
  const latitude = Number(input.latitude);
  const longitude = Number(input.longitude);
  const landmark = String(input.landmark ?? "").trim().slice(0, 200);
  const address = String(input.address ?? "").trim();
  if (name.length < 2) return { error: "Enter the name of the person receiving the order." };
  if (!phone) return { error: "Enter a Nigerian phone number the rider can call." };
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || address.length < 5) {
    return { error: "Choose your delivery address from the suggestions." };
  }
  if (!inNigeria(latitude, longitude) || !NIGERIAN_STATES.includes(input.state)) {
    return { error: "We only deliver within Nigeria. Choose an address in Nigeria." };
  }
  return {
    dropoff: {
      name,
      phone,
      // Flat numbers and landmarks don't come from the map, so they ride along with the address
      address: landmark ? `${address} (${landmark})` : address,
      state: input.state,
      latitude,
      longitude,
      // Worked out here rather than trusted from the form, so a quote always matches its coordinates
      placeId: locationKey(latitude, longitude),
    },
  };
}

const dropoffFromForm = (formData: FormData): DropoffInput => ({
  name: text(formData.get("name")),
  phone: text(formData.get("phone")),
  placeId: text(formData.get("placeId")),
  address: text(formData.get("placeAddress")),
  state: text(formData.get("placeState")),
  latitude: Number(text(formData.get("latitude"))),
  longitude: Number(text(formData.get("longitude"))),
  landmark: text(formData.get("landmark")),
});

export type DeliveryQuoteResult =
  | { ok: true; fee: number; total: number; byRider: boolean; notes: string[] }
  | { ok: false; error: string };

/**
 * Prices Kwik delivery for the cart to the chosen address. The quotes are remembered in a cookie for
 * placeOrder; the API charges the fees it stored with them, whatever the browser shows.
 */
export async function quoteCheckoutDelivery(input: DropoffInput): Promise<DeliveryQuoteResult> {
  const token = await getToken();
  if (!token) return { ok: false, error: "Please sign in again." };
  const read = readDropoff(input);
  if ("error" in read) return { ok: false, error: read.error };

  const cart = await priceCart(await readCart());
  if (!cart.hasKwik) return { ok: true, fee: 0, total: cart.total, byRider: false, notes: [] };
  const quoted = await quoteDelivery(token, cart, read.dropoff);
  if (!quoted.ok) return quoted;

  const titleOf = (id: string) => cart.lines.find((l) => l.productId === id)?.product?.title ?? "An item";
  const notes = quoted.choice.quotes
    .filter((q) => q.provider === "seller")
    .map((q) => `${q.productIds.map(titleOf).join(", ")}: ${q.reason ?? "the seller delivers this"}.`);
  return { ok: true, fee: quoted.choice.fee, total: cart.total + quoted.choice.fee, byRider: quoted.choice.quotes.some((q) => q.provider === "kwik"), notes };
}

export type CheckoutState = { error?: string } | null;

export async function placeOrder(_prev: CheckoutState, formData: FormData): Promise<CheckoutState> {
  const token = await getToken();
  const account = token ? await getAccount() : null;
  if (!token || !account) redirect("/marketplace/login?next=/marketplace/checkout");

  let shipping: Shipping;
  if (placesEnabled()) {
    const read = readDropoff(dropoffFromForm(formData));
    if ("error" in read) return { error: read.error };
    const d = read.dropoff;
    shipping = {
      state: d.state,
      address: d.address,
      name: d.name,
      phone: d.phone,
      latitude: d.latitude,
      longitude: d.longitude,
      place_id: d.placeId,
    };
  } else {
    shipping = { state: text(formData.get("state")), address: text(formData.get("address")) };
    if (!NIGERIAN_STATES.includes(shipping.state)) return { error: "Choose the state we should deliver to." };
    if (shipping.address.length < 10) return { error: "Enter your full delivery address." };
  }

  const cart = await priceCart(await readCart());
  if (cart.lines.length === 0) redirect("/marketplace/cart");
  if (cart.hasProblems) return { error: "Some items in your cart need attention. Please review your cart." };

  // Kwik items need a quote for this exact address
  let quoteIds: string[] = [];
  let kwikFee = 0;
  if (cart.hasKwik) {
    if (!placesEnabled()) return { error: "Delivery for some items in your cart isn’t available on the website right now." };
    const choice = await readDeliveryChoice();
    const covered = new Set(choice?.quotes.flatMap((q) => q.productIds) ?? []);
    const allCovered = cart.lines.filter((l) => l.kwik).every((l) => covered.has(l.productId));
    if (!choice || choice.placeId !== shipping.place_id || !allCovered) {
      return { error: "Get the delivery price for this address before paying." };
    }
    quoteIds = choice.quotes.map((q) => q.id);
    kwikFee = choice.fee;
  }
  const total = cart.total + kwikFee;

  if (account.walletBalance >= total) {
    const result = await placeCartOrder(token, cart, shipping, quoteIds);
    if (!result.ok) return { error: result.error };
    await writeCart([]);
    await clearDeliveryChoice();
    redirect(`/marketplace/orders?placed=${encodeURIComponent(result.orderId)}`);
  }

  // Not enough in the wallet: top it up by the difference with a card, then place the order on return
  const gateways = await getGateways();
  const gateway = gateways.find((g) => g.id === text(formData.get("gateway"))) ?? gateways[0];
  if (!gateway) return { error: "Card payments are unavailable right now. Please try again later." };

  const reference = newPaymentReference();
  const res = await callApi("/payment/initialize", {
    method: "POST",
    token,
    body: {
      gateway: gateway.id,
      amount: Math.ceil(total - account.walletBalance),
      email: account.email,
      userId: account.id,
      reference,
      purpose: "Store Purchase",
      callbackUrl: `${await siteUrl()}/marketplace/checkout/complete`,
      metadata: { source: "web" },
    },
  });
  const paymentUrl = res.body?.data?.paymentUrl;
  if (!res.ok || typeof paymentUrl !== "string" || !paymentUrl.startsWith("https://")) {
    // Gateway failures read like "unexpected response format (Status 502)" — useless to a shopper
    console.error(`Card payment could not be started via ${gateway.id}:`, res.body?.message ?? res.status);
    return { error: `We couldn’t reach ${gateway.label} just now. Please try again in a moment.` };
  }

  await savePendingPayment({ reference, gateway: gateway.id, shipping });
  redirect(paymentUrl);
}

// ── Orders ────────────────────────────────────────────────────────────────────

export type CancelState = { error?: string; refund?: number } | null;

/** Buyer cancels an order that hasn't shipped; the API refunds them to their wallet. */
export async function cancelMyOrder(_prev: CancelState, formData: FormData): Promise<CancelState> {
  const token = await getToken();
  if (!token) redirect("/marketplace/login?next=/marketplace/orders");
  const id = text(formData.get("id"));
  const reason = text(formData.get("reason")).slice(0, 500);
  const res = await callApi(`/order/${encodeURIComponent(id)}/cancel`, { method: "POST", token, body: { reason } });
  if (!res.ok) return { error: errorMessage(res, "We couldn’t cancel this order. Please try again.") };
  revalidatePath("/marketplace/orders");
  revalidatePath("/dashboard", "layout");
  return { refund: Number(res.body?.data?.refund || 0) };
}

export type ReceiptState = { error?: string; ok?: boolean } | null;

export async function confirmReceipt(_prev: ReceiptState, formData: FormData): Promise<ReceiptState> {
  const token = await getToken();
  if (!token) redirect("/marketplace/login?next=/marketplace/orders");
  const id = text(formData.get("id"));
  const res = await callApi(`/order/${encodeURIComponent(id)}/confirm-receipt`, { method: "POST", token });
  if (!res.ok) return { error: errorMessage(res, "We couldn’t confirm this order. Please try again.") };
  revalidatePath("/marketplace/orders");
  return { ok: true };
}
