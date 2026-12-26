"use client";

import { useRef, useState, useTransition } from "react";
import { askQuestions, type Question } from "@/app/campaigns/questions/actions";
import { BTN, ButtonLink, FIELD, Notice, Panel } from "@/components/dashboard/ui";
import { MIN_BUDGET } from "@/lib/campaign-fields";
import { formatPrice } from "@/lib/format";
import type { QuestionLimits } from "@/lib/questions";

type Draft = { key: number; text: string; written: boolean; options: string[] };
type Start = { title: string; description: string; link: string; questions: Question[]; reward: number };

const PILL =
  "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-[10px] border border-[#c9cee0] bg-white px-4 text-[15px] font-semibold has-checked:border-dash-accent has-checked:bg-dash-tint";
const SMALL = "min-h-11 text-sm font-semibold text-dash-accent underline underline-offset-2 hover:text-dash-accent-dark";

/** In whole percent first, so 70% of a budget never lands a hair under the last answer it covers. */
const answersFor = (money: number, reward: number) => (reward > 0 ? Math.floor(Math.round(money * 70) / 100 / reward) : 0);
const count = (n: number) => `${n.toLocaleString("en-NG")} ${n === 1 ? "person’s" : "people’s"} answers`;

export default function QuestionsForm({ limits, wallet, plan, start }: {
  limits: QuestionLimits;
  wallet: number;
  /** The running monthly plan, when it can pay for answers */
  plan: { name: string; balance: number } | null;
  start: Start;
}) {
  const nextKey = useRef(1000);
  const blank = (): Draft => ({ key: nextKey.current++, text: "", written: false, options: ["", ""] });
  const [title, setTitle] = useState(start.title);
  const [description, setDescription] = useState(start.description);
  const [link, setLink] = useState(start.link);
  const [questions, setQuestions] = useState<Draft[]>(() =>
    start.questions.length
      ? start.questions.map((q, i) => ({ key: i, text: q.text, written: q.options.length === 0, options: q.options.length ? q.options : ["", ""] }))
      : [{ key: 0, text: "", written: false, options: ["", ""] }],
  );
  const [reward, setReward] = useState(String(start.reward));
  const [budget, setBudget] = useState("10000");
  const [fromPlan, setFromPlan] = useState(Boolean(plan));
  const [error, setError] = useState("");
  const [pending, run] = useTransition();

  const change = (key: number, part: Partial<Draft>) => setQuestions((list) => list.map((q) => (q.key === key ? { ...q, ...part } : q)));
  const each = Math.round(Number(reward)) || 0;
  const amount = Math.round(Number(budget)) || 0;
  const usingPlan = Boolean(plan) && fromPlan;
  const answers = answersFor(usingPlan ? plan!.balance : amount, each);
  const short = usingPlan ? 0 : amount - wallet;

  return (
    <form
      className="flex max-w-3xl flex-col gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        if (answers < 1) return setError(usingPlan ? "Your plan doesn’t have enough left for one person’s answers." : "This budget doesn’t cover one person’s answers.");
        run(async () => {
          setError("");
          const res = await askQuestions({
            title,
            description,
            link,
            questions: questions.map((q) => ({ text: q.text, options: q.written ? [] : q.options })),
            reward: each,
            budget: amount,
            fromPlan: usingPlan,
          });
          if (res && !res.ok) setError(res.error);
        });
      }}
    >
      <Panel className="space-y-6">
        <label className="block text-sm font-semibold">
          Name
          <input required maxLength={80} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Try our delivery app" className={FIELD} />
        </label>
        <label className="block text-sm font-semibold">
          What your business or idea is
          <textarea required maxLength={400} rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className={`${FIELD} py-2.5`} />
        </label>
        <label className="block text-sm font-semibold">
          Link to look at first <span className="font-normal text-dash-muted">(optional)</span>
          <input type="url" maxLength={500} value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://" className={FIELD} />
        </label>
      </Panel>

      {questions.map((q, i) => (
        <Panel key={q.key}>
          <fieldset>
            <legend className="float-left text-lg font-semibold leading-[44px]">Question {i + 1}</legend>
            {questions.length > 1 && (
              <button type="button" aria-label={`Remove question ${i + 1}`} onClick={() => setQuestions((list) => list.filter((x) => x.key !== q.key))} className={`${SMALL} float-right`}>
                Remove
              </button>
            )}
            <div className="clear-both space-y-4">
              <input
                required
                maxLength={200}
                aria-label={`Question ${i + 1}`}
                value={q.text}
                onChange={(e) => change(q.key, { text: e.target.value })}
                placeholder="Would you use this every week?"
                className={FIELD}
              />
              <div role="radiogroup" aria-label={`How people answer question ${i + 1}`} className="flex flex-wrap gap-2.5">
                {([["Pick a choice", false], ["Write an answer", true]] as const).map(([label, written]) => (
                  <label key={label} className={PILL}>
                    <input type="radio" name={`kind-${q.key}`} checked={q.written === written} onChange={() => change(q.key, { written })} className="size-4 accent-dash-accent" />
                    {label}
                  </label>
                ))}
              </div>
              {!q.written && (
                <div>
                  <ul className="space-y-2">
                    {q.options.map((option, k) => (
                      <li key={k} className="flex items-center gap-3">
                        <input
                          required
                          maxLength={80}
                          aria-label={`Question ${i + 1}, choice ${k + 1}`}
                          value={option}
                          onChange={(e) => change(q.key, { options: q.options.map((o, m) => (m === k ? e.target.value : o)) })}
                          placeholder={["Yes", "No"][k] ?? `Choice ${k + 1}`}
                          className={`${FIELD} !mt-0`}
                        />
                        {q.options.length > 2 && (
                          <button type="button" aria-label={`Remove choice ${k + 1} from question ${i + 1}`} onClick={() => change(q.key, { options: q.options.filter((_, m) => m !== k) })} className={SMALL}>
                            Remove
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                  {q.options.length < limits.maxOptions && (
                    <button type="button" onClick={() => change(q.key, { options: [...q.options, ""] })} className={`${SMALL} mt-1`}>
                      Add a choice
                    </button>
                  )}
                </div>
              )}
            </div>
          </fieldset>
        </Panel>
      ))}
      {questions.length < limits.maxQuestions && (
        <button type="button" onClick={() => setQuestions((list) => [...list, blank()])} className={`${BTN.plain} self-start`}>
          Add a question
        </button>
      )}

      <Panel className="space-y-6">
        <label className="block text-sm font-semibold">
          Paid to each person who answers (₦)
          <input type="number" inputMode="numeric" required min={limits.minReward} max={100000} step={1} value={reward} onChange={(e) => setReward(e.target.value)} className={`${FIELD} block sm:max-w-60`} />
          <span className="mt-1.5 block font-normal text-dash-muted">At least {formatPrice(limits.minReward)}, for all your questions together.</span>
        </label>
        {plan && (
          <fieldset>
            <legend className="text-sm font-semibold">Pay from</legend>
            <div className="mt-1.5 flex flex-wrap gap-2.5">
              {([[`${plan.name} plan, ${formatPrice(plan.balance)} left`, true], [`Wallet, ${formatPrice(wallet)}`, false]] as const).map(([label, value]) => (
                <label key={label} className={PILL}>
                  <input type="radio" name="pay" checked={fromPlan === value} onChange={() => setFromPlan(value)} className="size-4 accent-dash-accent" />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
        )}
        {!usingPlan && (
          <label className="block text-sm font-semibold">
            Budget (₦)
            <input type="number" inputMode="numeric" required min={MIN_BUDGET} step={1} value={budget} onChange={(e) => setBudget(e.target.value)} className={`${FIELD} block sm:max-w-60`} />
          </label>
        )}
        <p aria-live="polite" className="text-[15px] leading-[22px]">
          {usingPlan
            ? `What is left on your plan pays for about ${count(answers)}. Money moves from it a little at a time as answers come in.`
            : `${formatPrice(amount)} pays for ${count(answers)}. 70% goes to them and RUS keeps 30%. It leaves your wallet now.`}
        </p>
        <p className="text-sm leading-5 text-dash-muted">RUS checks your first questions before people see them. If they aren’t approved, you get all your money back.</p>

        {error && <Notice tone="bad">{error}</Notice>}
        {short > 0 ? (
          <div className="space-y-3">
            <p className="text-[15px]">
              You have {formatPrice(wallet)} in your wallet. Add {formatPrice(short)} more, or lower the budget.
            </p>
            <ButtonLink href="/dashboard/wallet#add-money" kind="primary">
              Add money
            </ButtonLink>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2.5">
            <button type="submit" disabled={pending} className={BTN.primary}>
              {pending ? "Starting…" : usingPlan ? "Start asking" : `Pay ${formatPrice(amount)} and start`}
            </button>
            <ButtonLink href="/campaigns">Cancel</ButtonLink>
          </div>
        )}
      </Panel>
    </form>
  );
}
