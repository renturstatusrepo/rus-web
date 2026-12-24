import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import AdvertReview from "@/components/dashboard/AdvertReview";
import { BTN, Chip, Empty, Meter, PageHead, Panel, Thumb, type Tone } from "@/components/dashboard/ui";
import { PLAY_STORE_URL } from "@/components/landing/links";
import { creatorsEnabled, getBriefAdverts, getMyBriefs, getMyPlan, type AdvertStage, type CreatorAdvert } from "@/lib/creators";
import { dayLabel, plural } from "@/lib/dashboard";
import { formatPrice } from "@/lib/format";

export const metadata: Metadata = { title: "Creators", robots: { index: false } };

const STAGE: Record<AdvertStage, { label: string; tone: Tone; note?: string }> = {
  with_business: { label: "Your answer", tone: "pink" },
  changes: { label: "Changes asked", tone: "amber", note: "Waiting for the creator’s next version." },
  with_rus: { label: "RUS is checking", tone: "blue", note: "RUS checks this one before it goes live." },
  ready: { label: "Approved", tone: "blue", note: "It runs as soon as your plan has money for it." },
  live: { label: "Live", tone: "green" },
  paused: { label: "Paused", tone: "grey" },
  failed: { label: "Not allowed", tone: "red", note: "RUS stopped this one. The creator can send a new version." },
  declined: { label: "Turned down", tone: "grey" },
  withdrawn: { label: "Withdrawn", tone: "grey" },
};
const ORDER: AdvertStage[] = ["with_business", "live", "ready", "with_rus", "changes", "paused", "failed", "declined", "withdrawn"];

function Advert({ advert: a }: { advert: CreatorAdvert }) {
  const stage = STAGE[a.stage] ?? { label: a.stage, tone: "grey" as Tone };
  return (
    <li className="flex flex-col gap-3 rounded-[14px] border border-dash-line bg-white p-4">
      <div className="relative aspect-4/3 overflow-hidden rounded-[10px] bg-dash-side">
        {a.media && a.option === "video" && <video src={a.media} controls playsInline preload="metadata" className="size-full object-contain" />}
        {a.media && a.option === "image" && <Image src={a.media} alt="" fill sizes="320px" className="object-contain" />}
      </div>
      <div>
        <Chip tone={stage.tone}>{stage.label}</Chip>
      </div>
      <div className="flex items-center gap-2.5">
        <Thumb src={a.creator.photo} icon="users" className="size-10 !rounded-full" />
        <div className="min-w-0">
          <p className="truncate text-[15px] font-semibold">{a.creator.name}</p>
          <p className="text-[13px] text-dash-muted">{a.version > 1 ? `Version ${a.version}, ${dayLabel(a.updatedAt)}` : `Sent ${dayLabel(a.createdAt)}`}</p>
        </div>
      </div>
      {a.caption && <p className="text-sm leading-5 [overflow-wrap:anywhere]">{a.caption}</p>}
      {a.note && <p className="text-sm leading-5 text-dash-muted [overflow-wrap:anywhere]">“{a.note}”</p>}
      {a.comments.length > 0 && (
        <details className="text-sm">
          <summary className="cursor-pointer font-semibold text-dash-accent">{plural(a.comments.length, "comment")}</summary>
          <ul className="mt-2 space-y-2">
            {a.comments.map((c) => (
              <li key={c.id} className="[overflow-wrap:anywhere]">
                <strong className="font-semibold">{c.from}:</strong> {c.body}
              </li>
            ))}
          </ul>
        </details>
      )}
      {a.stage === "with_business" && <AdvertReview key={a.version} id={a.id} version={a.version} />}
      {stage.note && <p className="text-sm text-dash-muted">{stage.note}</p>}
      {a.spent !== null && (
        <p className="flex justify-between text-[15px] tabular-nums">
          <span>Used so far</span>
          <strong className="font-semibold">{formatPrice(a.spent)}</strong>
        </p>
      )}
    </li>
  );
}

export default async function CreatorsPage() {
  if (!(await creatorsEnabled())) notFound();
  const [briefs, plan] = await Promise.all([getMyBriefs(), getMyPlan()]);
  // Open briefs and any still waiting on an answer; closed, settled ones are history
  const current = briefs.filter((b) => b.open || b.waiting > 0);
  const withAdverts = await Promise.all(current.map(async (brief) => ({ brief, adverts: await getBriefAdverts(brief.id) })));

  return (
    <>
      <PageHead title="Creators" sub="Creators make the advert. They earn a share each time someone watches it.">
        <a href={PLAY_STORE_URL} target="_blank" rel="noopener noreferrer" className={BTN.primary}>
          New brief in the app
        </a>
      </PageHead>

      {plan && (
        <Panel className="flex flex-wrap items-center gap-x-10 gap-y-4">
          <div>
            <p className="text-base font-semibold">
              {plan.name} plan, {formatPrice(plan.monthly)} a month
            </p>
            {plan.renewsOn && <p className="text-sm text-dash-muted">Renews from your wallet on {dayLabel(plan.renewsOn, "long")}.</p>}
          </div>
          <div className="min-w-52 flex-1">
            <Meter percent={plan.monthly > 0 ? (plan.balance / plan.monthly) * 100 : 0} label={`${formatPrice(plan.balance)} left on your plan`} />
            <p className="mt-1.5 text-[13px] text-dash-muted">{formatPrice(plan.balance)} left to spend</p>
          </div>
        </Panel>
      )}

      {withAdverts.length === 0 && (
        <Empty title={briefs.length ? "No open briefs" : "No briefs yet"}>
          Say what your advert should show in the RUS app, and creators send you theirs. You answer them here. Briefs come with a monthly plan.
        </Empty>
      )}

      {withAdverts.map(({ brief, adverts }) => (
        <section key={brief.id} className="flex flex-col gap-4">
          <Panel className="flex flex-wrap items-start justify-between gap-x-10 gap-y-4">
            <div className="min-w-0 flex-1 basis-72">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-lg font-semibold">{brief.title}</h2>
                <Chip tone={brief.open ? "blue" : "grey"}>{!brief.open ? "Closed" : brief.mode === "single" ? "You pick one" : "Open to every creator"}</Chip>
              </div>
              <p className="mt-1.5 whitespace-pre-line text-[15px] leading-[22px] text-dash-muted">{brief.description}</p>
            </div>
            <dl className="flex gap-8">
              {[["Creator earns", `${Math.round(brief.creatorRate * 1000) / 10}%`], ["Adverts sent in", brief.adverts], ["Approved", brief.live]].map(([label, value]) => (
                <div key={label} className="flex flex-col-reverse justify-end">
                  <dd className="text-lg font-semibold tabular-nums">{value}</dd>
                  <dt className="text-[13px] text-dash-muted">{label}</dt>
                </div>
              ))}
            </dl>
          </Panel>
          {adverts.length === 0 ? (
            <p className="px-1 text-[15px] text-dash-muted">No adverts sent in yet.</p>
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[...adverts].sort((a, b) => ORDER.indexOf(a.stage) - ORDER.indexOf(b.stage)).map((a) => (
                <Advert key={a.id} advert={a} />
              ))}
            </ul>
          )}
        </section>
      ))}
    </>
  );
}
