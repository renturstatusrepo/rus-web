import { ButtonLink, Chip, Meter, Notice, PageHead, Panel, PanelHead } from "@/components/dashboard/ui";
import type { CampaignSummary } from "@/lib/campaigns";
import { campaignState } from "@/lib/dashboard";
import { formatPrice } from "@/lib/format";
import { getAnswers } from "@/lib/questions";
import ReportAnswer from "./ReportAnswer";
import StopCampaign from "./StopCampaign";

function status(c: CampaignSummary): string {
  if (c.review === "pending") return "RUS is checking your questions. People can answer them once they are approved.";
  if (c.review === "rejected") return `RUS didn’t approve these questions. Your money is back in your ${c.planId ? "plan" : "wallet"}.`;
  if (c.status !== "ongoing") return "People can no longer answer.";
  return campaignState(c).live ? "People can answer now, on this website and in the RUS app." : "The budget is spent, so people can no longer answer.";
}

/** A campaign that asks questions, for the business that asked them. */
export default async function AnswersView({ campaign: c, started }: { campaign: CampaignSummary; started: boolean }) {
  const answers = await getAnswers(c.id);
  const state = campaignState(c);

  return (
    <div className="flex max-w-5xl flex-col gap-6">
      <PageHead title={c.title} sub={<Chip tone={state.tone}>{state.label}</Chip>}>
        <ButtonLink href={`/campaigns/questions/new?from=${encodeURIComponent(c.id)}`}>Ask again</ButtonLink>
      </PageHead>
      {started && <Notice tone="good">{c.review === "pending" ? "Sent. We’ll tell you when your questions are approved." : "Your questions are live."}</Notice>}

      <Panel>
        <p className="text-[15px]">{status(c)}</p>
        {answers && (
          <dl className="mt-4 grid gap-4 sm:grid-cols-3">
            {[
              ["People who answered", answers.answered.toLocaleString("en-NG")],
              ["Paid to them", formatPrice(answers.spent)],
              ["Cost of each, with RUS’s share", formatPrice(answers.costPerAnswer)],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-sm text-dash-muted">{label}</dt>
                <dd className="text-2xl font-bold tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        )}
      </Panel>

      {!answers && <Notice tone="bad">We couldn’t load the answers. Refresh the page to try again.</Notice>}
      {answers?.questions.map((q, i) => (
        <Panel key={i}>
          <PanelHead title={q.text} />
          {q.counts ? (
            <ul className="mt-4 space-y-4">
              {q.counts.map((o) => {
                const percent = answers.answered ? Math.round((o.count / answers.answered) * 100) : 0;
                return (
                  <li key={o.option}>
                    <p className="mb-1.5 flex justify-between gap-4 text-[15px]">
                      <span className="min-w-0 break-words">{o.option}</span>
                      <span className="shrink-0 font-semibold tabular-nums">
                        {o.count.toLocaleString("en-NG")} · {percent}%
                      </span>
                    </p>
                    <Meter percent={percent} label={`${percent}% chose ${o.option}`} />
                  </li>
                );
              })}
            </ul>
          ) : q.written.length === 0 ? (
            <p className="mt-2 text-[15px] text-dash-muted">No answers yet.</p>
          ) : (
            <ul className="mt-2 max-h-[32rem] divide-y divide-dash-line overflow-y-auto">
              {q.written.map((w) => (
                <li key={w.id} className="py-3">
                  <p className="break-words text-[15px] leading-[22px]">{w.text}</p>
                  {w.reported ? <p className="mt-1 text-sm text-dash-muted">Reported. RUS will check it.</p> : <ReportAnswer id={w.id} />}
                </li>
              ))}
            </ul>
          )}
        </Panel>
      ))}

      {c.status === "ongoing" && c.review !== "pending" && (
        <div className="space-y-2">
          <StopCampaign id={c.id} />
          <p className="text-sm text-dash-muted">Stopping doesn’t return what is left of its budget.</p>
        </div>
      )}
    </div>
  );
}
