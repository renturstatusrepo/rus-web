import type { Metadata } from "next";
import CampaignForm from "@/components/campaigns/CampaignForm";
import { getCategories } from "@/lib/campaigns";

export const metadata: Metadata = { title: "New drop", robots: { index: false } };

export default async function NewCampaignPage() {
  const categories = await getCategories();

  return (
    <CampaignForm
      categories={categories}
      values={{
        title: "",
        description: "",
        type: "sponsored",
        option: "image",
        category: "",
        locations: [],
        budget: "",
        reward: "",
        sharedReward: 0,
        link: "",
        media: null,
      }}
    />
  );
}
