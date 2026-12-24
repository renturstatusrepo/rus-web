"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { callApi, errorMessage, getAccount, getGateways, getToken } from "@/lib/account";
import { newPaymentReference, siteUrl } from "@/lib/checkout";
import { getBanks, MAX_TOPUP, MIN_TOPUP, MIN_WITHDRAWAL, resolveAccountName, saveTopup } from "@/lib/wallet";

const WALLET = "/marketplace/sell/wallet";

async function requireSession() {
  const token = await getToken();
  const account = token ? await getAccount() : null;
  if (!token || !account) redirect(`/marketplace/login?next=${WALLET}`);
  return { token, account };
}

type Failed = { ok: false; error: string };
const fail = (error: string): Failed => ({ ok: false, error });

/** Server actions are open endpoints, so every value is checked again here whatever the form allowed. */
function checkBank(bankCode: unknown, accountNumber: unknown): string | null {
  if (typeof bankCode !== "string" || !/^[A-Za-z0-9-]{2,20}$/.test(bankCode)) return "Choose your bank.";
  if (typeof accountNumber !== "string" || !/^\d{10}$/.test(accountNumber)) return "Enter the 10-digit account number.";
  return null;
}

function checkAmount(amount: unknown, balance: number): string | null {
  if (typeof amount !== "number" || !Number.isFinite(amount) || Math.round(amount * 100) !== amount * 100) return "Enter an amount in naira.";
  if (amount < MIN_WITHDRAWAL) return `The smallest withdrawal is ₦${MIN_WITHDRAWAL}.`;
  if (amount > balance) return "That is more than you have in your wallet.";
  return null;
}

export async function findAccountName(bankCode: string, accountNumber: string): Promise<{ ok: true; name: string } | Failed> {
  await requireSession();
  const problem = checkBank(bankCode, accountNumber);
  if (problem) return fail(problem);
  const name = await resolveAccountName(bankCode, accountNumber);
  return name ? { ok: true, name } : fail("We couldn’t confirm that account. Check the bank and number, or try again later.");
}

export async function emailWithdrawalCode(amount: number): Promise<{ ok: true } | Failed> {
  const { token, account } = await requireSession();
  const problem = checkAmount(amount, account.walletBalance);
  if (problem) return fail(problem);
  const res = await callApi("/transaction/otp/send", { method: "POST", token, body: { userId: account.id, email: account.email, amount } });
  return res.ok ? { ok: true } : fail(errorMessage(res, "We couldn’t email your code. Please try again."));
}

export async function withdraw(input: { amount: number; bankCode: string; accountNumber: string; code: string }): Promise<{ ok: true; message: string } | Failed> {
  const { token, account } = await requireSession();
  const problem = checkBank(input?.bankCode, input?.accountNumber) ?? checkAmount(input?.amount, account.walletBalance);
  if (problem) return fail(problem);
  if (typeof input.code !== "string" || !/^\d{6}$/.test(input.code)) return fail("Enter the 6-digit code from your email.");

  // The bank's own name for the account, looked up again here rather than taken from the browser
  const [accountName, banks] = await Promise.all([resolveAccountName(input.bankCode, input.accountNumber), getBanks()]);
  if (!accountName) return fail("We couldn’t confirm that account with the bank, so nothing was sent. Please try again.");
  const bank = banks.find((b) => b.code === input.bankCode)?.name ?? "bank";

  const res = await callApi("/payment/withdraw", {
    method: "POST",
    token,
    body: {
      amount: input.amount,
      bankCode: input.bankCode,
      accountNumber: input.accountNumber,
      accountName,
      // Goes to the payout gateways too, and some refuse punctuation
      narration: `Withdrawal to ${bank.replace(/[^A-Za-z0-9 ]+/g, " ").replace(/ +/g, " ").trim().slice(0, 60)} ending ${input.accountNumber.slice(-4)}`,
      otpCode: input.code,
    },
  });
  revalidatePath("/marketplace/sell", "layout");
  // No answer is not a refusal: the money may be on its way, and trying again could send it twice
  if (res.status >= 500) return fail("We didn’t hear back in time. Check Money in and out before you try again.");
  if (!res.ok) return fail(errorMessage(res, "The withdrawal didn’t go through. Your wallet has not been charged."));
  return { ok: true, message: `₦${input.amount.toLocaleString("en-NG")} is on its way to ${accountName}.` };
}

export type TopupState = { error?: string } | null;

/** Sends the seller to the card page; /wallet/complete checks the payment when they come back. */
export async function addMoney(_prev: TopupState, formData: FormData): Promise<TopupState> {
  const { token, account } = await requireSession();
  const amount = Math.floor(Number(String(formData.get("amount") ?? "").replace(/,/g, "")));
  if (!Number.isFinite(amount) || amount < MIN_TOPUP) return { error: `Add ₦${MIN_TOPUP} or more.` };
  if (amount > MAX_TOPUP) return { error: `Add up to ₦${MAX_TOPUP.toLocaleString("en-NG")} at a time.` };

  const gateways = await getGateways();
  const gateway = gateways.find((g) => g.id === formData.get("gateway")) ?? gateways[0];
  if (!gateway) return { error: "Card payments are unavailable right now. Please try again later." };

  const reference = newPaymentReference();
  const res = await callApi("/payment/initialize", {
    method: "POST",
    token,
    body: {
      gateway: gateway.id,
      amount,
      email: account.email,
      userId: account.id,
      reference,
      purpose: "Wallet Funding",
      callbackUrl: `${await siteUrl()}${WALLET}/complete`,
      metadata: { source: "web" },
    },
  });
  const paymentUrl = res.body?.data?.paymentUrl;
  if (!res.ok || typeof paymentUrl !== "string" || !paymentUrl.startsWith("https://")) {
    console.error(`Wallet top-up could not be started via ${gateway.id}:`, res.body?.message ?? res.status);
    return { error: `We couldn’t reach ${gateway.label} just now. Please try again in a moment.` };
  }
  await saveTopup({ reference, gateway: gateway.id });
  redirect(paymentUrl);
}
