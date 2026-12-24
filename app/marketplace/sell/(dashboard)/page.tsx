import type { Metadata } from "next";
import Link from "next/link";
import Icon from "@/components/dashboard/icons";
import OnItsWay from "@/components/dashboard/OnItsWay";
import SalesChart from "@/components/dashboard/SalesChart";
import { ButtonLink, Chip, Meter, Notice, PageHead, Panel, PanelHead, TextLink, TONE } from "@/components/dashboard/ui";
import { getAccount } from "@/lib/account";
import { getMyCampaigns, spend, type CampaignSummary } from "@/lib/campaigns";
import { getMyBriefs } from "@/lib/creators";
import { campaignState, needsYou, niceMax, onItsWay, plural, salesByDay } from "@/lib/dashboard";
import { formatPrice } from "@/lib/format";
import { getMyProducts, getSellerOrders } from "@/lib/seller";

export const metadata: Metadata = { title: "Today", robots: { index: false } };

type SearchParams = Promise<{ welcome?: string }>;

const FORMAT: Record<string, string> = { video: "Video", image: "Photo", link: "Link" };
const MAX_CAMPAIGNS = 3;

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
            {FORMAT[campaign.option] ?? "Advert"} · {plural(campaign.views, "view")} · {plural(campaign.clicks, "click")}
          </p>
        </div>
        <Chip tone={state.tone}>{state.label}</Chip>
      </div>
      {money.metered ? (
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
  const [{ welcome }, account, orders, products, campaigns, briefs] = await Promise.all([
    searchParams,
    getAccount(),
    getSellerOrders(),
    getMyProducts(),
    getMyCampaigns(),
    getMyBriefs(),
  ]);

  const now = new Date();
  const todos = needsYou({ orders, products, campaigns, briefs });
  const way = onItsWay(orders);
  const sales = salesByDay(orders, now.getTime());
  const running = campaigns.filter((c) => campaignState(c).live);
  const today = now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "Africa/Lagos" });

  return (
    <>
      <PageHead title="Today" sub={today}>
        <ButtonLink href="/marketplace/sell/products/new" icon="plus">
          Add product
        </ButtonLink>
        <ButtonLink href="/campaigns/new" kind="primary" icon="horn">
          New campaign
        </ButtonLink>
      </PageHead>

      {welcome && <Notice tone="good">Your store is open. Add your first product and buyers can order it straight away.</Notice>}

      <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
        <Panel className="max-xl:order-2">
          <PanelHead title="Needs you">{todos.length > 0 && <Chip tone="pink">{plural(todos.length, "thing")}</Chip>}</PanelHead>
          {todos.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-base font-semibold">{products.length === 0 ? "Start with your first product" : "Nothing is waiting on you"}</p>
              <p className="mx-auto mt-1 max-w-sm text-sm text-dash-muted">
                {products.length === 0
                  ? "Add photos, a price and a description. Orders to ship will show up here."
                  : "New orders, low budgets and sold out products show up here."}
              </p>
              {products.length === 0 && (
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
            <TextLink href="/marketplace/sell/wallet">Open wallet</TextLink>
          </PanelHead>
          <p className="mt-2.5 text-[34px] font-bold leading-[42px] tracking-[-0.025em]">{formatPrice(account?.walletBalance ?? 0)}</p>
          <p className="text-sm text-dash-muted">ready to withdraw or spend on campaigns</p>
          <ButtonLink href="/marketplace/sell/wallet#withdraw" kind="primary" className="mt-3.5 w-full">
            Withdraw
          </ButtonLink>
          <h3 className="mt-5 text-[15px] font-semibold">{formatPrice(way.total)} on its way</h3>
          <p className="mt-0.5 text-sm leading-5 text-dash-muted">
            {way.total > 0 ? "Buyers have paid. It reaches your wallet when they confirm delivery, less fees." : "When a buyer pays, you can follow the money here."}
          </p>
          {way.total > 0 && <OnItsWay way={way} />}
        </Panel>
      </div>

      <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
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
      </div>
    </>
  );
}
