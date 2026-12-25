"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { callApi, errorMessage, getAccount, getToken } from "@/lib/account";
import { NIGERIAN_STATES, safeNext } from "@/lib/format";
import { getPickupAddress } from "@/lib/delivery";
import { inNigeria, locationKey } from "@/lib/places";
import {
  getMyBusiness,
  getMyProduct,
  IMAGE_TYPES,
  MAX_IMAGE_BYTES,
  MAX_PRODUCT_IMAGES,
  setAffiliateRateInBulk,
  uploadImage,
  type OrderStatus,
} from "@/lib/seller";

const text = (value: FormDataEntryValue | null) => (typeof value === "string" ? value.trim() : "");
const amount = (value: FormDataEntryValue | null) => {
  const n = Number(text(value).replace(/,/g, ""));
  return Number.isFinite(n) && n >= 0 ? n : NaN;
};
const files = (formData: FormData, name: string) =>
  formData.getAll(name).filter((f): f is File => f instanceof File && f.size > 0);

async function requireSession() {
  const token = await getToken();
  const account = token ? await getAccount() : null;
  if (!token || !account) redirect("/marketplace/login?next=/marketplace/sell");
  return { token, account };
}

function checkImage(file: File): string | null {
  if (!IMAGE_TYPES.includes(file.type)) return `${file.name} isn’t a JPG, PNG, WEBP or GIF image.`;
  if (file.size > MAX_IMAGE_BYTES) return `${file.name} is larger than 5 MB.`;
  return null;
}

// ── Become a seller ───────────────────────────────────────────────────────────

export type BecomeSellerState = { error?: string } | null;

export async function becomeSeller(_prev: BecomeSellerState, formData: FormData): Promise<BecomeSellerState> {
  const { token, account } = await requireSession();
  if (account.role === "icon") return { error: "Creator accounts can’t register a business. Contact support to switch." };
  if (await getMyBusiness()) redirect("/dashboard");

  const name = text(formData.get("name"));
  const handle = text(formData.get("handle")).toLowerCase();
  const category = text(formData.get("category"));
  const state = text(formData.get("state"));
  const address = text(formData.get("address"));
  const rcNumber = text(formData.get("rcNumber"));
  const [logoFile] = files(formData, "logo");

  if (name.length < 2) return { error: "Enter your business name." };
  if (!/^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])?$/.test(handle)) {
    return { error: "Handles are 3–40 lowercase letters, numbers or hyphens." };
  }
  if (!category) return { error: "Choose what kind of business it is." };
  if (!NIGERIAN_STATES.includes(state)) return { error: "Choose your state." };
  if (address.length < 10) return { error: "Enter your business address." };
  if (rcNumber.length < 5) return { error: "Enter your phone number or RC number." };

  const handleTaken = await callApi(`/business/handle/${encodeURIComponent(handle)}`, { token });
  if (handleTaken.ok) return { error: `The handle “${handle}” is taken. Try another.` };

  let logo: string | undefined;
  if (logoFile) {
    const problem = checkImage(logoFile);
    if (problem) return { error: problem };
    logo = (await uploadImage(token, logoFile)) ?? undefined;
    if (!logo) return { error: "We couldn’t upload your logo. Try again, or skip it for now." };
  }

  const res = await callApi("/business", {
    method: "POST",
    token,
    body: { name, handle, category, country: "Nigeria", state, address, rcNumber, ...(logo && { logo }) },
  });
  if (!res.ok) return { error: errorMessage(res, "We couldn’t register your business. Please try again.") };

  revalidatePath("/marketplace", "layout");
  redirect(safeNext(text(formData.get("next")) || "/dashboard?welcome=1"));
}

// ── Products ──────────────────────────────────────────────────────────────────

export type ProductFormState = { error?: string } | null;

function readVariants(formData: FormData, prefix: "size" | "color") {
  const names = formData.getAll(`${prefix}Name`).map((v) => text(v));
  const prices = formData.getAll(`${prefix}Price`).map((v) => amount(v));
  return names
    .map((name, i) => ({ name, price: Number.isFinite(prices[i]) ? prices[i] : 0 }))
    .filter((v) => v.name);
}

