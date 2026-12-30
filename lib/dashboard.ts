// The sums the business dashboard shows. Pure, so the numbers can be checked without a browser.
import type { Order } from "@/lib/account";
import type { CampaignSummary } from "@/lib/campaigns";
import type { SellerOrder, SellerProduct } from "@/lib/seller";

export const LOW_STOCK = 3;

/** Nigeria has no daylight saving, so a sale's day is always its UTC time plus one hour. */
const lagosDay = (when: string | number | Date) => new Date(new Date(when).getTime() + 3_600_000).toISOString().slice(0, 10);

export const dayLabel = (iso: string, month: "short" | "long" = "short") =>
  new Date(iso.length === 10 ? `${iso}T00:00:00Z` : iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month,
    timeZone: iso.length === 10 ? "UTC" : "Africa/Lagos",
  });

export type SalesDay = { day: string; label: string; value: number; orders: number };

/** Orders placed in the last 30 days, today included, leaving out cancelled ones. */
export function salesByDay(orders: SellerOrder[], now: number, days = 30) {
  const list: SalesDay[] = Array.from({ length: days }, (_, i) => {
    const day = lagosDay(now - (days - 1 - i) * 86_400_000);
    return { day, label: dayLabel(day), value: 0, orders: 0 };
  });
  const byDay = new Map(list.map((d) => [d.day, d]));
  for (const o of orders) {
    if (o.status === "cancelled") continue;
    const d = byDay.get(lagosDay(o.createdAt));
    if (!d) continue;
    d.value += o.amount;
    d.orders += 1;
  }
  return { days: list, total: list.reduce((s, d) => s + d.value, 0), orders: list.reduce((s, d) => s + d.orders, 0) };
}

/** A round top for the chart's scale: 1, 2, 2.5 or 5 times a power of ten. */
export function niceMax(value: number): number {
  if (value <= 0) return 1000;
  const p = 10 ** Math.floor(Math.log10(value));
  return ([1, 2, 2.5, 5, 10].find((m) => m * p >= value) ?? 10) * p;
}

/** Money buyers have paid that is not in the wallet yet, by where each order has got to. */
export function onItsWay(orders: SellerOrder[]) {
  const group = (status: SellerOrder["status"]) => {
    const list = orders.filter((o) => o.status === status);
    return { count: list.length, amount: list.reduce((s, o) => s + o.amount, 0) };
  };
  const toShip = group("paid");
  const shipped = group("in-transit");
  const delivered = group("delivered");
  return { toShip, shipped, delivered, total: toShip.amount + shipped.amount + delivered.amount };
}

