import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { formatPrice } from "@/lib/format";
import { getMyCampaigns, spend, type CampaignSummary } from "@/lib/campaigns";

export const metadata: Metadata = { title: "My drops", robots: { index: false } };

const STATUS: Record<string, { label: string; className: string }> = {
  ongoing: { label: "Running", className: "bg-green-100 text-green-800" },
  draft: { label: "Draft", className: "bg-slate-100 text-slate-700" },
  inactive: { label: "Stopped", className: "bg-slate-100 text-slate-700" },
  completed: { label: "Finished", className: "bg-slate-100 text-slate-700" },
  "awaiting-icon": { label: "Waiting on icon", className: "bg-amber-100 text-amber-800" },
  declined: { label: "Declined", className: "bg-red-100 text-red-700" },
};

function Row({ campaign }: { campaign: CampaignSummary }) {
  const money = spend(campaign);
  const status = STATUS[campaign.status] ?? { label: campaign.status, className: "bg-slate-100 text-slate-700" };
  // A campaign the API has taken out of circulation reads as running from its status alone
  const outOfFunds = money.metered && money.remaining <= 0;

  return (
    <li className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <Link href={`/campaigns/${encodeURIComponent(campaign.id)}`} className="flex gap-4 p-4 hover:bg-slate-50">
        <div className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-slate-100">
          {campaign.media && campaign.option === "image" && (
            <Image src={campaign.media} alt="" fill sizes="80px" className="object-cover" />
          )}
          {campaign.option !== "image" && (
            <span className="flex h-full items-center justify-center text-xs font-bold uppercase text-slate-400">
              {campaign.option}
            </span>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="truncate font-bold text-slate-900">{campaign.title}</h2>
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${status.className}`}>{status.label}</span>
            {outOfFunds && status.label === "Running" && (
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">Out of budget</span>
            )}
          </div>

          <p className="mt-1 text-xs text-slate-500">
            {campaign.views.toLocaleString("en-NG")} views · {campaign.clicks.toLocaleString("en-NG")} clicks ·{" "}
            {campaign.shares.toLocaleString("en-NG")} shares
          </p>

          {money.metered ? (
            <div className="mt-3">
              <div className="h-1.5 overflow-hidden rounded-full bg-slate-200">
                <div className="h-full rounded-full bg-purple-700" style={{ width: `${money.percent}%` }} />
              </div>
              <p className="mt-1.5 text-xs text-slate-600">
                {formatPrice(money.spent)} spent · {formatPrice(money.remaining)} left of {formatPrice(money.cap)}
              </p>
            </div>
          ) : (
            <p className="mt-3 text-xs text-slate-500">Free drop — pays no rewards.</p>
          )}
        </div>
      </Link>
    </li>
  );
}

/**
 * Everything the advertiser is running, with what each has spent.
 *
 * The app has had this since launch; on the web an advertiser could not see a campaign at all, let
 * alone how far through its budget it was.
 */
export default async function MyCampaignsPage() {
  const campaigns = await getMyCampaigns();

  if (campaigns.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
        <p className="text-lg font-bold text-slate-900">No drops yet</p>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
          A drop is an advert people are paid to watch. Set a budget and a reward per view, and it runs until the
          budget is spent.
        </p>
        <Link
          href="/campaigns/new"
          className="mt-6 inline-block rounded-xl bg-purple-700 px-6 py-3.5 text-sm font-bold text-white hover:bg-purple-800"
        >
          Start your first drop
        </Link>
      </div>
    );
  }

  return (
    <ul className="flex flex-col gap-3">
      {campaigns.map((campaign) => (
        <Row key={campaign.id} campaign={campaign} />
      ))}
    </ul>
  );
}