export async function saveProduct(_prev: ProductFormState, formData: FormData): Promise<ProductFormState> {
  const { token, account } = await requireSession();
  const business = await getMyBusiness();
  if (account.role !== "business" || !business) redirect("/marketplace/sell/setup");

  const id = text(formData.get("id"));
  const existing = id ? await getMyProduct(id, account.id) : null;
  if (id && !existing) return { error: "That product no longer exists." };

  const title = text(formData.get("title"));
  const description = text(formData.get("description"));
  const price = amount(formData.get("price"));
  const quantity = amount(formData.get("quantity"));
  const deliveryFee = amount(formData.get("deliveryFee") || "0");
  const deliveryMode = text(formData.get("deliveryMode")) === "kwik" ? "kwik" : "seller";
  const packageSize = Number(text(formData.get("packageSize")) || "0");
  const affiliateRate = amount(formData.get("affiliateRate") || "0");
  const category = text(formData.get("category"));
  const location = text(formData.get("location"));
  const status = text(formData.get("status"));

  if (title.length < 3) return { error: "Give the product a title of at least 3 characters." };
  if (description.length < 10) return { error: "Describe the product in at least 10 characters." };
  if (!Number.isFinite(price) || price <= 0) return { error: "Enter a price above ₦0." };
  if (!Number.isInteger(quantity)) return { error: "Enter how many you have in stock (a whole number)." };
  if (!Number.isFinite(deliveryFee)) return { error: "Enter a delivery fee of ₦0 or more." };
  if (![0, 1, 2].includes(packageSize)) return { error: "Choose the vehicle Kwik needs for this product." };
  if (deliveryMode === "kwik" && !(await getPickupAddress())) {
    return { error: "Add your pickup address in Store settings before choosing Kwik." };
  }
  if (!Number.isFinite(affiliateRate) || affiliateRate > 100) return { error: "Enter an affiliate commission between 0% and 100%." };
  if (!category) return { error: "Choose a category." };
  if (!["available", "draft", "sold out"].includes(status)) return { error: "Choose whether the product is for sale." };

  const sizes = readVariants(formData, "size");
  const colors = readVariants(formData, "color");

  // Keep only images this product already had, so a form can't attach someone else's files
  const kept = formData.getAll("keepImage").map((v) => text(v)).filter((f) => existing?.imageFiles.includes(f));
  const newImages = files(formData, "images");
  if (kept.length + newImages.length === 0) return { error: "Add at least one photo." };
  if (kept.length + newImages.length > MAX_PRODUCT_IMAGES) return { error: `Use up to ${MAX_PRODUCT_IMAGES} photos.` };
  for (const file of newImages) {
    const problem = checkImage(file);
    if (problem) return { error: problem };
  }

  const uploaded: string[] = [];
  for (const file of newImages) {
    const name = await uploadImage(token, file);
    if (!name) return { error: `We couldn’t upload ${file.name}. Please try again.` };
    uploaded.push(name);
  }

  const body = {
    title,
    description,
    price,
    quantity,
    deliveryFee,
    deliveryMode,
    packageSize,
    // The API checks it against the programme's allowed range and explains if it's outside it
    affiliateRate: Math.round(affiliateRate * 100) / 100,
    category,
    ...(location && { location }),
    status,
    images: [...kept, ...uploaded],
    sizes,
    colors,
    businessId: business.id,
  };

  const res = id
    ? await callApi("/product/update", { method: "POST", token, body: { id, ...body } })
    : await callApi("/product/create", { method: "POST", token, body });
  if (!res.ok) return { error: errorMessage(res, "We couldn’t save the product. Please try again.") };

  // Show the change across the catalog, product and store pages now rather than after their 60s cache
  revalidatePath("/marketplace", "layout");
  redirect(`/marketplace/sell/products?saved=${encodeURIComponent(title)}`);
}

export async function deleteProduct(formData: FormData) {
  const { token } = await requireSession();
  const id = text(formData.get("id"));
  const res = await callApi("/product/delete", { method: "POST", token, body: { id } });
  if (!res.ok) {
    console.error("Product delete failed:", res.body?.message ?? res.status);
    redirect("/marketplace/sell/products?failed=delete");
  }
  revalidatePath("/marketplace", "layout");
  redirect("/marketplace/sell/products?deleted=1");
}

