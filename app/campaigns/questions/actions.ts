"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { callApi, errorMessage, getAccount, getToken } from "@/lib/account";
import { MIN_BUDGET } from "@/lib/campaign-fields";
import { getPlans } from "@/lib/creators";
import { formatPrice } from "@/lib/format";
import { getMyBusiness, registerBusinessPath } from "@/lib/seller";

export type Question = { text: string; options: string[] };
export type QuestionsInput = {
  title: string;
  description: string;
  link: string;
  questions: Question[];
  reward: number;
  /** Naira from the wallet; ignored when the monthly plan pays */
  budget: number;
  fromPlan: boolean;
};
export type QuestionsResult = { ok: true } | { ok: false; error: string };

const fail = (error: string): QuestionsResult => ({ ok: false, error });
const words = (value: unknown, max: number) => (typeof value === "string" ? value.trim().slice(0, max) : "");

/** Starts a campaign that pays for answers. The API checks the questions, the reward and the money. */
export async function askQuestions(input: QuestionsInput): Promise<QuestionsResult> {
  const token = await getToken();
  const account = token ? await getAccount() : null;
  if (!token || !account) redirect("/marketplace/login?next=/campaigns/questions/new");
  const business = await getMyBusiness();
  if (!business) redirect(registerBusinessPath("/campaigns/questions/new"));

  const title = words(input?.title, 80);
  const description = words(input?.description, 400);
  const link = words(input?.link, 500);
  const reward = Math.round(Number(input?.reward));
  const budget = Math.round(Number(input?.budget));
  if (!title) return fail("Give your questions a name.");
  if (!description) return fail("Say what your business or idea is.");
  if (link && !/^https?:\/\/\S+\.\S+$/i.test(link)) return fail("Enter the full link, starting with https://");
  if (!(reward > 0)) return fail("Enter what each person is paid.");

  const plan = input.fromPlan ? (await getPlans())?.mine : null;
  if (input.fromPlan && !plan) return fail("Your plan isn’t running any more. Refresh the page and pay from your wallet.");
  if (!plan && !(budget >= MIN_BUDGET)) return fail(`The smallest budget is ${formatPrice(MIN_BUDGET)}.`);

  const res = await callApi("/campaign/create", {
    method: "POST",
    token,
    body: {
      goal: "feedback",
      type: "sponsored",
      option: "link",
      title,
      description,
      ...(link && { content: link }),
      questions: (Array.isArray(input.questions) ? input.questions : []).map((q) => ({ text: q?.text, options: q?.options })),
      reward,
      ...(plan ? { planId: plan.id } : { budget }),
      userId: account.id,
      businessId: business.id,
    },
  });
  revalidatePath("/dashboard", "layout");
  revalidatePath("/campaigns", "layout");
  // No answer is not a refusal: a second try could pay for the same questions twice
  if (res.status >= 500) return fail("We didn’t hear back in time. Check your campaigns before you try again.");
  if (!res.ok) return fail(errorMessage(res, "We couldn’t start your questions. Please try again."));
  const id = res.body?.data?.id;
  redirect(id ? `/campaigns/${encodeURIComponent(id)}?started=1` : "/campaigns");
}

/** Flags a written answer as junk. RUS decides; the owner of the campaign can only ask. */
export async function reportAnswer(answerId: string): Promise<QuestionsResult> {
  const token = await getToken();
  if (!token) return fail("Sign in again to report this answer.");
  const res = await callApi(`/feedback/answers/${encodeURIComponent(words(answerId, 60))}/report`, { method: "POST", token });
  if (!res.ok) return fail(errorMessage(res, "We couldn’t report that answer. Please try again."));
  revalidatePath("/campaigns", "layout");
  return { ok: true };
}
