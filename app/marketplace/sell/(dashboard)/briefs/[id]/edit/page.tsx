import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import BriefForm from "@/components/dashboard/BriefForm";
import { PageHead } from "@/components/dashboard/ui";
import { creatorsEnabled, getCreatorRates, getMyBrief } from "@/lib/creators";

export const metadata: Metadata = { title: "Edit brief", robots: { index: false } };

export default async function EditBriefPage({ params }: { params: Promise<{ id: string }> }) {
  if (!(await creatorsEnabled())) notFound();
  const { id } = await params;
  const [brief, rates] = await Promise.all([getMyBrief(id), getCreatorRates()]);
  if (!brief) notFound();
  if (!brief.open) redirect("/marketplace/sell/briefs");
  const { termsFixed, title, description, avoid, mode, needsApproval, reward, creatorRate } = brief;

  return (
    <>
      <PageHead title="Edit brief" sub="Adverts already running stay as they are." />
      <BriefForm brief={{ id: brief.id, title, description, avoid, mode, needsApproval, reward, creatorRate }} rates={rates} termsFixed={termsFixed} />
    </>
  );
}
