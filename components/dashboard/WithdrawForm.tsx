"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { emailWithdrawalCode, findAccountName, withdraw } from "@/app/marketplace/sell/wallet-actions";
import { formatPrice } from "@/lib/format";
import { BTN, FIELD, Notice } from "./ui";

type Props = { balance: number; min: number; banks: { code: string; name: string }[]; email: string };

/** Hides most of the address: enough to know which inbox to open. */
const hint = (email: string) => email.replace(/^(.{2}).*(@.*)$/, "$1…$2");

export default function WithdrawForm({ balance, min, banks, email }: Props) {
  const router = useRouter();
  const [amount, setAmount] = useState("");
  const [bankCode, setBankCode] = useState("");
  const [number, setNumber] = useState("");
  const [found, setFound] = useState<{ key: string; name?: string; error?: string } | null>(null);
  const [step, setStep] = useState<"details" | "code">("details");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  const [pending, start] = useTransition();
  const codeRef = useRef<HTMLInputElement>(null);

  const key = bankCode && number.length === 10 ? `${bankCode}:${number}` : "";
  // A lookup only counts for the bank and number it was made with
  const current = found?.key === key ? found : null;

  useEffect(() => {
    if (!key) return;
    let active = true;
    const timer = setTimeout(async () => {
      const [bank, account] = key.split(":");
      const res = await findAccountName(bank, account).catch(() => ({ ok: false as const, error: "We couldn’t check that account. Please try again." }));
      if (active) setFound(res.ok ? { key, name: res.name } : { key, error: res.error });
    }, 400);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [key]);

  useEffect(() => {
    if (step === "code") codeRef.current?.focus();
  }, [step]);

  const value = Number(amount);
  const bank = banks.find((b) => b.code === bankCode)?.name;

  const sendCode = () =>
    start(async () => {
      setError("");
      setDone("");
      if (!(value >= min)) return setError(`The smallest withdrawal is ${formatPrice(min)}.`);
      if (value > balance) return setError("That is more than you have in your wallet.");
      if (current?.error) return; // already on screen
      if (!current?.name) return setError(key ? "Still checking the account. Try again in a moment." : "Choose your bank and enter the account number first.");
      const res = await emailWithdrawalCode(value);
      if (!res.ok) return setError(res.error);
      setCode("");
      setStep("code");
    });

  const confirm = () =>
    start(async () => {
      setError("");
      const res = await withdraw({ amount: value, bankCode, accountNumber: number, code });
      if (!res.ok) {
        setCode("");
        setError(res.error);
        return;
      }
      setDone(res.message);
      setStep("details");
      setAmount("");
      router.refresh();
    });

  if (step === "code") {
    return (
      <form
        className="mt-4 space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          confirm();
        }}
      >
        <div className="rounded-[10px] bg-dash-tint px-4 py-3 text-[15px]">
          <p className="font-semibold">
            {formatPrice(value)} to {current?.name}
          </p>
          <p className="text-sm text-dash-muted">
            {bank}, {number}
          </p>
        </div>
        <label className="block text-sm font-semibold">
          Code we emailed to {hint(email)}
          <input
            ref={codeRef}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            inputMode="numeric"
            autoComplete="one-time-code"
            className={`${FIELD} text-lg font-semibold tracking-[0.3em]`}
          />
        </label>
        {error && <Notice tone="bad">{error}</Notice>}
        <button type="submit" disabled={pending || code.length !== 6} className={`${BTN.primary} w-full`}>
          {pending ? "One moment…" : "Withdraw"}
        </button>
        <div className="flex justify-between gap-3 text-sm font-semibold text-dash-accent">
          <button type="button" disabled={pending} onClick={() => { setStep("details"); setError(""); }} className="min-h-11 hover:underline">
            Change details
          </button>
          <button type="button" disabled={pending} onClick={sendCode} className="min-h-11 hover:underline">
            Send a new code
          </button>
        </div>
      </form>
    );
  }

  return (
    <form
      className="mt-4 space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        sendCode();
      }}
    >
      {done && <Notice tone="good">{done}</Notice>}
      <label className="block text-sm font-semibold">
        Amount (₦)
        <input type="number" inputMode="decimal" min={min} max={balance} step="any" required value={amount} onChange={(e) => setAmount(e.target.value)} className={FIELD} />
      </label>
      <label className="block text-sm font-semibold">
        Bank
        <select required value={bankCode} onChange={(e) => setBankCode(e.target.value)} className={FIELD}>
          <option value="" disabled>
            Choose your bank
          </option>
          {banks.map((b) => (
            <option key={b.code} value={b.code}>
              {b.name}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-sm font-semibold">
        Account number
        <input inputMode="numeric" autoComplete="off" required value={number} onChange={(e) => setNumber(e.target.value.replace(/\D/g, "").slice(0, 10))} className={FIELD} />
      </label>
      <p aria-live="polite" className={`text-[15px] empty:hidden ${current?.error ? "text-[#9b2417]" : ""}`}>
        {key && !current && <span className="text-dash-muted">Checking the account…</span>}
        {current?.name && <strong className="font-semibold">{current.name}</strong>}
        {current?.error}
      </p>
      {error && <Notice tone="bad">{error}</Notice>}
      <button type="submit" disabled={pending} className={`${BTN.primary} w-full`}>
        {pending ? "Sending…" : "Email me a code"}
      </button>
      <p className="text-sm text-dash-muted">We email you a code to confirm every withdrawal.</p>
    </form>
  );
}
