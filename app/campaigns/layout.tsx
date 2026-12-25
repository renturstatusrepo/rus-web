import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Shell from "@/components/dashboard/Shell";
import { getAccount } from "@/lib/account";

export const metadata: Metadata = { title: { default: "Campaigns | RUS", template: "%s | RUS" } };

/**
 * An advertiser's own campaigns, inside the dashboard. Signed in only: what a campaign has
 * spent and what is left of its budget is the advertiser's business and nobody else's.
 */
export default async function CampaignsLayout({ children }: { children: React.ReactNode }) {
  const account = await getAccount();
  if (!account) redirect("/marketplace/login?next=/campaigns");
  return <Shell account={account}>{children}</Shell>;
}
