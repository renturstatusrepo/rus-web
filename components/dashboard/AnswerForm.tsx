"use client";

import { useEffect, useState, useTransition } from "react";
import { openQuestions, sendAnswers, type OpenedQuestions } from "@/app/dashboard/questions/actions";
import { plural } from "@/lib/dashboard";
import { formatPrice } from "@/lib/format";
import { BTN, ButtonLink, FIELD, Notice, Panel } from "./ui";

const CHOICE = "flex min-h-12 cursor-pointer items-center gap-3 rounded-[10px] border border-[#c9cee0] px-4 py-2.5 text-[15px] has-checked:border-dash-accent has-checked:bg-dash-tint has-checked:font-semibold";

export default function AnswerForm({ id, description, count, reward }: { id: string; description: string; count: number; reward: number }) {
  const [opened, setOpened] = useState<OpenedQuestions | null>(null);
  const [answers, setAnswers] = useState<(number | string)[]>([]);
  const [readyAt, setReadyAt] = useState(0);
  const [wait, setWait] = useState(0);
  const [paid, setPaid] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [pending, run] = useTransition();

  // Read from the clock, so a tab left in the background doesn't stretch the wait
  useEffect(() => {
    if (!readyAt) return;
    const timer = setInterval(() => {
      const left = Math.max(0, Math.ceil((readyAt - Date.now()) / 1000));
      setWait(left);
      if (left === 0) clearInterval(timer);
    }, 250);
    return () => clearInterval(timer);
  }, [readyAt]);

  const open = () =>
    run(async () => {
      setError("");
      const res = await openQuestions(id);
      if (!res.ok) return setError(res.error);
      setAnswers(res.questions.map((q) => (q.options.length ? -1 : "")));
      setWait(res.secondsLeft);
      setReadyAt(Date.now() + res.secondsLeft * 1000);
      setOpened(res);
    });
  const set = (i: number, value: number | string) => setAnswers((list) => list.map((a, k) => (k === i ? value : a)));

  if (paid !== null) {
    return (
      <Panel className="space-y-4">
        <div role="status">
          <p className="text-lg font-semibold">Thank you. You earned {formatPrice(paid)}.</p>
          <p className="mt-1 text-[15px] text-dash-muted">It’s in your RUS wallet now.</p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <ButtonLink href="/dashboard/questions" kind="primary">
            Answer more
          </ButtonLink>
          <ButtonLink href="/dashboard/wallet">See my wallet</ButtonLink>
        </div>
      </Panel>
    );
  }

  return (
    <>
      <Panel className="space-y-4">
        {description && <p className="whitespace-pre-line break-words text-[15px] leading-[22px]">{description}</p>}
        {opened?.link && (
          <a href={opened.link} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex min-h-11 items-center break-all text-[15px] font-semibold text-dash-accent underline underline-offset-2">
            Look at this first: {opened.link.replace(/^https?:\/\/(www\.)?/i, "").slice(0, 60)}
          </a>
        )}
        {!opened && (
          <>
            {error && <Notice tone="bad">{error}</Notice>}
            <button type="button" disabled={pending} onClick={open} className={BTN.primary}>
              {pending ? "Opening…" : `Answer ${plural(count, "question")}, earn ${formatPrice(reward)}`}
            </button>
          </>
        )}
      </Panel>

      {opened && (
        <form
          className="flex flex-col gap-6"
          onSubmit={(e) => {
            e.preventDefault();
            if (wait > 0) return;
            run(async () => {
              setError("");
              const res = await sendAnswers(id, answers);
              if (res.ok) setPaid(res.paid);
              else setError(res.error);
            });
          }}
        >
          {opened.questions.map((q, i) => (
            <Panel key={i}>
              {q.options.length ? (
                <fieldset>
                  <legend className="break-words text-lg font-semibold leading-[26px]">{q.text}</legend>
                  <div className="mt-3 space-y-2">
                    {q.options.map((option, k) => (
                      <label key={option} className={CHOICE}>
                        <input type="radio" required name={`q${i}`} checked={answers[i] === k} onChange={() => set(i, k)} className="size-4 shrink-0 accent-dash-accent" />
                        <span className="min-w-0 break-words">{option}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              ) : (
                <label className="block break-words text-lg font-semibold leading-[26px]">
                  {q.text}
                  <textarea required minLength={3} maxLength={500} rows={3} value={answers[i]} onChange={(e) => set(i, e.target.value)} className={`${FIELD} !mt-3 py-2.5 font-normal`} />
                </label>
              )}
            </Panel>
          ))}
          <div className="space-y-3">
            {error && <Notice tone="bad">{error}</Notice>}
            <button type="submit" disabled={pending || wait > 0} className={`${BTN.primary} max-sm:w-full`}>
              {pending ? "Sending…" : wait > 0 ? `You can send in ${wait}s` : `Send and earn ${formatPrice(reward)}`}
            </button>
            <p className="text-sm leading-5 text-dash-muted">Please answer honestly. The business can report junk answers, and people who send them can lose the chance to answer more.</p>
          </div>
        </form>
      )}
    </>
  );
}
