import type { Metadata } from "next";
import Link from "next/link";
import Icon from "@/components/dashboard/icons";
import { Chip, Empty, Filters, PageHead, Panel, Search, Thumb, type Tone } from "@/components/dashboard/ui";
import SellerOrderActions from "@/components/marketplace/SellerOrderActions";
import { getSellerShipments, SHIPMENT_LABEL, type Shipment } from "@/lib/delivery";
import { dayLabel, plural } from "@/lib/dashboard";
import { formatPrice } from "@/lib/format";
import { getSellerOrders, type OrderStatus, type SellerOrder } from "@/lib/seller";

export const metadata: Metadata = { title: "Orders", robots: { index: false } };

type Params = { status?: string; q?: string; order?: string; all?: string };

const PATH = "/marketplace/sell/orders";
const FIRST = 20;

const STATUS: Record<OrderStatus, { label: string; tone: Tone }> = {
  paid: { label: "To ship", tone: "pink" },
  "in-transit": { label: "Shipped", tone: "blue" },
  delivered: { label: "Delivered", tone: "amber" },
  completed: { label: "Completed", tone: "green" },
  cancelled: { label: "Cancelled", tone: "grey" },
};
const STATUSES = Object.keys(STATUS) as OrderStatus[];
const STEPS = ["Paid", "Shipped", "Delivered", "In your wallet"];
const STEP: Record<OrderStatus, number> = { paid: 1, "in-transit": 2, delivered: 3, completed: 4, cancelled: 0 };

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

function href(params: Params) {
  const q = new URLSearchParams(Object.entries(params).filter((e): e is [string, string] => Boolean(e[1])));
  return q.size ? `${PATH}?${q}` : PATH;
}

const options = (o: SellerOrder) => [o.size, o.color, `Qty ${o.quantity}`].filter(Boolean).join(" · ");

function Detail({ order, shipment }: { order: SellerOrder; shipment: Shipment | null }) {
  const status = STATUS[order.status] ?? { label: order.status, tone: "grey" as Tone };
  const step = STEP[order.status] ?? 0;
  const place = [order.deliveryAddress, order.deliveryState].filter(Boolean).join(", ");
  // The order's size plus anything a voucher paid for: what the shares below add up to
  const paid = order.receives + order.fee + order.affiliateShare;

  return (
    <Panel className="xl:sticky xl:top-7">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold [overflow-wrap:anywhere]">Order {order.orderId}</h2>
        <Chip tone={status.tone}>{status.label}</Chip>
      </div>

      {order.status !== "cancelled" && (
        <ol className="mt-4 grid grid-cols-4 gap-1.5 text-[13px] leading-[18px]">
          {STEPS.map((label, i) => (
            <li key={label} aria-current={i + 1 === step ? "step" : undefined} className={i + 1 === step ? "font-semibold" : "text-dash-muted"}>
              <span className={`mb-1.5 block h-1.5 rounded ${i < step ? "bg-dash-accent" : "bg-[#d5daea]"}`} />
              {label}
            </li>
          ))}
        </ol>
      )}

      <div className="mt-5 flex items-center gap-3.5">
        <Thumb src={order.product?.image} className="size-16" />
        <div className="min-w-0">
          <p className="font-semibold leading-snug">{order.product?.title ?? "Product removed"}</p>
          <p className="text-sm text-dash-muted">
            {options(order)} · ordered {dayLabel(order.createdAt)}
          </p>
        </div>
      </div>

      {shipment && order.status !== "cancelled" && <p className="mt-4 text-sm font-medium">{SHIPMENT_LABEL[shipment.status]?.seller}</p>}

      <div className="mt-4">
        <SellerOrderActions key={order.id} id={order.id} status={order.status} amount={order.amount} shipment={shipment} />
      </div>

      {order.cancellation && (
        <p className="mt-4 text-sm leading-5 text-dash-muted">
          {order.cancellation.by === "seller" ? "You cancelled this order" : `Cancelled by ${order.cancellation.by === "admin" ? "RUS" : "the buyer"}`}
          {order.cancellation.reason && `: “${order.cancellation.reason}”`}.
          {order.cancellation.refund > 0 && ` ${formatPrice(order.cancellation.refund)} went back to the buyer.`}
        </p>
      )}

      <div className="mt-5 flex gap-3 border-t border-dash-line pt-4">
        <span className="mt-0.5 text-dash-muted">
          <Icon name="pin" />
        </span>
        <div className="min-w-0 text-sm leading-5">
          <p className="text-[15px] font-semibold">{order.buyerName}</p>
          {place && <p className="text-dash-muted [overflow-wrap:anywhere]">{place}</p>}
          <p className="text-dash-muted">{order.shipmentId ? "Kwik rider, paid by the buyer" : "You deliver this one"}</p>
        </div>
      </div>

      {order.status !== "cancelled" && (
        <dl className="mt-5 space-y-2 border-t border-dash-line pt-4 text-[15px] tabular-nums">
          <div className="flex justify-between gap-3">
            <dt>Buyer paid</dt>
            <dd>{formatPrice(paid)}</dd>
          </div>
          <div className="flex justify-between gap-3 text-dash-muted">
            <dt>RUS fee, 3%</dt>
            <dd>−{formatPrice(order.fee)}</dd>
          </div>
          {order.affiliateShare > 0 && (
            <div className="flex justify-between gap-3 text-dash-muted">
              <dt>Affiliate who sold it, {order.affiliateRate}%</dt>
              <dd>−{formatPrice(order.affiliateShare)}</dd>
            </div>
          )}
          <div className="flex justify-between gap-3 border-t border-dash-line pt-2 font-semibold">
            <dt>You receive</dt>
            <dd>{formatPrice(order.receives)}</dd>
          </div>
        </dl>
      )}
    </Panel>
  );
}

