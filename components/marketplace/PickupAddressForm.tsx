"use client";

import { useActionState, useState } from "react";
import { savePickupAddress, type PickupState } from "@/app/marketplace/sell/actions";
import type { PickupAddress } from "@/lib/delivery";
import AddressPicker from "./AddressPicker";
import SubmitButton from "./SubmitButton";

const field =
  "mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base text-slate-900 focus:border-purple-600 focus:outline-none focus:ring-2 focus:ring-purple-600/20";

export default function PickupAddressForm({ initial, saved }: { initial: PickupAddress; saved: boolean }) {
  const [state, action] = useActionState<PickupState, FormData>(savePickupAddress, null);
  // Editing anything hides the last "saved" message until it's saved again
  const [dirty, setDirty] = useState(false);
  const hasPlace = Number.isFinite(initial.latitude) && Number.isFinite(initial.longitude);
  const submit = (formData: FormData) => {
    setDirty(false);
    action(formData);
  };

  return (
    <form action={submit} onChange={() => setDirty(true)} className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="block text-sm font-semibold text-slate-700">
          Contact name
          <input name="contactName" required defaultValue={initial.contactName} autoComplete="name" className={field} />
        </label>
        <label className="block text-sm font-semibold text-slate-700">
          Phone number
          <input
            name="phone"
            required
            type="tel"
            inputMode="tel"
            defaultValue={initial.phone}
            autoComplete="tel"
            placeholder="0803 123 4567"
            className={field}
          />
        </label>
      </div>
      <AddressPicker
        label="Pickup address"
        initial={
          hasPlace
            ? {
                placeId: initial.placeId,
                address: initial.address,
                state: initial.state,
                latitude: initial.latitude,
                longitude: initial.longitude,
              }
            : null
        }
        onChange={() => setDirty(true)}
      />
      <label className="block text-sm font-semibold text-slate-700">
        House number, shop or landmark <span className="font-normal text-slate-500">(optional)</span>
        <input
          name="landmark"
          maxLength={200}
          placeholder="e.g. Shop 14, second floor"
          className={field}
        />
      </label>

      <div aria-live="polite">
        {state?.error && <p className="text-sm font-semibold text-red-600">{state.error}</p>}
        {state?.ok && !dirty && <p className="text-sm font-semibold text-emerald-700">✓ Pickup address saved</p>}
      </div>
      <SubmitButton pendingText="Saving…">
        {saved ? "Update pickup address" : "Save pickup address"}
      </SubmitButton>
    </form>
  );
}