export const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString("en-NG")} ${n === 1 ? one : many}`;

export type CampaignState = { label: string; tone: "green" | "amber" | "grey" | "red"; live: boolean; low: boolean };

export function campaignState(c: CampaignSummary): CampaignState {
  const left = Math.max(0, c.rewardBudget - c.spent);
  if (c.review === "pending") return { label: "Being checked", tone: "amber", live: false, low: false };
  if (c.review === "rejected") return { label: "Not approved", tone: "red", live: false, low: false };
  if (c.status === "draft") return { label: "Draft", tone: "grey", live: false, low: false };
  // The API also marks a campaign inactive when its money runs out
  if (c.status === "inactive" && !(c.rewardBudget > 0 && left < c.reward)) {
    return { label: c.pausedByAdmin ? "Paused by RUS" : "Paused", tone: "amber", live: false, low: false };
  }
  if (c.status === "inactive") return { label: "Finished", tone: "grey", live: false, low: false };
  if (c.status === "completed") return { label: "Finished", tone: "grey", live: false, low: false };
  if (c.status === "awaiting-icon") return { label: "Waiting for the icon", tone: "amber", live: false, low: false };
  if (c.status === "declined") return { label: "Declined", tone: "red", live: false, low: false };
  if (c.status !== "ongoing") return { label: "Stopped", tone: "grey", live: false, low: false };
  // A plan tops its questions up as answers come in, so what the campaign holds now says little
  if (c.questions && c.planId) return { label: "Running", tone: "green", live: true, low: false };
  // Still "ongoing" to the API, but nobody is shown an advert that can't pay them
  if (c.rewardBudget > 0 && (left <= 0 || left < c.reward)) return { label: "Finished", tone: "grey", live: false, low: false };
  if (c.statusIndicator === "low_funds") return { label: "Low funds", tone: "amber", live: true, low: true };
  return { label: "Running", tone: "green", live: true, low: false };
}

export type Todo = {
  key: string;
  icon: "box" | "bag" | "horn" | "users" | "tag";
  tone: "pink" | "amber" | "blue" | "grey";
  title: string;
  detail: string;
  action: string;
  href: string;
};

const money = (n: number) => `₦${Math.round(n).toLocaleString("en-NG")}`;
const MAX_PRODUCTS = 3;

/** Everything waiting on this person, as a seller and as a buyer, most urgent first. */
export function needsYou(input: {
  orders: SellerOrder[];
  purchases: Order[];
  products: SellerProduct[];
  campaigns: CampaignSummary[];
  briefs: { id: string; title: string; waiting: number }[];
}): Todo[] {
  const list: Todo[] = [];
  const paid = input.orders.filter((o) => o.status === "paid");
  if (paid.length) {
    const oldest = paid.reduce((a, b) => (a.createdAt < b.createdAt ? a : b));
    const total = money(paid.reduce((s, o) => s + o.amount, 0));
    list.push({
      key: "ship",
      icon: "box",
      tone: "pink",
      title: `Ship ${plural(paid.length, "order")}`,
      detail: `${total} paid. ${paid.length === 1 ? "It" : "The oldest"} has waited since ${dayLabel(oldest.createdAt, "long")}.`,
      action: "See orders",
      href: "/marketplace/sell/orders?status=paid",
    });
  }
  const arrived = input.purchases.filter((o) => o.status === "delivered");
  if (arrived.length) {
    const what = arrived[0].product?.title;
    list.push({
      key: "confirm",
      icon: "bag",
      tone: "blue",
      title: arrived.length === 1 ? `Did ${what ? `“${what}”` : "your order"} arrive?` : `Confirm ${arrived.length} orders arrived`,
      detail: `Marked as delivered. The seller${arrived.length === 1 ? " is" : "s are"} paid once you confirm.`,
      action: "Confirm",
      href: "/marketplace/orders",
    });
  }
  for (const c of input.campaigns) {
    if (!campaignState(c).low) continue;
    const left = Math.max(0, c.rewardBudget - c.spent);
    list.push({
      key: `campaign-${c.id}`,
      icon: "horn",
      tone: "amber",
      title: `“${c.title}” is almost out of money`,
      detail: `${money(left)} left for rewards${c.reward > 0 ? `, enough for ${c.questions ? plural(Math.floor(left / c.reward), "more person", "more people") : plural(Math.floor(left / c.reward), "more view", "more views")}` : ""}.`,
      action: "Run it again",
      href: `/campaigns/${c.questions ? "questions/" : ""}new?from=${encodeURIComponent(c.id)}`,
    });
  }
  const briefs = input.briefs.filter((b) => b.waiting > 0);
  if (briefs.length) {
    const waiting = briefs.reduce((s, b) => s + b.waiting, 0);
    list.push({
      key: "creators",
      icon: "users",
      tone: "blue",
      title: `${plural(waiting, "creator advert is", "creator adverts are")} waiting for your answer`,
      detail: briefs.length === 1 ? `For your brief “${briefs[0].title}”.` : `Across ${briefs.length} briefs.`,
      action: "Review",
      href: "/marketplace/sell/briefs",
    });
  }
  const edit = (p: SellerProduct) => `/marketplace/sell/products/${encodeURIComponent(p.id)}/edit`;
  const productTodos = (
    items: SellerProduct[],
    status: string,
    one: (p: SellerProduct) => Pick<Todo, "title" | "detail" | "action">,
    many: Pick<Todo, "title" | "detail">,
  ) => {
    // A long catalogue would bury the orders, so past a few they become one line
    if (items.length > MAX_PRODUCTS) {
      list.push({ key: status, icon: "tag", tone: "grey", ...many, action: "See them", href: `/marketplace/sell/products?status=${status}` });
    } else {
      for (const p of items) list.push({ key: p.id, icon: "tag", tone: "grey", ...one(p), href: edit(p) });
    }
  };
  // The API only stops sales on the "sold out" status, so a product at 0 can still be bought
  const noStock = input.products.filter((p) => p.status === "available" && p.quantity <= 0);
  productTodos(
    noStock,
    "for-sale",
    (p) => ({ title: `${p.title} has 0 in stock`, detail: "Buyers can still order it. Add stock or mark it sold out.", action: "Update stock" }),
    { title: `${noStock.length} products have 0 in stock`, detail: "Buyers can still order them. Add stock or mark them sold out." },
  );
  const soldOut = input.products.filter((p) => p.status === "sold out");
  productTodos(
    soldOut,
    "sold-out",
    (p) => ({ title: `${p.title} is sold out`, detail: "Buyers can’t order it until you put it back on sale.", action: "Restock" }),
    { title: `${soldOut.length} products are sold out`, detail: "Buyers can’t order them until you put them back on sale." },
  );
  const drafts = input.products.filter((p) => p.status === "draft");
  productTodos(
    drafts,
    "draft",
    (p) => ({ title: `${p.title} is still a draft`, detail: "Buyers can’t see it until you put it on sale.", action: "Finish it" }),
    { title: `${drafts.length} products are still drafts`, detail: "Buyers can’t see them until you put them on sale." },
  );
  return list;
}
