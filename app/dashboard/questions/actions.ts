"use server";

import { redirect } from "next/navigation";
import { callApi, errorMessage, getToken } from "@/lib/account";

export type OpenedQuestions = {
  questions: { text: string; options: string[] }[];
  /** A page the business wants looked at first */
  link: string | null;
  /** Counted here, so a phone with the wrong time still waits the right number of seconds */
  secondsLeft: number;
};
type Result<T> = ({ ok: true } & T) | { ok: false; error: string };

const path = (id: string) => `/feedback/campaigns/${encodeURIComponent(String(id).slice(0, 60))}`;

async function requireToken(id: string) {
  const token = await getToken();
  if (!token) redirect(`/marketplace/login?next=${encodeURIComponent(`/dashboard/questions/${id}`)}`);
  return token;
}

/** Shows this person the questions. The API notes the time, and refuses answers sent before they could be read. */
export async function openQuestions(id: string): Promise<Result<OpenedQuestions>> {
  const res = await callApi(`${path(id)}/start`, { method: "POST", token: await requireToken(id) });
  const d = res.ok ? res.body?.data : null;
  if (!d || !Array.isArray(d.questions)) return { ok: false, error: errorMessage(res, "We couldn’t open the questions. Please try again.") };
  const ready = new Date(d.startedAt).getTime() + Number(d.minSeconds || 0) * 1000;
  return {
    ok: true,
    questions: d.questions.map((q: { text?: unknown; options?: unknown }) => ({ text: String(q.text ?? ""), options: Array.isArray(q.options) ? q.options.map(String) : [] })),
    link: d.option === "link" && /^https?:\/\//i.test(d.content ?? "") ? d.content : null,
    secondsLeft: Math.max(0, Math.ceil((ready - Date.now()) / 1000)) || 0,
  };
}

/** Sends the answers. What it pays is the API's say, once per person. */
export async function sendAnswers(id: string, answers: (number | string)[]): Promise<Result<{ paid: number }>> {
  const res = await callApi(`${path(id)}/answer`, { method: "POST", token: await requireToken(id), body: { answers } });
  // The first try may have gone through; the API won't pay for a second
  if (res.status >= 500) return { ok: false, error: "We didn’t hear back in time. Send them again: you can only be paid once, so nothing is lost." };
  if (!res.ok) return { ok: false, error: errorMessage(res, "We couldn’t send your answers. Please try again.") };
  return { ok: true, paid: Number(res.body?.data?.paid || 0) };
}