export default async function SellerOrdersPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const raw = await searchParams;
  const status = STATUSES.find((s) => s === one(raw.status));
  const q = (one(raw.q) ?? "").trim().slice(0, 80);
  const chosen = one(raw.order);
  const all = one(raw.all) ? "1" : undefined;
  const [orders, shipments] = await Promise.all([getSellerOrders(), getSellerShipments()]);

  const needle = q.toLowerCase();
  const found = needle
    ? orders.filter((o) => [o.buyerName, o.product?.title, o.orderId].some((v) => v?.toLowerCase().includes(needle)))
    : orders;
  const list = status ? found.filter((o) => o.status === status) : found;
  // An order that has just moved on ("Mark as shipped") stays open, though it has left this filter
  const open = orders.find((o) => o.id === chosen);
  const selected = open ?? list[0];
  const position = list.findIndex((o) => o.id === chosen);
  const shown = all || position >= FIRST ? list : list.slice(0, FIRST);
  const shipmentOf = (o: SellerOrder) => (o.shipmentId ? (shipments.get(o.shipmentId) ?? null) : null);
  const toShip = orders.filter((o) => o.status === "paid").length;

  return (
    <>
      <PageHead title="Orders" sub={toShip ? `${plural(toShip, "order")} to ship` : "Nothing to ship right now"}>
        <Search action={PATH} label="Search buyer or product" value={q} keep={{ status }} />
      </PageHead>

      <div className={open ? "max-xl:hidden" : ""}>
        <Filters
          label="Filter orders"
          items={[
            { label: "All", href: href({ q }), count: found.length, active: !status },
            ...STATUSES.map((s) => ({
              label: STATUS[s].label,
              href: href({ status: s, q }),
              count: found.filter((o) => o.status === s).length,
              active: s === status,
            })),
          ]}
        />
      </div>

      {open && (
        <Link href={href({ status, q, all })} className="inline-flex min-h-11 items-center gap-2 self-start text-[15px] font-semibold text-dash-accent xl:hidden">
          <Icon name="back" size={18} /> All orders
        </Link>
      )}

      {!selected ? (
        <Empty title={orders.length === 0 ? "No orders yet" : "No orders match"}>
          {orders.length === 0
            ? "When someone buys from your store, the order shows up here with what to do next."
            : q
              ? `Nothing found for “${q}”${status ? ` in ${STATUS[status].label}` : ""}.`
              : "There are no orders at this stage."}
        </Empty>
      ) : (
        <div className="grid items-start gap-6 xl:grid-cols-[1.45fr_1fr]">
          <div className={`min-w-0 ${open ? "max-xl:hidden" : ""}`}>
            {list.length === 0 ? (
              <Empty title="No orders at this stage">Choose another filter to see the rest.</Empty>
            ) : (
              <ul className="overflow-hidden rounded-[14px] border border-dash-line bg-white max-xl:flex max-xl:flex-col max-xl:gap-3 max-xl:overflow-visible max-xl:rounded-none max-xl:border-0 max-xl:bg-transparent xl:divide-y xl:divide-dash-line">
                {shown.map((o) => {
                  const s = STATUS[o.status] ?? { label: o.status, tone: "grey" as Tone };
                  const active = o.id === selected.id;
                  return (
                    <li key={o.id} className="max-xl:rounded-[14px] max-xl:border max-xl:border-dash-line max-xl:bg-white">
                      <Link
                        href={href({ status, q, all, order: o.id })}
                        scroll={false}
                        aria-current={active ? "true" : undefined}
                        className={`flex items-center gap-3.5 px-4 py-3.5 max-xl:rounded-[14px] ${active ? "xl:bg-dash-tint" : "hover:bg-[#f8f9fd]"}`}
                      >
                        <Thumb src={o.product?.image} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-base font-semibold">{o.product?.title ?? "Product removed"}</span>
                          <span className="block truncate text-sm text-dash-muted">
                            {o.buyerName} · {options(o)} · {dayLabel(o.createdAt)}
                          </span>
                        </span>
                        <span className="flex shrink-0 flex-col items-end gap-1">
                          <strong className="font-semibold tabular-nums">{formatPrice(o.amount)}</strong>
                          <Chip tone={s.tone}>{s.label}</Chip>
                        </span>
                      </Link>
                      {(o.status === "paid" || o.status === "in-transit") && (
                        <div className="px-4 pb-4 empty:hidden xl:hidden">
                          <SellerOrderActions id={o.id} status={o.status} amount={o.amount} shipment={shipmentOf(o)} compact />
                        </div>
                      )}
                    </li>
                  );
                })}
                {shown.length < list.length && (
                  <li>
                    <Link href={href({ status, q, all: "1" })} scroll={false} className="flex min-h-13 items-center justify-center text-[15px] font-semibold text-dash-accent hover:underline">
                      Show all {list.length}
                    </Link>
                  </li>
                )}
              </ul>
            )}
          </div>
          <div className={`min-w-0 ${open ? "" : "max-xl:hidden"}`}>
            <Detail order={selected} shipment={shipmentOf(selected)} />
          </div>
        </div>
      )}
    </>
  );
}
