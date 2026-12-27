import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TurnOnViews } from "@/components/dashboard/BriefButtons";
import BriefForm from "@/components/dashboard/BriefForm";
import StartPlan from "@/components/dashboard/StartPlan";
import { PageHead, Panel, PanelHead } from "@/components/dashboard/ui";
import { getAccount } from "@/lib/account";
import { canPaySharers, creatorsEnabled, getCreatorRates, getPlans } from "@/lib/creators";
import { formatPrice } from "@/lib/format";

export const metadata: Metadata = { title: "New brief", robots: { index: false } };

export default async function NewBriefPage() {
  if (!(await creatorsEnabled())) notFound();
  const [plans, rates, account, sharers] = await Promise.all([getPlans(), getCreatorRates(), getAccount(), canPaySharers()]);
  const plan = plans?.mine;

  if (plan?.paysForViews) {
    return (
      <>
        <PageHead title="New brief" sub={`Adverts are paid from your ${plan.name} plan, which has ${formatPrice(plan.balance)} left.`} />
        <BriefForm
          brief={{ title: "", description: "", avoid: "", mode: "open", needsApproval: true, reward: 25, sharedReward: 0, creatorRate: rates.includes(0.1) ? 0.1 : rates[0] }}
          rates={rates}
          sharers={sharers}
        />
      </>
    );
  }

  return (
    <>
      <PageHead title="New brief" sub={plan ? undefined : "First, start the monthly plan that pays for your adverts."} />
      <Panel className="max-w-3xl">
        {plan ? (
          <div className="flex flex-col items-start gap-4">
            <p className="text-[15px]">Your {plan.name} plan is set to pay for feedback only. Briefs need it to pay for views too.</p>
            <TurnOnViews />
          </div>
        ) : !plans ? (
          <p className="text-[15px] text-dash-muted">We couldn’t load the plans. Refresh the page to try again.</p>
        ) : !plans.enabled ? (
          <p className="text-[15px] text-dash-muted">Monthly plans aren’t available right now, so new briefs can’t be opened.</p>
        ) : (
          <>
            <PanelHead title="Choose a plan" />
            <p className="mt-1.5 text-[15px] leading-[22px] text-dash-muted">
              All of it is spent on your adverts: 70% goes to viewers and creators, and RUS keeps 30%. Unused money carries over. End the plan at any time and what is left goes back to your wallet.
            </p>
            <StartPlan offers={plans.offers} balance={account?.walletBalance ?? 0} />
          </>
        )}
      </Panel>
    </>
  );
}
