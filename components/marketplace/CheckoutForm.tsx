"use client";

import { useActionState, useState, useTransition } from "react";
import { placeOrder, quoteCheckoutDelivery, type CheckoutState, type DeliveryQuoteResult } from "@/app/marketplace/actions";
import { formatPrice, NIGERIAN_STATES } from "@/lib/format";
import type { Gateway } from "@/lib/account";
import AddressPicker, { type PickedPlace } from "./AddressPicker";
import SubmitButton from "./SubmitButton";

type Props = {
  /** Items plus sellers' own delivery fees; Kwik delivery is added once quoted */
  total: number;
  walletBalance: number;
  gateways: Gateway[];
  /** Some items are delivered by Kwik and need a price for the buyer's address */
  hasKwik: boolean;
  /** Address search is set up; without it the old free-text address is used */
  addressSearch: boolean;
  defaultName: string;
};

const fieldClass =
  "mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base text-slate-900 focus:border-purple-600 focus:outline-none focus:ring-2 focus:ring-purple-600/20";

const looksLikePhone = (v: string) => v.replace(/\D/g, "").length >= 10;

export default function CheckoutForm({ total, walletBalance, gateways, hasKwik, addressSearch, defaultName }: Props) {
  const [state, action] = useActionState<CheckoutState, FormData>(placeOrder, null);
  const [name, setName] = useState(defaultName);
  const [phone, setPhone] = useState("");
  const [landmark, setLandmark] = useState("");
  const [place, setPlace] = useState<PickedPlace | null>(null);
  const [quote, setQuote] = useState<Extract<DeliveryQuoteResult, { ok: true }> | null>(null);
  const [quoteError, setQuoteError] = useState("");
  const [quoting, startQuote] = useTransition();

  // Anything that changes where the rider goes or who they call needs a fresh price
  const invalidate = () => {
    setQuote(null);
    setQuoteError("");
  };

  const getQuote = (picked: PickedPlace | null = place) => {
    if (!hasKwik || !picked) return;
    if (name.trim().length < 2 || !looksLikePhone(phone)) {
      setQuoteError("Enter the receiver’s name and phone number to get the delivery price.");
      return;
    }
    startQuote(async () => {
      const result = await quoteCheckoutDelivery({
        name,
        phone,
        landmark,
        placeId: picked.placeId,
        address: picked.address,
        state: picked.state,
        latitude: picked.latitude,
        longitude: picked.longitude,
      });
      if (result.ok) {
        setQuote(result);
        setQuoteError("");
      } else {
        setQuote(null);
        setQuoteError(result.error);
      }
    });
  };

  const orderTotal = quote ? quote.total : total;
  const shortfall = Math.max(0, Math.ceil(orderTotal - walletBalance));
  const cardUnavailable = shortfall > 0 && gateways.length === 0;
  const needsQuote = hasKwik && addressSearch && !quote;

  return (
    <form action={action} className="space-y-8">
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="text-lg font-extrabold text-slate-900">Delivery</h2>
        {addressSearch ? (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block text-sm font-semibold text-slate-700">
                Receiver’s name
                <input
                  name="name"
                  required
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    invalidate();
                  }}
                  autoComplete="name"
                  className={fieldClass}
                />
              </label>
              <label className="block text-sm font-semibold text-slate-700">
                Phone number
                <input
                  name="phone"
                  required
                  type="tel"
                  inputMode="tel"
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    invalidate();
                  }}
                  autoComplete="tel"
                  placeholder="0803 123 4567"
                  className={fieldClass}
                />
              </label>
            </div>
            <AddressPicker
              label="Delivery address"
              onChange={(picked) => {
                setPlace(picked);
                invalidate();
                if (picked) getQuote(picked);
              }}
            />
            <label className="block text-sm font-semibold text-slate-700">
              House number, flat or landmark <span className="font-normal text-slate-500">(optional)</span>
              <input
                name="landmark"
                value={landmark}
                maxLength={200}
                onChange={(e) => {
                  setLandmark(e.target.value);
                  invalidate();
                }}
                placeholder="e.g. No. 12, Flat 3, opposite the filling station"
                className={fieldClass}
              />
            </label>

            {hasKwik && (
              <div className="rounded-xl bg-slate-50 p-4 text-sm" aria-live="polite">
                {quote ? (
                  <>
                    <p className="font-semibold text-slate-900">
                      {quote.byRider ? "Kwik delivery" : "Delivery"}:{" "}
                      <span className="font-extrabold">
                        {quote.byRider || quote.fee > 0 ? formatPrice(quote.fee) : "Arranged with the seller"}
                      </span>
                    </p>
                    {quote.notes.map((note) => (
                      <p key={note} className="mt-1 text-xs text-slate-600">
                        {note}
                      </p>
                    ))}
                  </>
                ) : quoting ? (
                  <p className="text-slate-600">Getting the delivery price…</p>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className={quoteError ? "font-semibold text-red-600" : "text-slate-600"}>
                      {quoteError || "Some items are delivered by Kwik. Choose your address to see the delivery price."}
                    </p>
                    {place && (
                      <button
                        type="button"
                        onClick={() => getQuote()}
                        className="rounded-lg border border-purple-300 bg-white px-3 py-1.5 text-sm font-bold text-purple-700 hover:bg-purple-50"
                      >
                        Get delivery price
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </>
        ) : (
          <>
            <label className="block text-sm font-semibold text-slate-700">
              State
              <select name="state" required defaultValue="" className={fieldClass}>
                <option value="" disabled>
                  Choose a state
                </option>
                {NIGERIAN_STATES.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-semibold text-slate-700">
              Full delivery address
              <textarea
                name="address"
                required
                minLength={10}
                rows={3}
                autoComplete="street-address"
                placeholder="Street address, house number, landmark"
                className={fieldClass}
              />
            </label>
            {hasKwik && (
              <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
                Some items in your cart are delivered by Kwik, which isn’t available on the website right now.
              </p>
            )}
          </>
        )}
      </section>

      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="text-lg font-extrabold text-slate-900">Payment</h2>
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-slate-600">RUS wallet balance</dt>
            <dd className="font-bold text-slate-900">{formatPrice(walletBalance)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-slate-600">Order total{needsQuote && " (before Kwik delivery)"}</dt>
            <dd className="font-bold text-slate-900">{formatPrice(orderTotal)}</dd>
          </div>
        </dl>

        {needsQuote ? (
          <p className="rounded-xl bg-slate-50 p-3 text-sm text-slate-600">Choose your delivery address to see the final total.</p>
        ) : shortfall === 0 ? (
          <p className="rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-800">
            Your wallet covers this order. It will be paid from your balance.
          </p>
        ) : (
          <>
            <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
              Your wallet is <strong>{formatPrice(shortfall)}</strong> short. You’ll pay that by card to top up your wallet,
              then the order is placed automatically.
            </p>
            {gateways.length > 1 && (
              <fieldset>
                <legend className="text-sm font-semibold text-slate-700">Pay with</legend>
                <div className="mt-2 flex flex-wrap gap-2">
                  {gateways.map((g, i) => (
                    <label key={g.id} className="cursor-pointer">
                      <input type="radio" name="gateway" value={g.id} defaultChecked={i === 0} className="peer sr-only" />
                      <span className="block rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 peer-checked:border-purple-700 peer-checked:bg-purple-50 peer-checked:text-purple-800">
                        {g.label}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
            {gateways.length === 1 && <input type="hidden" name="gateway" value={gateways[0].id} />}
            {cardUnavailable && (
              <p className="text-sm font-semibold text-red-600">Card payments are unavailable right now. Please try again later.</p>
            )}
          </>
        )}
      </section>

      <div aria-live="polite">{state?.error && <p className="mb-4 text-sm font-semibold text-red-600">{state.error}</p>}</div>

      {!cardUnavailable && (
        <SubmitButton
          pendingText={shortfall > 0 ? "Opening payment…" : "Placing order…"}
          className="w-full py-4 text-base"
          disabled={needsQuote || quoting}
        >
          {needsQuote
            ? "Choose an address to continue"
            : shortfall > 0
              ? `Pay ${formatPrice(shortfall)} and place order`
              : `Pay ${formatPrice(orderTotal)} from wallet`}
        </SubmitButton>
      )}
      <p className="text-center text-xs leading-relaxed text-slate-500">
        Your payment is held in escrow and released to the seller only after you confirm delivery.
      </p>
    </form>
  );
}
