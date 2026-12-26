import type { Metadata } from "next";
import Link from "next/link";
import Icon from "@/components/dashboard/icons";
import OnItsWay from "@/components/dashboard/OnItsWay";
import SalesChart from "@/components/dashboard/SalesChart";
import { ButtonLink, Chip, Meter, Notice, PageHead, Panel, PanelHead, TextLink, Thumb, TONE, type Tone } from "@/components/dashboard/ui";
import { getAccount, getOrders, type Order } from "@/lib/account";
import { getMyAffiliate } from "@/lib/affiliate";
import { getMyCampaigns, spend, type CampaignSummary } from "@/lib/campaigns";
import { getMyBriefs } from "@/lib/creators";
import { campaignState, dayLabel, needsYou, niceMax, onItsWay, plural, salesByDay } from "@/lib/dashboard";
import { formatPrice } from "@/lib/format";
import { getMyBusiness, getMyProducts, getSellerOrders } from "@/lib/seller";

export const metadata: Metadata = { title: "Today", robots: { index: false } };

type SearchParams = Promise<{ welcome?: string }>;

const FORMAT: Record<string, string> = { video: "Video", image: "Photo", link: "Link" };
const MAX_CAMPAIGNS = 3;
const MAX_PURCHASES = 3;

const BOUGHT: Record<string, { label: string; tone: Tone }> = {
  paid: { label: "Paid", tone: "blue" },
  "in-transit": { label: "On its way", tone: "blue" },
  delivered: { label: "Delivered", tone: "amber" },
  completed: { label: "Completed", tone: "green" },
  cancelled: { label: "Cancelled", tone: "grey" },
};

