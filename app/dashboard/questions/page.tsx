import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ButtonLink, Empty, Notice, PageHead, Thumb } from "@/components/dashboard/ui";
import { plural } from "@/lib/dashboard";
import { formatPrice } from "@/lib/format";
import { getOpenQuestions, getQuestionLimits } from "@/lib/questions";

export const metadata: Metadata = { title: "Answer questions", robots: { index: false } };

/** What this person can answer now. Their own questions and ones they've answered are left out by the API. */
export default async function QuestionsPage() {
  const [limits, open] = await Promise.all([getQuestionLimits(), getOpenQuestions()]);
  if (!limits) notFound();

  return (
    <>
      <PageHead title="Answer questions" sub="Businesses pay you to tell them what you think. You can answer each one once." />
      {!open ? (
        <Notice tone="bad">We couldn’t load the questions. Refresh the page to try again.</Notice>
      ) : open.length === 0 ? (
        <Empty title="Nothing to answer right now" action={<ButtonLink href="/drops">Watch adverts</ButtonLink>}>
          New questions appear here when a business asks them. You can also earn by watching adverts.
        </Empty>
      ) : (
        <ul className="divide-y divide-dash-line rounded-[14px] border border-dash-line bg-white">
          {open.map((q) => (
            <li key={q.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 p-4">
              <Thumb src={q.logo} icon="users" />
              <div className="min-w-0 flex-1 basis-48">
                <h2 className="break-words text-[15px] font-semibold leading-5">{q.title}</h2>
                <p className="text-sm text-dash-muted">{[q.business, plural(q.questions, "question")].filter(Boolean).join(" · ")}</p>
              </div>
              <ButtonLink href={`/dashboard/questions/${encodeURIComponent(q.id)}`} kind="primary" className="max-sm:w-full">
                Earn {formatPrice(q.reward)}
              </ButtonLink>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
