import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Notice, PageHead } from "@/components/dashboard/ui";
import CampaignForm from "@/components/campaigns/CampaignForm";
import { getAccount } from "@/lib/account";
import { FORMATS, MIN_BUDGET, MIN_REWARD, type Format } from "@/lib/campaign-fields";
import { getCategories, getMyCampaign } from "@/lib/campaigns";
import { formatPrice } from "@/lib/format";
import { getMyBusiness, registerBusinessPath } from "@/lib/seller";

export const metadata: Metadata = { title: "New campaign", robots: { index: false } };

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const isFormat = (v: unknown): v is Format => FORMATS.some((f) => f.value === v);

/**
 * Starts blank, from the budget calculator (?option=&budget=), or as a copy of an earlier campaign
 * (?from=). A copy brings the words and settings; the picture or video has to be chosen again.
 */
export default async function NewCampaignPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [categories, raw, account, business] = await Promise.all([getCategories(), searchParams, getAccount(), getMyBusiness()]);
  if (!business) {
    const query = new URLSearchParams(Object.entries(raw).flatMap(([k, v]) => (one(v) ? [[k, one(v)!]] : []))).toString();
    redirect(registerBusinessPath(`/campaigns/new${query ? `?${query}` : ""}`));
  }
  const from = one(raw.from);
  const copy = from && account ? await getMyCampaign(from, account.id) : null;
  if (copy?.questions) redirect(`/campaigns/questions/new?from=${encodeURIComponent(copy.id)}`);

  const wanted = one(raw.option);
  const option: Format = isFormat(copy?.option) ? copy.option : isFormat(wanted) ? wanted : "image";
  const budget = Math.floor(Number(one(raw.budget)));

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <PageHead title="New campaign" sub={`People are paid from your budget to watch it. You have ${formatPrice(account?.walletBalance ?? 0)} in your wallet.`} />
      {copy && copy.option !== "link" && (
        <Notice tone="good">
          We copied “{copy.title}”. Choose its {copy.option === "video" ? "video" : "photo"} again and set a budget.
        </Notice>
      )}
      <CampaignForm
        categories={categories}
        values={{
          title: copy?.title ?? "",
          description: copy?.description ?? "",
          type: copy?.type === "free" ? "free" : "sponsored",
          option,
          category: copy?.category ?? "",
          locations: copy?.locations ?? [],
          budget: budget >= MIN_BUDGET ? budget : copy && copy.budget >= MIN_BUDGET ? copy.budget : "",
          reward: copy && copy.reward > 0 ? copy.reward : wanted ? MIN_REWARD[option] : "",
          sharedReward: copy?.sharedReward ?? 0,
          link: copy?.link ?? "",
          media: null,
        }}
      />
    </div>
  );
}
