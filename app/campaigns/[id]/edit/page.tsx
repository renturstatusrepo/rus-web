import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import CampaignForm from "@/components/campaigns/CampaignForm";
import { getAccount } from "@/lib/account";
import { type Format } from "@/lib/campaign-fields";
import { getCategories, getMyCampaign } from "@/lib/campaigns";

export const metadata: Metadata = { title: "Edit drop", robots: { index: false } };

type Params = Promise<{ id: string }>;

export default async function EditCampaignPage({ params }: { params: Params }) {
  const { id } = await params;
  const account = await getAccount();
  if (!account) redirect(`/marketplace/login?next=/campaigns/${encodeURIComponent(id)}/edit`);

  const [campaign, categories] = await Promise.all([getMyCampaign(id, account.id), getCategories()]);
  if (!campaign) notFound();

  return (
    <CampaignForm
      editing
      categories={categories}
      values={{
        id: campaign.id,
        title: campaign.title,
        description: campaign.description,
        type: campaign.type,
        option: campaign.option as Format,
        category: campaign.category ?? "",
        locations: campaign.locations,
        budget: campaign.budget,
        reward: campaign.reward,
        sharedReward: campaign.sharedReward,
        link: campaign.link ?? "",
        media: campaign.media,
      }}
    />
  );
}
