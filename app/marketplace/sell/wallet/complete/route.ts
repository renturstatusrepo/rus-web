import { NextResponse } from "next/server";
import { callApi, getToken } from "@/lib/account";
import { siteUrl } from "@/lib/checkout";
import { takeTopup } from "@/lib/wallet";

// The payment gateway sends the seller back here after adding money to their wallet.
export async function GET() {
  const base = await siteUrl();
  const go = (path: string) => NextResponse.redirect(new URL(path, base), 303);

  const token = await getToken();
  if (!token) return go("/marketplace/login?next=/marketplace/sell/wallet");
  const topup = await takeTopup();
  if (!topup) return go("/marketplace/sell/wallet");

  // Verifying with the gateway also credits the wallet (once only) if its webhook hasn't yet
  const params = new URLSearchParams({ gateway: topup.gateway, reference: topup.reference });
  const verified = await callApi(`/payment/verify?${params}`, { token });
  const paid = verified.ok && verified.body?.data?.status === "success";
  return go(`/marketplace/sell/wallet?added=${paid ? "yes" : "no"}`);
}