// ── Orders ────────────────────────────────────────────────────────────────────

export type OrderStatusState = { error?: string } | null;

/** Seller cancels an order they can't fulfil; the API refunds the buyer in full for that item. */
export async function cancelSellerOrder(_prev: OrderStatusState, formData: FormData): Promise<OrderStatusState> {
  const { token } = await requireSession();
  const id = text(formData.get("id"));
  const reason = text(formData.get("reason")).slice(0, 500);
  if (reason.length < 3) return { error: "Tell the buyer why you’re cancelling." };
  const res = await callApi(`/order/${encodeURIComponent(id)}/cancel`, { method: "POST", token, body: { reason } });
  if (!res.ok) return { error: errorMessage(res, "We couldn’t cancel this order. Please try again.") };
  revalidatePath("/marketplace/sell", "layout");
  return null;
}

export async function updateOrderStatus(_prev: OrderStatusState, formData: FormData): Promise<OrderStatusState> {
  const { token } = await requireSession();
  const id = text(formData.get("id"));
  const status = text(formData.get("status")) as OrderStatus;
  if (status !== "in-transit" && status !== "delivered") return { error: "That status can’t be set here." };

  const res = await callApi(`/order/${encodeURIComponent(id)}/status`, { method: "POST", token, body: { status } });
  if (!res.ok) return { error: errorMessage(res, "We couldn’t update this order. Please try again.") };
  revalidatePath("/marketplace/sell", "layout");
  return null;
}

// ── Delivery ──────────────────────────────────────────────────────────────────

export type PickupState = { error?: string; ok?: boolean } | null;

/** Saves where Kwik riders collect the seller's items. It must come from the address search, for its coordinates. */
export async function savePickupAddress(_prev: PickupState, formData: FormData): Promise<PickupState> {
  const { token } = await requireSession();
  const contactName = text(formData.get("contactName"));
  const phone = text(formData.get("phone"));
  const landmark = text(formData.get("landmark")).slice(0, 200);
  const address = text(formData.get("placeAddress"));
  const latitude = Number(text(formData.get("latitude")));
  const longitude = Number(text(formData.get("longitude")));

  if (contactName.length < 2) return { error: "Enter the name riders should ask for." };
  if (phone.replace(/\D/g, "").length < 10) return { error: "Enter a phone number riders can call." };
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || address.length < 5) {
    return { error: "Choose the pickup address from the suggestions." };
  }
  if (!inNigeria(latitude, longitude)) return { error: "Kwik only picks up within Nigeria. Choose an address in Nigeria." };

  const res = await callApi("/delivery/pickup-address", {
    method: "POST",
    token,
    body: {
      contact_name: contactName,
      phone,
      address: landmark ? `${address} (${landmark})` : address,
      state: text(formData.get("placeState")) || undefined,
      latitude,
      longitude,
      place_id: locationKey(latitude, longitude),
    },
  });
  if (!res.ok) return { error: errorMessage(res, "We couldn’t save the pickup address. Please try again.") };
  revalidatePath("/marketplace/sell", "layout");
  return { ok: true };
}

export type BookState = { error?: string; ok?: boolean } | null;

/** Ready for pickup: asks Kwik for a rider to collect the shipment. */
export async function bookPickup(_prev: BookState, formData: FormData): Promise<BookState> {
  const { token } = await requireSession();
  const id = text(formData.get("shipmentId"));
  const res = await callApi(`/shipments/${encodeURIComponent(id)}/book`, { method: "POST", token });
  if (!res.ok) return { error: errorMessage(res, "We couldn’t book a rider. Please try again.") };
  revalidatePath("/marketplace/sell", "layout");
  return { ok: true };
}

// ── Affiliates ────────────────────────────────────────────────────────────────

export type BulkAffiliateState = { error?: string; done?: string } | null;

