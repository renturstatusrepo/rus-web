import type { Metadata } from "next";
import Image from "next/image";
import { notFound, redirect } from "next/navigation";
import { ButtonLink, Chip, PageHead } from "@/components/dashboard/ui";
import AnswersView from "@/components/campaigns/AnswersView";
import StopCampaign from "@/components/campaigns/StopCampaign";
import { getAccount } from "@/lib/account";
import { formatPrice } from "@/lib/format";
import { getMyCampaign, spend } from "@/lib/campaigns";
import { campaignState } from "@/lib/dashboard";
import { humanizeCategory } from "@/lib/marketplace";

export const metadata: Metadata = { title: "Campaign", robots: { index: false } };

type Params = Promise<{ id: string }>;
type SearchParams = Promise<{ started?: string }>;

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-slate-50 px-4 py-3">
      <p className="text-xs font-semibold text-slate-500">{label}</p>
      <p className="mt-0.5 text-lg font-extrabold text-slate-900">{value}</p>
    </div>
  );
}

export default async function CampaignPage({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const [{ id }, { started }] = await Promise.all([params, searchParams]);
  const account = await getAccount();
  if (!account) redirect(`/marketplace/login?next=/campaigns/${encodeURIComponent(id)}`);

  const campaign = await getMyCampaign(id, account.id);
  if (!campaign) notFound();
  if (campaign.questions) return <AnswersView campaign={campaign} started={started === "1"} />;

  const money = spend(campaign);
  const running = campaign.status === "ongoing";
  const paused = campaign.status === "draft" || campaign.status === "inactive";
  const state = campaignState(campaign);

  return (
    <div className="flex max-w-5xl flex-col gap-6">
      <PageHead title={campaign.title} sub={<Chip tone={state.tone}>{state.label}</Chip>}>
        <ButtonLink href={`/campaigns/${encodeURIComponent(campaign.id)}/edit`}>Edit</ButtonLink>
        <ButtonLink href={`/campaigns/new?from=${encodeURIComponent(campaign.id)}`} kind="primary">
          Run it again
        </ButtonLink>
      </PageHead>

      <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {campaign.media && campaign.option === "image" && (
          <div className="relative aspect-video w-full bg-slate-100">
            <Image src={campaign.media} alt="" fill sizes="(min-width: 1024px) 64rem, 100vw" className="object-contain" />
          </div>
        )}
        {campaign.media && campaign.option === "video" && (
          <video src={campaign.media} controls playsInline className="aspect-video w-full bg-black object-contain" />
        )}

        <div className="flex flex-col gap-4 p-6">
          <div>
            <p className="text-sm text-slate-500">
              {[campaign.category && humanizeCategory(campaign.category), campaign.locations.length
                ? campaign.locations.length > 3
                  ? `${campaign.locations.length} states`
                  : campaign.locations.join(", ")
                : null]
                .filter(Boolean)
                .join(" · ")}
            </p>
            {campaign.description && <p className="mt-3 whitespace-pre-line text-slate-600">{campaign.description}</p>}
          </div>

          {campaign.link && (
            <a
              href={campaign.link}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="truncate text-sm font-semibold text-purple-700 hover:text-purple-900"
            >
              {campaign.link}
            </a>
          )}
        </div>
      </article>

      {/*
        What the campaign has actually paid out and what is left to pay with. Rewards come from a share
        of the budget rather than all of it, so the budget on its own says nothing about how far the
        campaign has left to run.
      */}
      {money.metered ? (
        <section className="rounded-2xl border border-purple-200 bg-purple-50 p-6">
          <h2 className="text-sm font-extrabold uppercase tracking-widest text-purple-900">Budget spent</h2>

          <div className="mt-4 h-2 overflow-hidden rounded-full bg-purple-200">
            <div className="h-full rounded-full bg-purple-700" style={{ width: `${money.percent}%` }} />
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div>
              <p className="text-xs font-semibold text-purple-900/70">Spent</p>
              <p className="text-lg font-extrabold text-purple-900">{formatPrice(money.spent)}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-purple-900/70">Left to pay out</p>
              <p className={`text-lg font-extrabold ${money.remaining <= 0 ? "text-red-700" : "text-purple-900"}`}>
                {formatPrice(money.remaining)}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-purple-900/70">Used</p>
              <p className="text-lg font-extrabold text-purple-900">{Math.round(money.percent)}%</p>
            </div>
          </div>

          <p className="mt-4 text-xs text-purple-900/70">
            {campaign.planId && !running && !paused
              ? "This campaign has stopped. Money it didn’t use goes back to your monthly plan, or to your wallet if the plan has ended."
              : money.remaining <= 0
              ? "This campaign has paid out everything it had, so it has stopped being shown."
              : `Rewards are paid from ${formatPrice(money.cap)} of the ${formatPrice(campaign.budget)} budget; the rest covers the platform. ${formatPrice(campaign.reward)} a view${campaign.sharedReward > 0 ? `, ${formatPrice(campaign.sharedReward)} a shared view` : ""}.`}
          </p>
        </section>
      ) : (
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <p className="text-sm text-slate-600">This is a free campaign. It pays no rewards and has no budget.</p>
        </section>
      )}

      <section className="grid gap-3 sm:grid-cols-4">
        <Stat label="Views" value={campaign.views.toLocaleString("en-NG")} />
        <Stat label="Clicks" value={campaign.clicks.toLocaleString("en-NG")} />
        <Stat label="Shares" value={campaign.shares.toLocaleString("en-NG")} />
        <Stat label="Likes" value={campaign.likes.toLocaleString("en-NG")} />
      </section>

      {running && (
        <div>
          <StopCampaign id={campaign.id} />
        </div>
      )}
    </div>
  );
}
