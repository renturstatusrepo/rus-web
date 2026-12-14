import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { APP_STORE_URL, PLAY_STORE_URL } from "@/components/landing/links";
import { humanizeCategory } from "@/lib/marketplace";
import { getSharedCampaign, normalizeRefCode, trackReferral } from "@/lib/campaign";

type Params = Promise<{ id: string }>;
type SearchParams = Promise<{ ref?: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  const campaign = await getSharedCampaign(id);
  if (!campaign) return { title: "Campaign not found", robots: { index: false } };

  // Shared links are posted to chat apps and timelines, so the preview card is most of the page
  return {
    title: campaign.title,
    description: campaign.description?.slice(0, 160) || "A campaign on RUS",
    robots: { index: false },
    openGraph: {
      title: campaign.title,
      description: campaign.description?.slice(0, 160) || "A campaign on RUS",
      images: campaign.option === "image" && campaign.content ? [campaign.content] : undefined,
    },
  };
}

/**
 * Where a shared campaign link lands.
 *
 * Share links used to point at a host that served nothing, so every one of them 404'd: the sharer's
 * click was never counted and the view that pays them never happened. This page is that landing
 * place. It records the click and the view before rendering, so a sharer is paid even when the
 * visitor reads the page and leaves without installing anything.
 */
export default async function SharedCampaignPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  const { id } = await params;
  const { ref } = await searchParams;

  const campaign = await getSharedCampaign(id);
  if (!campaign) notFound();

  // After the campaign is known to exist, so a mistyped link cannot credit anyone
  const code = normalizeRefCode(ref);
  if (code) await trackReferral(code);

  const by = campaign.businessName || campaign.advertiser;

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-10">
      <article className="overflow-hidden rounded-3xl border border-slate-200 bg-white">
        {campaign.option === "image" && campaign.content && (
          <div className="relative aspect-square w-full bg-slate-100">
            <Image src={campaign.content} alt={campaign.title} fill sizes="(min-width: 640px) 42rem, 100vw" className="object-cover" />
          </div>
        )}

        {campaign.option === "video" && campaign.content && (
          <video src={campaign.content} controls playsInline className="aspect-square w-full bg-black object-contain" />
        )}

        <div className="flex flex-col gap-4 p-6">
          <div className="flex items-center gap-3">
            {campaign.advertiserPhoto ? (
              <Image
                src={campaign.advertiserPhoto}
                alt={by ?? "Advertiser"}
                width={40}
                height={40}
                className="size-10 rounded-full object-cover"
              />
            ) : (
              <div className="size-10 rounded-full bg-slate-200" />
            )}
            <div className="min-w-0">
              {by && <p className="truncate font-semibold text-slate-900">{by}</p>}
              {campaign.category && (
                <p className="text-xs text-slate-500">{humanizeCategory(campaign.category)}</p>
              )}
            </div>
          </div>

          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">{campaign.title}</h1>
            {campaign.description && (
              <p className="mt-2 whitespace-pre-line text-slate-600">{campaign.description}</p>
            )}
          </div>

          {campaign.option === "link" && campaign.content && (
            <a
              href={campaign.content}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="inline-flex items-center justify-center rounded-xl bg-purple-700 px-5 py-3 font-bold text-white hover:bg-purple-800"
            >
              Visit the link
            </a>
          )}

          <div className="rounded-2xl bg-purple-50 p-5">
            <p className="font-bold text-purple-900">Get paid to watch campaigns like this</p>
            <p className="mt-1 text-sm text-purple-900/70">
              RUS pays you for every advert you watch, and pays you again when someone watches one you shared.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <a
                href={APP_STORE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-xl bg-slate-900 px-5 py-3 text-sm font-bold text-white hover:bg-slate-800"
              >
                Download for iPhone
              </a>
              <a
                href={PLAY_STORE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-xl bg-slate-900 px-5 py-3 text-sm font-bold text-white hover:bg-slate-800"
              >
                Download for Android
              </a>
            </div>
          </div>

          <Link href="/marketplace" className="text-sm font-semibold text-purple-700 hover:text-purple-900">
            Browse the RUS Marketplace ›
          </Link>
        </div>
      </article>
    </main>
  );
}
