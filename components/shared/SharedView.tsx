import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { APP_STORE_ID, appUrl } from "@/lib/app-link";
import type { SharedItem } from "@/lib/shared";
import { absoluteUrl } from "@/lib/site";
import OpenApp from "./OpenApp";

const LOGO = "/logo-512.webp";

/** The preview card chat apps draw, and Safari's banner that opens or installs the app. */
export function sharedMetadata(o: { title: string; description: string; path: string; image?: string | null; appPath?: string }): Metadata {
  const description = o.description.replace(/\s+/g, " ").slice(0, 160);
  const images = [o.image || LOGO];
  return {
    title: o.title,
    description,
    alternates: { canonical: o.path },
    itunes: { appId: APP_STORE_ID, appArgument: absoluteUrl(o.appPath ?? o.path) },
    openGraph: { type: "website", siteName: "RUS", title: o.title, description, url: o.path, images },
    twitter: { card: o.image ? "summary_large_image" : "summary", title: o.title, description, images },
  };
}

export const missingMetadata: Metadata = { title: "Link not found", robots: { index: false } };

export function Media({ image, video, title }: { image: string | null; video: string | null; title: string }) {
  if (video) {
    return <video src={video} poster={image ?? undefined} controls playsInline preload="metadata" className="max-h-[70vh] w-full bg-black object-contain" />;
  }
  if (!image) return null;
  return <Image src={image} alt={title} width={1200} height={1200} priority className="max-h-[70vh] w-full bg-slate-100 object-contain" />;
}

export function By({ by }: { by: NonNullable<SharedItem["by"]> }) {
  const inner = (
    <>
      <span className="relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-purple-100 font-extrabold text-purple-700">
        {by.photo ? <Image src={by.photo} alt="" fill sizes="40px" className="object-cover" /> : by.name[0]?.toUpperCase()}
      </span>
      <span className="truncate font-semibold text-slate-900">{by.name}</span>
    </>
  );
  return by.username ? (
    <Link href={`/u/${encodeURIComponent(by.username)}`} className="flex min-w-0 items-center gap-3 hover:underline">
      {inner}
    </Link>
  ) : (
    <div className="flex min-w-0 items-center gap-3">{inner}</div>
  );
}

/** A shared item: what it is, and the way into the app where people can act on it. */
export default function SharedView({ item, appPath, note }: { item: SharedItem; appPath: string; note: string }) {
  return (
    <article className="overflow-hidden rounded-3xl border border-slate-200 bg-white">
      <Media image={item.image} video={item.video} title={item.title} />
      <div className="flex flex-col gap-5 p-6">
        {item.by && <By by={item.by} />}
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">{item.title}</h1>
          {item.description && <p className="mt-2 whitespace-pre-line break-words text-slate-600">{item.description}</p>}
        </div>
        {item.facts.length > 0 && (
          <dl className="grid grid-cols-2 gap-4 border-y border-slate-200 py-4 sm:grid-cols-3">
            {item.facts.map((f) => (
              <div key={f.label}>
                <dt className="text-xs font-semibold text-slate-500">{f.label}</dt>
                <dd className="mt-0.5 font-bold text-slate-900">{f.value}</dd>
              </div>
            ))}
          </dl>
        )}
        <OpenApp href={appUrl(appPath)} note={note} />
      </div>
    </article>
  );
}
