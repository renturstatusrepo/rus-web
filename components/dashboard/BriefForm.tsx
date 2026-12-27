"use client";

import { useState, useTransition } from "react";
import { saveBrief, type BriefInput } from "@/app/marketplace/sell/brief-actions";
import { formatPrice } from "@/lib/format";
import { BTN, ButtonLink, FIELD, Notice, Panel } from "./ui";

const WAYS = [
  { value: "open", title: "Open to every creator", body: "Any creator can send one, and every advert that passes runs." },
  { value: "single", title: "Pick one advert", body: "You choose one advert to run. Only its creator is paid." },
] as const;
const CARD = "flex gap-3 rounded-[10px] border border-[#c9cee0] p-4 has-checked:border-dash-accent has-checked:bg-dash-tint has-disabled:opacity-60";

type Props = {
  brief: BriefInput;
  rates: number[];
  /** Creators have sent adverts, so their share and how adverts are chosen can’t change */
  termsFixed?: boolean;
  /** RUS takes a reward for shared views, and lets rewards change at any time */
  sharers: boolean;
};

export default function BriefForm({ brief, rates, termsFixed = false, sharers }: Props) {
  const [values, setValues] = useState(brief);
  const [reward, setReward] = useState(String(brief.reward));
  const [sharedReward, setSharedReward] = useState(String(brief.sharedReward));
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const set = (part: Partial<BriefInput>) => setValues((v) => ({ ...v, ...part }));

  const perView = Math.round(Number(reward)) || 0;
  // In kobo first, so 70% less 20% of ₦10,000 is ₦5,000 and not ₦4,999.99…
  const views = perView > 0 ? Math.floor(Math.round(10_000 * (0.7 - values.creatorRate) * 100) / 100 / perView) : 0;
  const shares = rates.includes(values.creatorRate) ? rates : [...rates, values.creatorRate].sort((a, b) => a - b);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          setError("");
          const res = await saveBrief({ ...values, reward: perView, sharedReward: Number(sharedReward) || 0 });
          if (res && !res.ok) setError(res.error);
        });
      }}
    >
      <Panel className="max-w-3xl space-y-6">
        <label className="block text-sm font-semibold">
          Name
          <input required maxLength={120} value={values.title} onChange={(e) => set({ title: e.target.value })} placeholder="A 30-second advert for our shoes" className={FIELD} />
        </label>
        <label className="block text-sm font-semibold">
          What you sell, and what the advert should say
          <textarea required maxLength={2000} rows={5} value={values.description} onChange={(e) => set({ description: e.target.value })} className={`${FIELD} py-2.5`} />
        </label>
        <label className="block text-sm font-semibold">
          Anything it must not say or show <span className="font-normal text-dash-muted">(optional)</span>
          <textarea maxLength={1000} rows={2} value={values.avoid} onChange={(e) => set({ avoid: e.target.value })} className={`${FIELD} py-2.5`} />
        </label>

        {termsFixed && <p className="rounded-[10px] bg-dash-tint px-4 py-3 text-[15px]">Creators have already sent adverts, so {sharers ? "" : "the reward, "}their share and how you choose can’t change. They are told when you change the rest.</p>}

        <fieldset disabled={termsFixed}>
          <legend className="text-sm font-semibold">How adverts are chosen</legend>
          <div className="mt-1.5 grid gap-3 sm:grid-cols-2">
            {WAYS.map((w) => (
              <label key={w.value} className={CARD}>
                <input type="radio" name="mode" value={w.value} checked={values.mode === w.value} onChange={() => set({ mode: w.value })} className="mt-1 size-4 shrink-0 accent-dash-accent" />
                <span>
                  <span className="block text-[15px] font-semibold">{w.title}</span>
                  <span className="block text-sm leading-5 text-dash-muted">{w.body}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        {values.mode === "open" && (
          <label className="flex gap-3">
            <input type="checkbox" checked={values.needsApproval} onChange={(e) => set({ needsApproval: e.target.checked })} className="mt-0.5 size-5 shrink-0 accent-dash-accent" />
            <span>
              <span className="block text-[15px] font-semibold">Let me approve each advert before it runs</span>
              <span className="block text-sm text-dash-muted">{values.needsApproval ? "It goes live as soon as you approve it." : "RUS checks each advert instead, then it goes live."}</span>
            </span>
          </label>
        )}

        <label className="block text-sm font-semibold">
          Paid to each viewer (₦)
          <input type="number" inputMode="numeric" required min={15} max={100000} step={1} disabled={termsFixed && !sharers} value={reward} onChange={(e) => setReward(e.target.value)} className={`${FIELD} block sm:max-w-60 disabled:opacity-60`} />
          <span className="mt-1.5 block font-normal text-dash-muted">{perView >= 15 && perView < 25 ? "Creators can only send images at this reward. Videos need ₦25 or more." : "At least ₦15 for images and ₦25 for videos."}</span>
        </label>

        {sharers && (
          <label className="block text-sm font-semibold">
            Paid for each shared view (₦) <span className="font-normal text-dash-muted">(optional)</span>
            <input type="number" inputMode="numeric" min={0} max={100000} step={1} value={sharedReward} onChange={(e) => setSharedReward(e.target.value)} className={`${FIELD} block sm:max-w-60`} />
            <span className="mt-1.5 block font-normal text-dash-muted">When someone signed in watches through a shared link, this goes to the person who shared it, and the viewer isn’t paid. 0 for none.</span>
          </label>
        )}

        <fieldset disabled={termsFixed}>
          <legend className="text-sm font-semibold">Creator’s share</legend>
          <div className="mt-1.5 flex flex-wrap gap-2.5">
            {shares.map((r) => (
              <label key={r} className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-[10px] border border-[#c9cee0] px-4 text-[15px] font-semibold tabular-nums has-checked:border-dash-accent has-checked:bg-dash-tint has-disabled:cursor-default has-disabled:opacity-60">
                <input type="radio" name="rate" value={r} checked={values.creatorRate === r} onChange={() => set({ creatorRate: r })} className="size-4 accent-dash-accent" />
                {Math.round(r * 1000) / 10}%
              </label>
            ))}
          </div>
          <p aria-live="polite" className="mt-2 text-sm leading-5 text-dash-muted">
            {views > 0 && `Every ₦10,000 from your plan buys about ${views.toLocaleString("en-NG")} views and pays creators ${formatPrice(Math.round(10_000 * values.creatorRate))}. `}
            A higher share attracts more creators but reaches fewer people. RUS keeps 30% either way.
          </p>
        </fieldset>

        {error && <Notice tone="bad">{error}</Notice>}
        <div className="flex flex-wrap gap-2.5">
          <button type="submit" disabled={pending} className={BTN.primary}>
            {pending ? "Saving…" : brief.id ? "Save changes" : "Open brief"}
          </button>
          <ButtonLink href="/marketplace/sell/briefs">Cancel</ButtonLink>
        </div>
      </Panel>
    </form>
  );
}
