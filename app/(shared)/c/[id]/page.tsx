import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { after } from "next/server";
import OpenApp from "@/components/shared/OpenApp";
import ReportOpen from "@/components/shared/ReportOpen";
import { By, Media, missingMetadata, sharedMetadata } from "@/components/shared/SharedView";
import { appUrl } from "@/lib/app-link";
import { getSharedCampaign, normalizeRefCode, openReportUrl, trackVisit } from "@/lib/campaign";
import { formatPrice } from "@/lib/format";

type Params = Promise<{ id: string }>;
type SearchParams = Promise<{ ref?: string | string[] }>;

export async function generateMetadata({ params, searchParams }: { params: Params; searchParams: SearchParams }): Promise<Metadata> {
  const [{ id }, { ref }] = await Promise.all([params, searchParams]);
  const campaign = await getSharedCampaign(decodeURIComponent(id));
  if (!campaign) return missingMetadata;

  // Shared links are posted to chat apps and timelines, so the preview card is most of the page
  const code = normalizeRefCode(ref);
  const path = `/c/${encodeURIComponent(campaign.id)}`;
  return {
    ...sharedMetadata({
      title: campaign.by ? `${campaign.title} - ${campaign.by.name}` : campaign.title,
      description: campaign.description || "A campaign on RUS",
      path,
      appPath: code ? `${path}?ref=${encodeURIComponent(code)}` : path,
      image: campaign.image,
    }),
    robots: { index: false },
  };
}

/**
 * Where a shared campaign link lands. ?ref= is the sharer's code: it is counted here, reported from the
 * visitor's browser, and carried on into the app or the paid drop, so the sharer is credited either way.
 */
export default async function SharedCampaignPage({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const [{ id }, { ref }] = await Promise.all([params, searchParams]);
  const campaign = await getSharedCampaign(decodeURIComponent(id));
  if (!campaign) notFound();

  const code = normalizeRefCode(ref);
  // Once the page is sent, so counting never keeps the visitor waiting
  after(() => trackVisit(campaign.id, code));

  const cid = encodeURIComponent(campaign.id);
  const earnHref = campaign.asksQuestions ? `/dashboard/questions/${cid}` : `/drops/${cid}${code ? `?via=${encodeURIComponent(code)}` : ""}`;
  const verb = campaign.asksQuestions ? "Answer" : "Watch";

  return (
    <article className="overflow-hidden rounded-3xl border border-slate-200 bg-white">
      {code && <ReportOpen url={openReportUrl(code)} />}
      <Media image={campaign.image} video={campaign.video} title={campaign.title} />
      <div className="flex flex-col gap-5 p-6">
        {campaign.by && <By by={campaign.by} />}
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">{campaign.title}</h1>
          {campaign.description && <p className="mt-2 whitespace-pre-line break-words text-slate-600">{campaign.description}</p>}
        </div>
        {campaign.running ? (
          <Link
            href={earnHref}
            className="rounded-xl border border-purple-700 px-6 py-4 text-center font-bold text-purple-700 hover:bg-purple-50"
          >
            {campaign.reward > 0 ? `${verb} here and earn ${formatPrice(campaign.reward)}` : `${verb} here`}
          </Link>
        ) : (
          <p className="rounded-xl bg-slate-100 px-5 py-4 text-sm font-semibold text-slate-700">This campaign has ended, so it no longer pays.</p>
        )}
        <OpenApp href={appUrl(`c/${cid}`, { ref: code })} note="RUS pays you to watch adverts, and again when someone watches one you shared." />
      </div>
    </article>
  );
}
