import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import BriefForm from "@/components/dashboard/BriefForm";
import { PageHead } from "@/components/dashboard/ui";
import { canPaySharers, creatorsEnabled, getCreatorRates, getMyBrief } from "@/lib/creators";

export const metadata: Metadata = { title: "Edit brief", robots: { index: false } };

export default async function EditBriefPage({ params }: { params: Promise<{ id: string }> }) {
  if (!(await creatorsEnabled())) notFound();
  const { id } = await params;
  const [brief, rates, sharers] = await Promise.all([getMyBrief(id), getCreatorRates(), canPaySharers()]);
  if (!brief) notFound();
  if (!brief.open) redirect("/marketplace/sell/briefs");
  const { termsFixed, title, description, avoid, mode, needsApproval, reward, sharedReward, creatorRate } = brief;

  return (
    <>
      <PageHead title="Edit brief" sub={sharers ? "New rewards apply to adverts already running too." : "Adverts already running stay as they are."} />
      <BriefForm brief={{ id: brief.id, title, description, avoid, mode, needsApproval, reward, sharedReward, creatorRate }} rates={rates} termsFixed={termsFixed} sharers={sharers} />
    </>
  );
}