/**
 * Sets the affiliate commission across the seller's catalogue. Shops with dozens of listings were
 * otherwise opening one edit form per product to join the programme — or to leave it.
 *
 * Which products are covered comes from the submitted checkboxes, or from "apply to all", and the
 * API scopes the change to this seller regardless, so a stale tab cannot reach anyone else's listing.
 */
export async function bulkAffiliate(_prev: BulkAffiliateState, formData: FormData): Promise<BulkAffiliateState> {
  await requireSession();

  const rate = amount(formData.get("rate"));
  if (!Number.isFinite(rate)) return { error: "Enter the percentage affiliates should earn." };

  const all = text(formData.get("scope")) === "all";
  const ids = formData.getAll("productIds").filter((v): v is string => typeof v === "string" && v.length > 0);
  if (!all && ids.length === 0) return { error: "Tick the products to change, or choose “all products”." };

  const result = await setAffiliateRateInBulk(rate, all ? { all: true } : { ids });
  if (!result.ok) return { error: result.error };

  revalidatePath("/marketplace/sell", "layout");
  const skipped = result.skipped.length ? ` ${result.skipped.length} could not be changed.` : "";
  return { done: `${result.message}.${skipped}` };
}

// ── Store profile ─────────────────────────────────────────────────────────────

export type StoreState = { error?: string; ok?: boolean } | null;

export async function updateStore(_prev: StoreState, formData: FormData): Promise<StoreState> {
  const { token } = await requireSession();
  const business = await getMyBusiness();
  if (!business) redirect("/marketplace/sell/setup");

  const name = text(formData.get("name"));
  const handle = text(formData.get("handle")).toLowerCase();
  const category = text(formData.get("category"));
  const state = text(formData.get("state"));
  const [logoFile] = files(formData, "logo");

  if (name.length < 2) return { error: "Enter your business name." };
  if (!/^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/.test(handle)) return { error: "Handles are 3–40 lowercase letters, numbers or hyphens." };
  if (!category) return { error: "Choose what kind of business it is." };
  if (!NIGERIAN_STATES.includes(state) && state !== business.state) return { error: "Choose your state." };

  if (handle !== business.handle) {
    const taken = await callApi(`/business/handle/${encodeURIComponent(handle)}`, { token });
    if (taken.ok) return { error: `The handle “${handle}” is taken. Try another.` };
  }

  let logo: string | undefined;
  if (logoFile) {
    const problem = checkImage(logoFile);
    if (problem) return { error: problem };
    logo = (await uploadImage(token, logoFile)) ?? undefined;
    if (!logo) return { error: "We couldn’t upload your logo. Please try again." };
  }

  const res = await callApi(`/business/${encodeURIComponent(business.id)}`, {
    method: "PATCH",
    token,
    body: { name, handle, category, state, ...(logo && { logo }) },
  });
  if (!res.ok) return { error: errorMessage(res, "We couldn’t save your store. Please try again.") };

  revalidatePath("/marketplace", "layout");
  return { ok: true };
}

// ── Creator adverts ───────────────────────────────────────────────────────────

export type ReviewState = { error?: string; done?: string } | null;

/** Approve an advert, ask its creator for changes, or turn it down. */
export async function reviewAdvert(_prev: ReviewState, formData: FormData): Promise<ReviewState> {
  const { token } = await requireSession();
  const id = text(formData.get("id"));
  const decision = text(formData.get("decision"));
  const comment = text(formData.get("comment")).slice(0, 1000);
  const version = Number(text(formData.get("version")));
  if (!["approve", "changes", "decline"].includes(decision)) return { error: "Choose an answer." };
  if (decision === "changes" && comment.length < 3) return { error: "Tell the creator what to change." };

  const res = await callApi(`/creators/adverts/${encodeURIComponent(id)}/review`, {
    method: "POST",
    token,
    // The version on screen, so approving never clears one the business hasn't seen
    body: { decision, ...(Number.isInteger(version) && version > 0 && { version }), ...(comment && { comment }) },
  });
  if (!res.ok) return { error: errorMessage(res, "We couldn’t save your answer. Please try again.") };

  revalidatePath("/marketplace/sell", "layout");
  return { done: decision === "approve" ? res.body?.message || "Approved." : decision === "changes" ? "Sent to the creator." : "Turned down." };
}
