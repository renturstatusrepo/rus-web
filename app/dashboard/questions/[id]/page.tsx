import type { Metadata } from "next";
import AnswerForm from "@/components/dashboard/AnswerForm";
import { ButtonLink, Empty, Notice, PageHead } from "@/components/dashboard/ui";
import { getOpenQuestions } from "@/lib/questions";

export const metadata: Metadata = { title: "Answer questions", robots: { index: false } };

export default async function AnswerPage({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, open] = await Promise.all([params, getOpenQuestions()]);
  const ask = open?.find((q) => q.id === id);
  const more = <ButtonLink href="/dashboard/questions">See other questions</ButtonLink>;

  if (!open) return <Notice tone="bad">We couldn’t load these questions. Refresh the page to try again.</Notice>;
  if (!ask) {
    return (
      <Empty title="You can’t answer these questions" action={more}>
        You may have answered them already, or they have closed. You also can’t answer questions you asked yourself.
      </Empty>
    );
  }
  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <PageHead title={ask.title} sub={ask.business ?? undefined} />
      <AnswerForm id={ask.id} description={ask.description} count={ask.questions} reward={ask.reward} />
    </div>
  );
}