function Purchases({ purchases }: { purchases: Order[] | null }) {
  return (
    <Panel>
      <PanelHead title="Purchases">
        <TextLink href="/marketplace/orders">All purchases</TextLink>
      </PanelHead>
      {!purchases ? (
        <p className="py-10 text-center text-[15px] text-dash-muted">We couldn’t load your purchases. Refresh the page to try again.</p>
      ) : purchases.length === 0 ? (
        <div className="py-8 text-center">
          <p className="text-[15px] text-dash-muted">Nothing bought yet. Your money is held until your order arrives.</p>
          <ButtonLink href="/marketplace" className="mt-4">
            Shop the marketplace
          </ButtonLink>
        </div>
      ) : (
        <ul className="-mb-3 mt-2 divide-y divide-dash-line">
          {purchases.slice(0, MAX_PURCHASES).map((o) => (
            <li key={o.id} className="flex items-center gap-3 py-3">
              <Thumb src={o.product?.image} icon="bag" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-semibold">{o.product?.title ?? "Product removed"}</p>
                <p className="truncate text-[13px] text-dash-muted">
                  {o.seller.name} · {dayLabel(o.createdAt)}
                </p>
              </div>
              <Chip tone={BOUGHT[o.status]?.tone ?? "grey"}>{BOUGHT[o.status]?.label ?? o.status}</Chip>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

function Earnings({ mine }: { mine: Awaited<ReturnType<typeof getMyAffiliate>> }) {
  const approved = mine?.affiliate?.status === "approved";
  const stats = mine?.stats;
  return (
    <Panel>
      <PanelHead title="Affiliate links">
        <TextLink href="/marketplace/affiliate">{approved ? "Open" : "How it works"}</TextLink>
      </PanelHead>
      {approved && stats ? (
        <dl className="mt-3 divide-y divide-dash-line">
          {[
            ["Sales from your links", stats.sales.toLocaleString("en-NG")],
            ["Earned, not paid yet", formatPrice(stats.pending + stats.holding)],
            ["Paid to your wallet", formatPrice(stats.released)],
          ].map(([label, value]) => (
            <div key={label} className="flex justify-between gap-3 py-2.5 text-[15px]">
              <dt>{label}</dt>
              <dd className="font-semibold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <div className="py-8 text-center">
          <p className="mx-auto max-w-sm text-[15px] text-dash-muted">
            {mine?.affiliate?.status === "pending" ? "We’re reviewing your application." : "Share other sellers’ products and earn when someone buys through your link."}
          </p>
          <ButtonLink href="/marketplace/affiliate" className="mt-4">
            {mine?.affiliate ? "See your application" : "Start earning"}
          </ButtonLink>
        </div>
      )}
    </Panel>
  );
}

function Running({ campaign }: { campaign: CampaignSummary }) {
  const money = spend(campaign);
  const state = campaignState(campaign);
  return (
    <li>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Link href={`/campaigns/${encodeURIComponent(campaign.id)}`} className="block truncate text-[15px] font-semibold hover:text-dash-accent">
            {campaign.title}
          </Link>
          <p className="text-[13px] leading-[18px] text-dash-muted">
            {campaign.questions
              ? `Questions · ${campaign.views.toLocaleString("en-NG")} answered`
              : `${FORMAT[campaign.option] ?? "Advert"} · ${plural(campaign.views, "view")} · ${plural(campaign.clicks, "click")}`}
          </p>
        </div>
        <Chip tone={state.tone}>{state.label}</Chip>
      </div>
      {campaign.questions && campaign.planId ? (
        <p className="mt-1.5 text-[13px] text-dash-muted">{formatPrice(campaign.spent)} paid out from your plan</p>
      ) : money.metered ? (
        <>
          <div className="mt-2">
            <Meter percent={money.percent} tone={state.low ? "amber" : "accent"} label={`${Math.round(money.percent)}% of the reward money used`} />
          </div>
          <p className="mt-1.5 flex justify-between gap-3 text-[13px] text-dash-muted">
            <span>{formatPrice(money.spent)} used</span>
            <span>{formatPrice(money.remaining)} left</span>
          </p>
        </>
      ) : (
        <p className="mt-1.5 text-[13px] text-dash-muted">Free campaign, pays no rewards.</p>
      )}
    </li>
  );
}

export default async function TodayPage({ searchParams }: { searchParams: SearchParams }) {
  const [{ welcome }, account] = await Promise.all([searchParams, getAccount()]);
  const business = account?.role === "business" ? await getMyBusiness() : null;
  const [orders, products, briefs, campaigns, purchases, affiliate] = await Promise.all([
    business ? getSellerOrders() : [],
    business ? getMyProducts() : [],
    business ? getMyBriefs() : [],
    business ? getMyCampaigns() : [],
    getOrders().catch(() => null),
    getMyAffiliate(),
  ]);
  const newStore = Boolean(business) && products.length === 0;
  const canRegister = !business && account?.role !== "icon";

  const now = new Date();
  const todos = needsYou({ orders, purchases: purchases ?? [], products, campaigns, briefs });
  const way = onItsWay(orders);
  const sales = salesByDay(orders, now.getTime());
  const running = campaigns.filter((c) => campaignState(c).live);
  const today = now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "Africa/Lagos" });

  return (
    <>
      <PageHead title="Today" sub={today}>
        {business ? (
          <ButtonLink href="/marketplace/sell/products/new" icon="plus">
            Add product
          </ButtonLink>
        ) : (
          <ButtonLink href="/marketplace" kind="primary" icon="search">
            Shop
          </ButtonLink>
        )}
        {business && (
          <ButtonLink href="/campaigns/new" kind="primary" icon="horn">
            New campaign
          </ButtonLink>
        )}
      </PageHead>

      {welcome && <Notice tone="good">Your business is registered. Add your first product, or start a campaign to get seen.</Notice>}

      <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
        <Panel className="max-xl:order-2">
          <PanelHead title="Needs you">{todos.length > 0 && <Chip tone="pink">{plural(todos.length, "thing")}</Chip>}</PanelHead>
          {todos.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-base font-semibold">{newStore ? "Start with your first product" : "Nothing is waiting on you"}</p>
              <p className="mx-auto mt-1 max-w-sm text-sm text-dash-muted">
                {newStore
                  ? "Add photos, a price and a description. Orders to ship will show up here."
                  : business
                    ? "New orders, deliveries to confirm, low budgets and sold out products show up here."
                    : "Orders that have been delivered show up here for you to confirm."}
              </p>
              {newStore && (
                <ButtonLink href="/marketplace/sell/products/new" kind="primary" icon="plus" className="mt-4">
                  Add product
                </ButtonLink>
              )}
            </div>
          ) : (
            <ul className="-mb-3.5 mt-2 divide-y divide-dash-line">
              {todos.map((t) => (
                <li key={t.key} className="flex flex-wrap items-center gap-x-4 gap-y-3 py-3.5">
                  <span className={`grid size-11 shrink-0 place-items-center rounded-[10px] ${TONE[t.tone]}`}>
                    <Icon name={t.icon} size={22} />
                  </span>
                  <div className="min-w-0 flex-1 basis-40">
                    <p className="text-base font-semibold leading-[22px] [overflow-wrap:anywhere]">{t.title}</p>
                    <p className="text-sm leading-5 text-dash-muted">{t.detail}</p>
                  </div>
                  <ButtonLink href={t.href}>{t.action}</ButtonLink>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel className="max-xl:order-1">
          <PanelHead title="Wallet">
            <TextLink href="/dashboard/wallet">Open wallet</TextLink>
          </PanelHead>
          <p className="mt-2.5 text-[34px] font-bold leading-[42px] tracking-[-0.025em]">{formatPrice(account?.walletBalance ?? 0)}</p>
          <p className="text-sm text-dash-muted">to spend or withdraw</p>
          <ButtonLink href="/dashboard/wallet#withdraw" kind="primary" className="mt-3.5 w-full">
            Withdraw
          </ButtonLink>
          {business && (
            <>
              <h3 className="mt-5 text-[15px] font-semibold">{formatPrice(way.total)} on its way</h3>
              <p className="mt-0.5 text-sm leading-5 text-dash-muted">
                {way.total > 0 ? "Buyers have paid. It reaches your wallet when they confirm delivery, less fees." : "When a buyer pays, you can follow the money here."}
              </p>
              {way.total > 0 && <OnItsWay way={way} />}
            </>
          )}
        </Panel>
      </div>

      <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
        {business ? (
          <Panel>
            <PanelHead title="Sales">
              <p className="text-sm text-dash-muted">
                {sales.days[0].label} to {sales.days[sales.days.length - 1].label}
              </p>
            </PanelHead>
            {sales.orders > 0 ? (
              <SalesChart days={sales.days} total={sales.total} orders={sales.orders} max={niceMax(Math.max(...sales.days.map((d) => d.value)))} />
            ) : (
              <p className="py-14 text-center text-[15px] text-dash-muted">No sales in the last 30 days.</p>
            )}
          </Panel>
        ) : (
          <Purchases purchases={purchases} />
        )}

        {business ? (
          <Panel>
            <PanelHead title="Campaigns running">
              <TextLink href="/campaigns">All campaigns</TextLink>
            </PanelHead>
            {running.length === 0 ? (
              <div className="py-8 text-center">
                <p className="text-[15px] text-dash-muted">Nothing running. People are paid to watch your advert, from ₦500.</p>
                <ButtonLink href="/campaigns/new" className="mt-4">
                  Start a campaign
                </ButtonLink>
              </div>
            ) : (
              <ul className="mt-4 flex flex-col gap-6">
                {running.slice(0, MAX_CAMPAIGNS).map((c) => (
                  <Running key={c.id} campaign={c} />
                ))}
              </ul>
            )}
          </Panel>
        ) : (
          <Earnings mine={affiliate} />
        )}
      </div>

      {business ? (
        <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
          <Purchases purchases={purchases} />
          <Earnings mine={affiliate} />
        </div>
      ) : canRegister ? (
        <Panel className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
          <div className="min-w-0 flex-1 basis-72">
            <h2 className="text-lg font-semibold">Have a business, or starting one?</h2>
            <p className="mt-1 max-w-xl text-[15px] leading-[22px] text-dash-muted">
              Register it for free to sell products and advertise on RUS. The tools for running it join this dashboard, and your purchases stay where they are.
            </p>
          </div>
          <ButtonLink href="/marketplace/sell/setup" icon="store">
            Register a business
          </ButtonLink>
        </Panel>
      ) : null}
    </>
  );
}
