import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ButtonLink, Empty, PageHead } from "@/components/dashboard/ui";
import CancelOrderForm from "@/components/marketplace/CancelOrderForm";
import ConfirmReceiptButton from "@/components/marketplace/ConfirmReceiptButton";
import { getOrders, type Order } from "@/lib/account";
import { getShipments, SHIPMENT_LABEL, type Shipment } from "@/lib/delivery";
import { formatPrice } from "@/lib/format";

export const metadata: Metadata = { title: "Purchases", robots: { index: false } };

type SearchParams = Promise<{ placed?: string }>;

const statusBadge: Record<string, { label: string; className: string }> = {
  paid: { label: "Paid", className: "bg-blue-50 text-blue-700" },
  "in-transit": { label: "Shipped", className: "bg-indigo-50 text-indigo-700" },
  delivered: { label: "Delivered", className: "bg-amber-50 text-amber-800" },
  completed: { label: "Completed", className: "bg-emerald-50 text-emerald-700" },
  cancelled: { label: "Cancelled", className: "bg-slate-100 text-slate-500" },
};

// What the buyer paid for this item, and so what a cancellation refunds
const total = (o: Order) => Math.max(0, o.price + o.deliveryFee - o.discount);

/** Items bought together share a checkout reference, and one invoice. */
function byCheckout(orders: Order[]) {
  const groups = new Map<string, Order[]>();
  for (const order of orders) groups.set(order.reference, [...(groups.get(order.reference) ?? []), order]);
  return [...groups.entries()].map(([reference, items]) => ({
    reference,
    items,
    placedAt: items[0].createdAt,
    total: items.reduce((sum, o) => sum + total(o), 0),
  }));
}

function ShipmentLine({ shipment }: { shipment: Shipment }) {
  return (
    <p className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-slate-600">
      <span className="font-semibold text-slate-800">{SHIPMENT_LABEL[shipment.status]?.buyer ?? "Delivery by Kwik"}</span>
      {shipment.trackingUrl && ["assigned", "picked_up"].includes(shipment.status) && (
        <a href={shipment.trackingUrl} target="_blank" rel="noopener noreferrer" className="font-bold text-purple-700 hover:underline">
          Track the rider ↗
        </a>
      )}
    </p>
  );
}

export default async function OrdersPage({ searchParams }: { searchParams: SearchParams }) {
  const [orders, { placed }] = await Promise.all([getOrders(), searchParams]);
  if (!orders) redirect("/marketplace/login?next=/marketplace/orders");
  const checkouts = byCheckout(orders);
  // Only orders still on their way need Kwik's latest status
  const shipments = await getShipments(
    orders.filter((o) => o.shipmentId && ["paid", "in-transit", "delivered"].includes(o.status)).map((o) => o.shipmentId!),
  );

  return (
    <>
      <PageHead title="Purchases" sub="What you bought. Confirm each order once it arrives, and the seller is paid.">
        <ButtonLink href="/marketplace" icon="search">
          Keep shopping
        </ButtonLink>
      </PageHead>

      {placed !== undefined && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-900">
          <p className="font-extrabold">Order placed{placed && ` · #${placed}`}</p>
          <p className="mt-1 text-sm">
            The seller has been notified. Your payment is held in escrow until you confirm the order arrived.
          </p>
        </div>
      )}

      {checkouts.length === 0 ? (
        <Empty title="You haven’t bought anything yet" action={<ButtonLink href="/marketplace" kind="primary">Shop the marketplace</ButtonLink>}>
          Your money is held until you confirm the order arrived.
        </Empty>
      ) : (
        <ul className="space-y-4">
          {checkouts.map((checkout) => (
            <li key={checkout.reference} className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50 px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-slate-900">Order #{checkout.reference}</p>
                  <p className="text-xs text-slate-500">
                    {new Date(checkout.placedAt).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" })}
                    {` · ${checkout.items.length} ${checkout.items.length === 1 ? "item" : "items"} · ${formatPrice(checkout.total)}`}
                  </p>
                </div>
                <a
                  href={`/marketplace/orders/${encodeURIComponent(checkout.reference)}/invoice`}
                  download
                  className="shrink-0 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-700 hover:border-purple-400 hover:text-purple-700"
                >
                  Download invoice
                </a>
              </div>

              <ul className="divide-y divide-slate-100">
                {checkout.items.map((order) => {
                  const shipment = order.shipmentId ? shipments.get(order.shipmentId) : undefined;
                  // With Kwik, receipt is confirmed once the rider has delivered; cancelling also stops the rider
                  const canConfirm = order.status === "delivered" || (order.status === "paid" && !order.shipmentId);
                  const canCancel = order.status === "paid";
                  return (
                    <li key={order.id} className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
                      <div className="flex min-w-0 flex-1 gap-4">
                        <div className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                          {order.product?.image && <Image src={order.product.image} alt="" fill sizes="64px" className="object-cover" />}
                        </div>
                        <div className="min-w-0">
                          {order.product ? (
                            <Link
                              href={`/marketplace/product/${encodeURIComponent(order.product.id)}`}
                              className="line-clamp-1 font-bold text-slate-900 hover:text-purple-700"
                            >
                              {order.product.title}
                            </Link>
                          ) : (
                            <span className="font-bold text-slate-500">Product removed</span>
                          )}
                          <p className="text-xs text-slate-500">
                            {order.seller.name}
                            {` · Qty ${order.quantity}`}
                            {order.size && ` · ${order.size}`}
                            {order.color && ` · ${order.color}`}
                          </p>
                          <div className="mt-1 flex items-center gap-2">
                            <span className="font-extrabold text-slate-900">{formatPrice(total(order))}</span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-xs font-bold ${statusBadge[order.status]?.className ?? "bg-slate-100 text-slate-600"}`}
                            >
                              {statusBadge[order.status]?.label ?? order.status}
                            </span>
                          </div>
                          {order.cancellation && (
                            <p className="mt-1 text-xs text-slate-600">
                              {order.cancellation.by === "buyer" ? "You cancelled this order" : `Cancelled by the ${order.cancellation.by}`}
                              {order.cancellation.reason && `: “${order.cancellation.reason}”`}
                              {order.cancellation.refund > 0 && (
                                <span className="font-semibold text-emerald-700"> · {formatPrice(order.cancellation.refund)} refunded to your wallet</span>
                              )}
                            </p>
                          )}
                          {shipment ? (
                            <ShipmentLine shipment={shipment} />
                          ) : (
                            order.status === "in-transit" && (
                              <p className="mt-1 text-xs text-slate-500">On its way. Confirm receipt once it has been delivered.</p>
                            )
                          )}
                        </div>
                      </div>
                      {(canConfirm || canCancel) && (
                        <div className="flex flex-col items-stretch gap-2 sm:items-end">
                          {canConfirm && <ConfirmReceiptButton id={order.id} />}
                          {canCancel && <CancelOrderForm id={order.id} refund={total(order)} as="buyer" />}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
