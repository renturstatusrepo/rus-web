"use client";

import { useActionState } from "react";
import { bookPickup, updateOrderStatus, type BookState, type OrderStatusState } from "@/app/marketplace/sell/actions";
import { BTN } from "@/components/dashboard/ui";
import type { Shipment } from "@/lib/delivery";
import type { OrderStatus } from "@/lib/seller";
import CancelOrderForm from "./CancelOrderForm";
import SubmitButton from "./SubmitButton";

type Props = {
  id: string;
  status: OrderStatus;
  amount: number;
  /** Set when Kwik delivers this order */
  shipment?: Shipment | null;
  /** In a list: just the next step, with the rest on the order itself */
  compact?: boolean;
};

const wide = "w-full";
const note = "text-sm leading-5 text-dash-muted";

function StatusButton({ id, status, label, kind }: { id: string; status: "in-transit" | "delivered"; label: string; kind: "primary" | "plain" }) {
  const [state, action] = useActionState<OrderStatusState, FormData>(updateOrderStatus, null);
  return (
    <form action={action} className="min-w-0 flex-1">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="status" value={status} />
      <SubmitButton bare className={`${BTN[kind]} ${wide}`} pendingText="Updating…">
        {label}
      </SubmitButton>
      {state?.error && <p role="alert" className="mt-2 text-sm font-semibold text-red-700">{state.error}</p>}
    </form>
  );
}

/** Kwik orders: the seller books the rider when the parcel is packed, and Kwik reports the rest. */
function KwikStep({ shipment, compact }: { shipment: Shipment; compact?: boolean }) {
  const [state, action] = useActionState<BookState, FormData>(bookPickup, null);
  return (
    <form action={action} className="min-w-0 flex-1">
      <input type="hidden" name="shipmentId" value={shipment.id} />
      <SubmitButton bare className={`${BTN.primary} ${wide}`} pendingText="Booking a rider…">
        {shipment.status === "failed" ? "Book another rider" : "Ready for pickup"}
      </SubmitButton>
      {state?.error && <p role="alert" className="mt-2 text-sm font-semibold text-red-700">{state.error}</p>}
      {!compact && !state?.error && <p className={`mt-2 ${note}`}>Pack it first. A Kwik rider comes to your pickup address.</p>}
    </form>
  );
}

/** What the seller can do next with an order. Confirming receipt is the buyer's: it releases the money. */
export default function SellerOrderActions({ id, status, amount, shipment, compact }: Props) {
  const canBook = status === "paid" && shipment && (shipment.status === "awaiting_pickup" || shipment.status === "failed");
  const next = canBook ? (
    <KwikStep shipment={shipment} compact={compact} />
  ) : shipment ? null : status === "paid" ? (
    <StatusButton id={id} status="in-transit" label="Mark as shipped" kind="primary" />
  ) : status === "in-transit" ? (
    <StatusButton id={id} status="delivered" label="Mark as delivered" kind="primary" />
  ) : null;

  if (compact) return next;

  return (
    <div className="flex flex-col gap-3">
      {next}
      {!shipment && status === "paid" && <StatusButton id={id} status="delivered" label="Already delivered" kind="plain" />}
      {shipment?.trackingUrl && (shipment.status === "assigned" || shipment.status === "picked_up") && (
        <a href={shipment.trackingUrl} target="_blank" rel="noopener noreferrer" className={`${BTN.plain} ${wide}`}>
          Track the rider
        </a>
      )}
      {status === "delivered" && <p className={note}>Waiting for the buyer to confirm they have it. Then the money goes to your wallet.</p>}
      {status === "completed" && <p className={note}>The money is in your wallet.</p>}
      {/* Anything not yet delivered can be cancelled. For Kwik this also stops the rider; if the parcel was
          already collected, RUS arranges its return */}
      {(status === "paid" || status === "in-transit") && <CancelOrderForm id={id} refund={amount} as="seller" />}
    </div>
  );
}
