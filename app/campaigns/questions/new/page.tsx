import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import QuestionsForm from "@/components/campaigns/QuestionsForm";
import { PageHead } from "@/components/dashboard/ui";
import { getAccount } from "@/lib/account";
import { getMyCampaign } from "@/lib/campaigns";
import { getPlans } from "@/lib/creators";
import { getQuestionLimits } from "@/lib/questions";
import { getMyBusiness, registerBusinessPath } from "@/lib/seller";

export const metadata: Metadata = { title: "Ask questions", robots: { index: false } };

/** Starts blank, or with the questions of an earlier campaign (?from=). */
export default async function AskQuestionsPage({ searchParams }: { searchParams: Promise<{ from?: string | string[] }> }) {
  const [limits, account, business, { from }] = await Promise.all([getQuestionLimits(), getAccount(), getMyBusiness(), searchParams]);
  if (!limits) notFound();
  if (!business) redirect(registerBusinessPath("/campaigns/questions/new"));

  const [plans, earlier] = await Promise.all([getPlans(), typeof from === "string" && account ? getMyCampaign(from, account.id) : null]);
  const copy = earlier?.questions ? earlier : null;
  const plan = plans?.mine;

  return (
    <>
      <PageHead title="Ask questions" sub={`Ask up to ${limits.maxQuestions}. People answer in the RUS app, once each, and are paid for it.`} />
      <QuestionsForm
        limits={limits}
        wallet={account?.walletBalance ?? 0}
        plan={plan?.paysForAnswers ? { name: plan.name, balance: plan.balance } : null}
        start={{
          title: copy?.title ?? "",
          description: copy?.description ?? "",
          link: copy?.link ?? "",
          questions: copy?.questions ?? [],
          reward: Math.max(limits.minReward, copy?.reward ?? 0),
        }}
      />
    </>
  );
}
