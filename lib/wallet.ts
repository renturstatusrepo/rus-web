// The signed-in person's wallet: history, banks and withdrawals. Server-only.
import "server-only";
import { cookies } from "next/headers";
import { callApi, getToken } from "@/lib/account";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Raw = any;

export const MIN_WITHDRAWAL = 200;
export const MIN_TOPUP = 100;
export const MAX_TOPUP = 1_000_000;

export type WalletEntry = {
  id: string;
  date: string;
  title: string;
  detail: string;
  /** "held": paid by a buyer but not in the wallet until they confirm delivery */
  state: "done" | "pending" | "held" | "failed";
  /** Signed: money out is negative */
  amount: number;
  reference: string;
};

const ref = (text: string) => text.match(/#([A-Z0-9-]+)/i)?.[1] ?? "";

/** What an entry is about, in the seller's words. The API's narrations are written for its own records. */
function describe(t: Raw): { title: string; detail: string } {
  const n = String(t.narration ?? "").trim();
  const order = ref(n);
  if (t.type === "withdrawal") return { title: "Withdrawal to bank", detail: /^withdrawal to /i.test(n) ? n.replace(/^withdrawal to /i, "") : "" };
  if (/^sale payment/i.test(n)) return { title: "Sale", detail: order ? `Order ${order}` : "" };
  if (/^affiliate commission/i.test(n)) return { title: /returned/i.test(n) ? "Affiliate commission returned" : "Affiliate commission", detail: order ? `Order ${order}` : "" };
  if (/^order payment/i.test(n)) return { title: "Purchase", detail: order ? `Order ${order}` : "" };
  if (/^refund for cancelled order/i.test(n)) return { title: "Refund for a cancelled order", detail: order ? `Order ${order}` : "" };
  const budget = n.match(/^campaign budget - (.+)$/i);
  if (budget) return { title: `Budget for ${budget[1]}`, detail: "Campaign" };
  const reward = n.match(/^campaign reward - (.+)$/i);
  if (reward) return { title: "Campaign reward", detail: reward[1] };
  if (/^wallet funding/i.test(n)) return { title: "Money added", detail: "" };
  return { title: n.replace(/\s*\[[^\]]*\]\s*$/, "") || "Wallet entry", detail: "" };
}

export function toEntry(t: Raw): WalletEntry {
  const raw = Number(t.amount || 0);
  // Withdrawals are stored as positive numbers; everything else carries its own sign
  const amount = t.type === "withdrawal" ? -Math.abs(raw) : raw;
  const status = String(t.status ?? "").toLowerCase();
  const held = status === "pending" && t.type === "payment" && t.provider === "store";
  return {
    id: String(t.id),
    date: t.created_at,
    ...describe(t),
    state: held ? "held" : status === "pending" || status === "processing" ? "pending" : ["success", "successful", "completed", "paid"].includes(status) ? "done" : "failed",
    amount,
    reference: String(t.reference_id ?? ""),
  };
}

/** One page of wallet history, or null when it could not be read (never shown as "no history"). */
export async function getWalletPage(page: number, limit = 20): Promise<{ entries: WalletEntry[]; pages: number } | null> {
  const token = await getToken();
  if (!token) return null;
  const res = await callApi(`/transactions/wallet?page=${page}&limit=${limit}`, { token });
  if (!res.ok || !Array.isArray(res.body?.data)) return null;
  const rows: Raw[] = res.body.data;
  const total = Number(res.body.total ?? res.body.count ?? 0);
  return { entries: rows.map(toEntry), pages: total ? Math.ceil(total / limit) : rows.length === limit ? page + 1 : page };
}

export type Bank = { code: string; name: string };

export async function getBanks(): Promise<Bank[]> {
  const res = await callApi("/payment/banks");
  const rows: Raw[] = res.ok && Array.isArray(res.body?.data) ? res.body.data : [];
  const seen = new Set<string>();
  return rows
    .map((b) => ({ code: String(b.code ?? b.id ?? ""), name: String(b.name ?? "") }))
    .filter((b) => b.code && b.name && !seen.has(b.code) && seen.add(b.code))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** The name the bank holds for an account, so nobody sends money to a mistyped number. */
export async function resolveAccountName(bankCode: string, accountNumber: string): Promise<string | null> {
  const res = await callApi("/payment/resolve-account", { method: "POST", token: await getToken(), body: { bankCode, accountNumber } });
  const name = res.body?.data?.accountName ?? res.body?.data?.account_name;
  return res.ok && typeof name === "string" && name.trim() ? name.trim() : null;
}

// ── Adding money ──────────────────────────────────────────────────────────────

const TOPUP_COOKIE = "rus_topup";
const TOPUP_PATH = "/marketplace/sell/wallet";

export async function saveTopup(topup: { reference: string; gateway: string }) {
  (await cookies()).set(TOPUP_COOKIE, JSON.stringify(topup), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: TOPUP_PATH,
    maxAge: 60 * 60,
  });
}

export async function takeTopup(): Promise<{ reference: string; gateway: string } | null> {
  const store = await cookies();
  const raw = store.get(TOPUP_COOKIE)?.value;
  if (!raw) return null;
  store.delete({ name: TOPUP_COOKIE, path: TOPUP_PATH });
  try {
    const t = JSON.parse(raw);
    return typeof t?.reference === "string" && typeof t?.gateway === "string" ? t : null;
  } catch {
    return null;
  }
}
