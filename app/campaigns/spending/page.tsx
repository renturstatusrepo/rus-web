import type { Metadata } from "next";
import { ButtonLink, Chip, Empty, Meter, Notice, PageHead, Panel, PanelHead } from "@/components/dashboard/ui";
import { getPlanSpending, type PlanSpending, type SpendingSplit } from "@/lib/creators";
import { dayLabel, plural } from "@/lib/dashboard";
import { formatPrice } from "@/lib/format";

export const metadata: Metadata = { title: "Where your money went", robots: { index: false } };

const PAID_TO: [keyof SpendingSplit, string, string][] = [
  ["viewers", "People who watched", "viewers"],
  ["sharers", "People who shared", "sharers"],
  ["creators", "Creators", "the creator"],
  ["answers", "People who answered questions", "people who answered"],
  ["rus", "RUS (30%)", "RUS"],
];

function Line({ label, amount, of, note }: { label: string; amount: number; of: number; note?: string }) {
  return (
    <li>
      <p className="mb-1.5 flex justify-between gap-4 text-[15px]">
        <span>{label}</span>
        <strong className="font-semibold tabular-nums">{formatPrice(amount)}</strong>
      </p>
      <Meter percent={of > 0 ? (amount / of) * 100 : 0} label={`${label}: ${formatPrice(amount)} of ${formatPrice(of)}`} />
      {note && <p className="mt-1.5 text-[13px] text-dash-muted">{note}</p>}
    </li>
  );
}

function Spent({ item: c }: { item: PlanSpending["campaigns"][number] }) {
  const paid = PAID_TO.filter(([key]) => c.split[key] >= 0.5).map(([key, , to]) => `${formatPrice(c.split[key])} to ${to}`);
  return (
    <li className="flex items-start justify-between gap-4 py-4">
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-2">
          <span className="text-[15px] font-semibold [overflow-wrap:anywhere]">{c.title}</span>
          <Chip tone={c.live ? "green" : "grey"}>{c.live ? "Running" : c.stopped ? "Stopped" : "Paused"}</Chip>
        </p>
        <p className="mt-1 text-[13px] text-dash-muted">
          {[c.creator && `by ${c.creator}`, plural(c.count, c.kind === "questions" ? "answer" : "view")].filter(Boolean).join(" · ")}
        </p>
        {paid.length > 0 && <p className="mt-0.5 text-[13px] text-dash-muted">{paid.join(", ")}</p>}
      </div>
      <strong className="shrink-0 text-[15px] font-semibold tabular-nums">{formatPrice(c.used)}</strong>
    </li>
  );
}

/** Where a monthly plan's money went: what is used, waiting and left, who was paid, and each advert's part. */
export default async function SpendingPage() {
  const spending = await getPlanSpending();
  const head = (sub?: string) => (
    <PageHead title="Where your money went" sub={sub}>
      <ButtonLink href="/campaigns">Campaigns</ButtonLink>
    </PageHead>
  );

  if (!spending)
    return (
      <>
        {head()}
        <Notice tone="bad">We couldn’t add up your spending. Please try again in a moment.</Notice>
      </>
    );
  if (spending === "none")
    return (
      <>
        {head()}
        <Empty title="No monthly plan yet">When you have a monthly plan, you’ll see here what its money was spent on.</Empty>
      </>
    );

  const s = spending;
  return (
    <>
      {head(`${s.planName} plan${s.ended ? ", ended" : ""}. You’ve put in ${formatPrice(s.putIn)} since ${dayLabel(s.since, "long")}, and ${formatPrice(s.used)} has been used.`)}

      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Panel>
          <PanelHead title="Where it is now" />
          <ul className="mt-4 flex flex-col gap-5">
            <Line label="Used" amount={s.used} of={s.putIn} />
            {s.waiting > 0 && <Line label="Waiting in your adverts" amount={s.waiting} of={s.putIn} note="Set aside for adverts that can still run. Nobody has been paid it yet." />}
            {s.leftInStopped > 0 && <Line label="Left in stopped adverts" amount={s.leftInStopped} of={s.putIn} note="Set aside for adverts that stopped before using it. It goes back to you automatically." />}
            {s.refunded > 0 && <Line label="Returned to your wallet" amount={s.refunded} of={s.putIn} />}
            {!s.ended && <Line label="Left on your plan" amount={s.left} of={s.putIn} />}
          </ul>
        </Panel>

        <Panel>
          <PanelHead title="Who was paid" />
          {s.used > 0 ? (
            <ul className="mt-4 flex flex-col gap-5">
              {PAID_TO.filter(([key]) => s.split[key] > 0).map(([key, label]) => (
                <Line key={key} label={label} amount={s.split[key]} of={s.used} />
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-[15px] text-dash-muted">Nobody yet. People are paid as they watch, share or answer.</p>
          )}
        </Panel>
      </div>

      <Panel>
        <PanelHead title="What it was spent on" />
        {s.campaigns.length === 0 ? (
          <p className="mt-2 text-[15px] text-dash-muted">Nothing yet. Your adverts, campaigns and questions show here once your plan pays for them.</p>
        ) : (
          <ul className="mt-1 divide-y divide-dash-line">
            {s.campaigns.map((c) => (
              <Spent key={c.id} item={c} />
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}
