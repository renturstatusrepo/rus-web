// Asking people questions and paying for each set of answers. Server-only reads for both sides.
import "server-only";
import { cache } from "react";
import { callApi, getToken } from "@/lib/account";
import { assetUrl } from "@/lib/marketplace";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Raw = any;

export type QuestionLimits = { minReward: number; maxQuestions: number; maxOptions: number };
export type QuestionResult = {
  text: string;
  /** How many picked each choice; null for a written question */
  counts: { option: string; count: number }[] | null;
  written: { id: string; text: string; reported: boolean }[];
};
export type Answers = { answered: number; costPerAnswer: number; spent: number; questions: QuestionResult[] };

/** The limits on asking questions, or null while the feature is switched off. */
export const getQuestionLimits = cache(async (): Promise<QuestionLimits | null> => {
  const token = await getToken();
  const res = token ? await callApi("/feedback/config", { token }) : null;
  const d: Raw = res?.ok ? res.body?.data : null;
  if (d?.enabled !== true) return null;
  return { minReward: Number(d.minReward) || 50, maxQuestions: Number(d.maxQuestions) || 3, maxOptions: Number(d.maxOptions) || 5 };
});

/** What people answered, added up. Null when it couldn't be read. */
export async function getAnswers(campaignId: string): Promise<Answers | null> {
  const res = await callApi(`/feedback/campaigns/${encodeURIComponent(campaignId)}/results`, { token: await getToken() });
  const d: Raw = res.ok ? res.body?.data : null;
  if (!d) return null;
  return {
    answered: Number(d.answered || 0),
    costPerAnswer: Number(d.costPerAnswer || 0),
    spent: Number(d.spent || 0),
    questions: (Array.isArray(d.questions) ? d.questions : []).map((q: Raw) => ({
      text: String(q.text ?? ""),
      counts: Array.isArray(q.counts) ? q.counts.map((c: Raw) => ({ option: String(c.option), count: Number(c.count || 0) })) : null,
      written: (Array.isArray(q.written) ? q.written : []).map((w: Raw) => ({ id: String(w.answerId), text: String(w.text ?? ""), reported: w.reported === true })),
    })),
  };
}

/** Questions this person can still answer and be paid for. */
export type OpenQuestions = {
  id: string;
  title: string;
  description: string;
  reward: number;
  questions: number;
  business: string | null;
  logo: string | null;
};

/** Newest first. Null when they couldn't be read. */
export const getOpenQuestions = cache(async (): Promise<OpenQuestions[] | null> => {
  const token = await getToken();
  const res = token ? await callApi("/feedback/open", { token }) : null;
  if (!res?.ok || !Array.isArray(res.body?.data)) return null;
  return res.body.data.map((c: Raw) => ({
    id: String(c.id),
    title: c.title ?? "Questions",
    description: c.description ?? "",
    reward: Number(c.reward || 0),
    questions: Number(c.questions || 0),
    business: c.business?.name ?? null,
    logo: assetUrl(c.business?.logo),
  }));
});
