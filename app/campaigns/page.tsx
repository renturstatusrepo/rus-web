import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import BudgetCalculator from "@/components/dashboard/BudgetCalculator";
import type { IconName } from "@/components/dashboard/icons";
import { ButtonLink, Chip, Empty, Meter, PageHead, TextLink, Thumb } from "@/components/dashboard/ui";
import { getMyCampaigns, spend, type CampaignSummary } from "@/lib/campaigns";
import { campaignState } from "@/lib/dashboard";
import { getPlans } from "@/lib/creators";
import { formatPrice } from "@/lib/format";
import { getQuestionLimits } from "@/lib/questions";
import { getMyBusiness, registerBusinessPath } from "@/lib/seller";

export const metadata: Metadata = { title: "Campaigns", robots: { index: false } };

const FORMAT: Record<string, { label: string; icon: IconName; per: string }> = {
  video: { label: "Video", icon: "play", per: "view" },
  image: { label: "Photo", icon: "image", per: "view" },
  link: { label: "Link", icon: "link", per: "visit" },
};
const QUESTIONS = { label: "Questions", icon: "users" as IconName, per: "person" };
const COLUMNS = "lg:grid-cols-[minmax(0,2.2fr)_minmax(0,1.6fr)_repeat(3,minmax(0,0.6fr))_minmax(0,1fr)_120px]";

function Row({ campaign: c }: { campaign: CampaignSummary }) {
  const money = spend(c);
  const state = campaignState(c);
  const format = c.questions ? QUESTIONS : FORMAT[c.option] ?? { label: "Advert", icon: "horn" as IconName, per: "view" };
  const href = `/campaigns/${encodeURIComponent(c.id)}`;
  const places = c.locations.length === 0 ? "" : c.locations.length > 2 ? `${c.locations.length} states` : c.locations.join(", ");
  // Once the reward money is nearly gone the useful step is a new run: a budget can't be topped up
  const rerun = !c.questions && c.type !== "free" && (state.low || state.label === "Finished");

  return (
    <li className={`grid items-center gap-x-4 gap-y-3 px-4 py-4 ${COLUMNS}`}>
      <div className="flex min-w-0 items-center gap-3.5">
        <Thumb src={c.option === "image" ? c.media : null} icon={format.icon} />
        <div className="min-w-0">
          <Link href={href} className="line-clamp-2 text-[15px] font-semibold leading-5 hover:text-dash-accent">
            {c.title}
          </Link>
          <p className="truncate text-[13px] text-dash-muted">
            {[format.label, c.questions && `${c.views.toLocaleString("en-NG")} answered`, money.metered ? `${formatPrice(c.reward)} a ${format.per}` : "free, no rewards", places].filter(Boolean).join(" · ")}
          </p>
        </div>
      </div>
      {c.questions && c.planId ? (
        <p className="text-[13px] text-dash-muted tabular-nums">{formatPrice(c.spent)} paid out from your plan</p>
      ) : money.metered ? (
        <div className="lg:pr-6">
          <Meter percent={money.percent} tone={state.low ? "amber" : state.live ? "accent" : "grey"} label={`${Math.round(money.percent)}% of the reward money used`} />
          <p className="mt-1.5 text-[13px] text-dash-muted tabular-nums">
            {formatPrice(money.spent)} of {formatPrice(money.cap)}
            <span className="lg:hidden"> reward money used</span>
          </p>
        </div>
      ) : (
        <p className="text-sm text-dash-muted max-lg:hidden">No budget</p>
      )}
      <dl className="flex gap-6 text-[15px] tabular-nums lg:contents">
        {([["Views", c.views], ["Clicks", c.clicks], ["Shares", c.shares]] as const).map(([label, n]) => (
          <div key={label} className={c.questions ? "hidden lg:invisible lg:block" : "flex items-baseline gap-1.5 lg:block lg:text-right"}>
            <dd className="font-medium">{n.toLocaleString("en-NG")}</dd>
            <dt className="text-[13px] text-dash-muted lg:sr-only">{label.toLowerCase()}</dt>
          </div>
        ))}
      </dl>
      <div>
        <Chip tone={state.tone}>{state.label}</Chip>
      </div>
      <ButtonLink href={rerun ? `/campaigns/new?from=${encodeURIComponent(c.id)}` : href} kind={rerun && state.low ? "primary" : "plain"} className="!px-3">
        {c.questions ? "See answers" : rerun ? "Run again" : "Open"}
      </ButtonLink>
    </li>
  );
}

/** Everything the advertiser is running, with what each has spent and brought in. */
export default async function MyCampaignsPage() {
  const [campaigns, business, canAsk, plans] = await Promise.all([getMyCampaigns(), getMyBusiness(), getQuestionLimits(), getPlans()]);
  // Advertising is for businesses. Someone who advertised before that rule can still see what they paid for
  if (!business && campaigns.length === 0) redirect(registerBusinessPath("/campaigns"));

  return (
    <>
      <PageHead title="Campaigns" sub={canAsk ? "People are paid from your budget to watch your adverts or answer your questions." : "People watch your adverts and get paid from your budget."}>
        {business ? (
          <>
            {canAsk && (
              <ButtonLink href="/campaigns/questions/new" icon="users">
                Ask questions
              </ButtonLink>
            )}
            <ButtonLink href="/campaigns/new" kind="primary" icon="horn">
              New campaign
            </ButtonLink>
          </>
        ) : (
          <ButtonLink href={registerBusinessPath("/campaigns/new")} icon="store">
            Register a business to run more
          </ButtonLink>
        )}
      </PageHead>

      {plans?.hasSpending && (
        <p>
          <TextLink href="/campaigns/spending">See where your monthly plan’s money went</TextLink>
        </p>
      )}

      {campaigns.length === 0 ? (
        <Empty
          title="No campaigns yet"
          action={
            <ButtonLink href="/campaigns/new" kind="primary">
              Start your first campaign
            </ButtonLink>
          }
        >
          Set a budget and a reward for each view. It runs until the budget is spent.
        </Empty>
      ) : (
        <div className="rounded-[14px] border border-dash-line bg-white">
          <div aria-hidden="true" className={`hidden gap-x-4 border-b border-dash-line px-4 py-3 text-[13px] font-semibold text-dash-muted lg:grid ${COLUMNS}`}>
            <span>Campaign</span>
            <span>Reward money used</span>
            <span className="text-right">Views</span>
            <span className="text-right">Clicks</span>
            <span className="text-right">Shares</span>
            <span>Status</span>
          </div>
          <ul className="divide-y divide-dash-line">
            {campaigns.map((c) => (
              <Row key={c.id} campaign={c} />
            ))}
          </ul>
        </div>
      )}
      {business && <BudgetCalculator />}
    </>
  );
}
