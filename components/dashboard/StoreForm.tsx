"use client";

/* eslint-disable @next/next/no-img-element -- a logo not yet uploaded can only be shown from a blob: URL */
import { useActionState, useEffect, useState } from "react";
import { updateStore, type StoreState } from "@/app/marketplace/sell/actions";
import SubmitButton from "@/components/marketplace/SubmitButton";
import { NIGERIAN_STATES } from "@/lib/format";
import { BTN, FIELD, Notice } from "./ui";

type Props = {
  store: { name: string; handle: string; category: string; state: string; logo: string | null };
  categories: { slug: string; title: string }[];
};

export default function StoreForm({ store, categories }: Props) {
  const [state, action] = useActionState<StoreState, FormData>(updateStore, null);
  const [values, setValues] = useState(store);
  const [preview, setPreview] = useState<string | null>(null);

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  const set = (key: keyof typeof values) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setValues((v) => ({ ...v, [key]: key === "handle" ? e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "") : e.target.value }));
  const logo = preview ?? store.logo;
  // Keep what the store already has selectable, even if it isn't in the current lists
  const cats = !store.category || categories.some((c) => c.slug === store.category) ? categories : [...categories, { slug: store.category, title: store.category }];
  const states = !store.state || NIGERIAN_STATES.includes(store.state) ? NIGERIAN_STATES : [...NIGERIAN_STATES, store.state];

  return (
    <form action={action} className="mt-5">
      <div className="flex flex-wrap gap-6">
        <div className="flex w-32 flex-col gap-2.5">
          <span className="grid size-28 place-items-center overflow-hidden rounded-xl bg-dash-tint text-sm font-semibold text-dash-accent">
            {logo ? <img src={logo} alt="Your logo" className="size-full object-cover" /> : "Your logo"}
          </span>
          <label className={`${BTN.plain} cursor-pointer !px-3 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-dash-accent`}>
            Change logo
            <input
              name="logo"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="sr-only"
              onChange={(e) => setPreview(e.target.files?.[0] ? URL.createObjectURL(e.target.files[0]) : null)}
            />
          </label>
        </div>
        <div className="grid min-w-0 flex-1 basis-72 gap-x-4 gap-y-4 sm:grid-cols-2">
          <label className="text-sm font-semibold">
            Business name
            <input name="name" required minLength={2} value={values.name} onChange={set("name")} className={FIELD} />
          </label>
          <label className="text-sm font-semibold">
            Handle
            <input name="handle" required minLength={3} maxLength={40} value={values.handle} onChange={set("handle")} className={FIELD} />
          </label>
          <label className="text-sm font-semibold">
            Category
            <select name="category" required value={values.category} onChange={set("category")} className={FIELD}>
              <option value="" disabled>Choose</option>
              {cats.map((c) => (
                <option key={c.slug} value={c.slug}>{c.title}</option>
              ))}
            </select>
          </label>
          <label className="text-sm font-semibold">
            State
            <select name="state" required value={values.state} onChange={set("state")} className={FIELD}>
              <option value="" disabled>Choose</option>
              {states.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
        </div>
      </div>
      <div className="mt-5 space-y-3">
        {state?.error && <Notice tone="bad">{state.error}</Notice>}
        {state?.ok && <Notice tone="good">Saved.</Notice>}
        <SubmitButton bare className={BTN.primary} pendingText="Saving…">Save profile</SubmitButton>
      </div>
    </form>
  );
}
