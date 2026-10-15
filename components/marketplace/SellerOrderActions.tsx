"use client";

import { useActionState } from "react";
import { bookPickup, updateOrderStatus, type BookState, type OrderStatusState } from "@/app/marketplace/sell/actions";
import type { Shipment } from "@/lib/delivery";
import type { OrderStatus } from "@/lib/seller";
import CancelOrderForm from "./CancelOrderForm";
import SubmitButton from "./SubmitButton";

// The next step a seller can take; confirming receipt is the buyer's, since it releases their payment
const NEXT: Partial<Record<OrderStatus, { status: "in-transit" | "delivered"; label: string }[]>> = {
  paid: [
    { status: "in-transit", label: "Mark as shipped" },
    { status: "delivered", label: "Mark as delivered" },
  ],
  "in-transit": [{ status: "delivered", label: "Mark as delivered" }],
};

/** Kwik orders: the seller books the rider when the parcel is packed, and Kwik reports the rest. */
function KwikActions({ id, status, shipment, amount }: { id: string; status: OrderStatus; shipment: Shipment; amount: number }) {
  const [state, action] = useActionState<BookState, FormData>(bookPickup, null);
  const canBook = status === "paid" && (shipment.status === "awaiting_pickup" || shipment.status === "failed");

  return (
    <div className="flex flex-col items-stretch gap-2 sm:items-end">
      {canBook && (
        <form action={action}>
          <input type="hidden" name="shipmentId" value={shipment.id} />
          <SubmitButton pendingText="Booking a rider…">
            {shipment.status === "failed" ? "Book another rider" : "Ready for pickup"}
          </SubmitButton>
        </form>
      )}
      {state?.error && <p className="text-xs font-semibold text-red-600">{state.error}</p>}
      {canBook && !state?.error && (
        <p className="max-w-56 text-xs text-slate-500 sm:text-right">Books a Kwik rider to collect from your pickup address.</p>
      )}
      {shipment.trackingUrl && (shipment.status === "assigned" || shipment.status === "picked_up") && (
        <a
          href={shipment.trackingUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-sm font-bold text-purple-700 hover:underline"
        >
          Track the rider ↗
        </a>
      )}
      {status === "delivered" && <p className="text-xs text-slate-500">Waiting for the buyer to confirm receipt.</p>}
      {status === "completed" && <p className="text-xs text-slate-500">Payment released to you.</p>}
      {/* Cancelling also stops the Kwik rider; if the parcel was already collected, RUS arranges its return */}
      {(status === "paid" || status === "in-transit") && <CancelOrderForm id={id} refund={amount} as="seller" />}
    </div>
  );
}

export default function SellerOrderActions({
  id,
  status,
  amount,
  shipment,
}: {
  id: string;
  status: OrderStatus;
  amount: number;
  /** Set when Kwik delivers this order */
  shipment?: Shipment | null;
}) {
  const [state, action] = useActionState<OrderStatusState, FormData>(updateOrderStatus, null);
  if (shipment) return <KwikActions id={id} status={status} shipment={shipment} amount={amount} />;
  const steps = NEXT[status] ?? [];

  if (steps.length === 0) {
    return (
      <p className="text-xs text-slate-500">
        {status === "delivered"
          ? "Waiting for the buyer to confirm receipt."
          : status === "completed"
            ? "Payment released to you."
            : ""}
      </p>
    );
  }

  return (
    <div className="flex flex-col items-stretch gap-2 sm:items-end">
      <div className="flex flex-wrap gap-2">
        {steps.map((step) => (
          <form key={step.status} action={action}>
            <input type="hidden" name="id" value={id} />
            <input type="hidden" name="status" value={step.status} />
            <SubmitButton variant="secondary" pendingText="Updating…">
              {step.label}
            </SubmitButton>
          </form>
        ))}
      </div>
      {state?.error && <p className="text-xs font-semibold text-red-600">{state.error}</p>}
      {/* Sellers can cancel anything not yet delivered, e.g. when an item turns out to be out of stock */}
      <CancelOrderForm id={id} refund={amount} as="seller" />
    </div>
  );
}
