"use client";

/* eslint-disable @next/next/no-img-element -- previews of files not yet uploaded can only be blob: URLs */
import Link from "next/link";
import { useActionState, useState } from "react";
import SubmitButton from "@/components/marketplace/SubmitButton";
import { createCampaign, updateCampaign, type CampaignFormState } from "@/app/campaigns/actions";
import { FORMATS, MIN_BUDGET, MIN_REWARD, REWARD_SHARE, TYPES, type Format } from "@/lib/campaign-fields";
import { NIGERIAN_STATES } from "@/lib/format";

const field =
  "mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base text-slate-900 focus:border-purple-600 focus:outline-none focus:ring-2 focus:ring-purple-600/20";

export type CampaignFormValues = {
  id?: string;
  title: string;
  description: string;
  type: string;
  option: Format;
  category: string;
  locations: string[];
  budget: number | "";
  reward: number | "";
  sharedReward: number | "";
  link: string;
  media: string | null;
};

type Props = {
  values: CampaignFormValues;
  categories: { slug: string; title: string }[];
  /** An edit cannot change the budget: raising one is not charged anywhere. */
  editing?: boolean;
};

export default function CampaignForm({ values, categories, editing = false }: Props) {
  const [state, action] = useActionState<CampaignFormState, FormData>(
    editing ? updateCampaign : createCampaign,
    null,
  );

  const [option, setOption] = useState<Format>(values.option);
  const [type, setType] = useState(values.type);
  const [preview, setPreview] = useState<string | null>(values.media);
  const [budget, setBudget] = useState<number | "">(values.budget);
  const [reward, setReward] = useState<number | "">(values.reward);

  const paid = type === "sponsored";
  const minReward = MIN_REWARD[option] ?? 15;

  // What the advertiser is actually buying: rewards come from 70% of the budget, not all of it
  const rewardPot = paid && Number(budget) > 0 ? Number(budget) * REWARD_SHARE : 0;
  const estimatedViews = rewardPot > 0 && Number(reward) > 0 ? Math.floor(rewardPot / Number(reward)) : 0;

  const onMedia = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    setPreview(file ? URL.createObjectURL(file) : values.media);
  };

  return (
    <form action={action} className="flex flex-col gap-6">
      {values.id && <input type="hidden" name="id" value={values.id} />}

      {state?.error && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
          {state.error}
        </p>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-sm font-extrabold uppercase tracking-widest text-slate-500">The campaign</h2>

        <label className="mt-4 block">
          <span className="text-sm font-bold text-slate-700">Title</span>
          <input name="title" defaultValue={values.title} required maxLength={120} className={field} />
        </label>

        <label className="mt-4 block">
          <span className="text-sm font-bold text-slate-700">Description</span>
          <textarea name="description" defaultValue={values.description} required rows={3} maxLength={500} className={field} />
        </label>

        <label className="mt-4 block">
          <span className="text-sm font-bold text-slate-700">Category</span>
          <select name="category" defaultValue={values.category} required className={field}>
            <option value="">Choose a category</option>
            {categories.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.title}
              </option>
            ))}
          </select>
        </label>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-sm font-extrabold uppercase tracking-widest text-slate-500">Format</h2>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {FORMATS.map((f) => (
            <label
              key={f.value}
              className={`cursor-pointer rounded-xl border-2 p-4 ${
                option === f.value ? "border-purple-600 bg-purple-50" : "border-slate-200 bg-white hover:border-slate-300"
              }`}
            >
              <input
                type="radio"
                name="option"
                value={f.value}
                checked={option === f.value}
                onChange={() => setOption(f.value)}
                className="sr-only"
              />
              <span className="block font-bold text-slate-900">{f.label}</span>
              <span className="mt-0.5 block text-xs text-slate-500">{f.hint}</span>
            </label>
          ))}
        </div>

        {option === "link" ? (
          <label className="mt-4 block">
            <span className="text-sm font-bold text-slate-700">Where it sends people</span>
            <input name="link" type="url" defaultValue={values.link} required placeholder="https://" className={field} />
          </label>
        ) : (
          <label className="mt-4 block">
            <span className="text-sm font-bold text-slate-700">{option === "video" ? "Video" : "Picture"}</span>
            <input
              name="media"
              type="file"
              accept={option === "video" ? "video/*" : "image/*"}
              onChange={onMedia}
              className="mt-1.5 block w-full text-sm text-slate-600 file:mr-4 file:rounded-xl file:border-0 file:bg-purple-700 file:px-4 file:py-2.5 file:text-sm file:font-bold file:text-white hover:file:bg-purple-800"
            />
            {editing && <span className="mt-1 block text-xs text-slate-500">Leave empty to keep what is there.</span>}
            {preview && (
              <span className="mt-3 block overflow-hidden rounded-xl border border-slate-200">
                {option === "video" ? (
                  <video src={preview} controls playsInline className="aspect-square w-full bg-black object-contain" />
                ) : (
                  <img src={preview} alt="" className="aspect-square w-full object-cover" />
                )}
              </span>
            )}
          </label>
        )}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-sm font-extrabold uppercase tracking-widest text-slate-500">Who sees it</h2>

        <fieldset className="mt-4">
          <legend className="text-sm font-bold text-slate-700">Locations</legend>
          <div className="mt-2 grid max-h-56 grid-cols-2 gap-x-4 gap-y-2 overflow-y-auto rounded-xl border border-slate-200 p-3 sm:grid-cols-3">
            {NIGERIAN_STATES.map((stateName) => (
              <label key={stateName} className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  name="locations"
                  value={stateName}
                  defaultChecked={values.locations.includes(stateName)}
                  className="size-4 rounded border-slate-300 text-purple-700 focus:ring-purple-600"
                />
                {stateName}
              </label>
            ))}
          </div>
        </fieldset>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-sm font-extrabold uppercase tracking-widest text-slate-500">Budget and rewards</h2>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {TYPES.map((t) => (
            <label
              key={t.value}
              className={`cursor-pointer rounded-xl border-2 p-4 ${
                type === t.value ? "border-purple-600 bg-purple-50" : "border-slate-200 bg-white hover:border-slate-300"
              }`}
            >
              <input
                type="radio"
                name="type"
                value={t.value}
                checked={type === t.value}
                onChange={() => setType(t.value)}
                className="sr-only"
              />
              <span className="block font-bold text-slate-900">{t.label}</span>
              <span className="mt-0.5 block text-xs text-slate-500">{t.hint}</span>
            </label>
          ))}
        </div>

        {paid && (
          <>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <label className="block">
                <span className="text-sm font-bold text-slate-700">Budget (₦)</span>
                <input
                  name="budget"
                  type="number"
                  min={MIN_BUDGET}
                  step="1"
                  value={budget}
                  onChange={(e) => setBudget(e.target.value === "" ? "" : Number(e.target.value))}
                  readOnly={editing}
                  required={!editing}
                  className={`${field} ${editing ? "bg-slate-100 text-slate-500" : ""}`}
                />
                <span className="mt-1 block text-xs text-slate-500">
                  {editing
                    ? "A budget can only be set when the campaign is created."
                    : `Minimum ₦${MIN_BUDGET.toLocaleString("en-NG")}, taken from your wallet now.`}
                </span>
              </label>

              <label className="block">
                <span className="text-sm font-bold text-slate-700">Reward per view (₦)</span>
                <input
                  name="reward"
                  type="number"
                  min={minReward}
                  step="1"
                  value={reward}
                  onChange={(e) => setReward(e.target.value === "" ? "" : Number(e.target.value))}
                  required
                  className={field}
                />
                <span className="mt-1 block text-xs text-slate-500">Minimum ₦{minReward} for a {option} campaign.</span>
              </label>

              <label className="block">
                <span className="text-sm font-bold text-slate-700">Reward per shared view (₦)</span>
                <input
                  name="sharedReward"
                  type="number"
                  min={0}
                  step="1"
                  defaultValue={values.sharedReward}
                  required
                  className={field}
                />
                <span className="mt-1 block text-xs text-slate-500">Paid to whoever shared it. 0 for none.</span>
              </label>
            </div>

            {estimatedViews > 0 && (
              <p className="mt-4 rounded-xl bg-purple-50 px-4 py-3 text-sm text-purple-900">
                Roughly <strong>{estimatedViews.toLocaleString("en-NG")}</strong> paid views at this budget and reward.
                Rewards come from ₦{Math.round(rewardPot).toLocaleString("en-NG")} of the budget; the rest covers the platform.
              </p>
            )}
          </>
        )}
      </section>

      <div className="flex items-center gap-3">
        <SubmitButton pendingText={editing ? "Saving…" : "Starting…"}>
          {editing ? "Save changes" : "Start the campaign"}
        </SubmitButton>
        <Link
          href={values.id ? `/campaigns/${values.id}` : "/campaigns"}
          className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:border-purple-400 hover:text-purple-700"
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}
