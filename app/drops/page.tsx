import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getAccount } from "@/lib/account";
import { formatPrice } from "@/lib/format";
import { getOpenQuestions } from "@/lib/questions";
import { getLeaderboard, getWatchableDrops, type WatchableDrop } from "@/lib/campaigns";

export const metadata: Metadata = {
  title: "Drops — get paid to watch",
  description: "Watch adverts on RUS and get paid for each one. Share a drop and earn again when someone watches it.",
};

function Card({ drop }: { drop: WatchableDrop }) {
  const pays = drop.type !== "free" && drop.reward > 0;

  return (
    <li className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <Link href={`/drops/${encodeURIComponent(drop.id)}`} className="block hover:opacity-95">
        <div className="relative aspect-square w-full bg-slate-100">
          {drop.option === "image" && drop.media && (
            <Image src={drop.media} alt="" fill sizes="(min-width: 1024px) 20rem, 50vw" className="object-cover" />
          )}
          {drop.option !== "image" && (
            <span className="flex h-full items-center justify-center text-xs font-bold uppercase tracking-widest text-slate-400">
              {drop.option}
            </span>
          )}
          {pays && (
            <span className="absolute left-2 top-2 rounded-full bg-purple-700 px-2.5 py-1 text-xs font-extrabold text-white">
              Earn {formatPrice(drop.reward)}
            </span>
          )}
          {drop.watched && (
            <span className="absolute right-2 top-2 rounded-full bg-green-600 px-2.5 py-1 text-xs font-extrabold text-white">
              Watched
            </span>
          )}
        </div>

        <div className="p-4">
          <h2 className="line-clamp-2 font-bold text-slate-900">{drop.title}</h2>
          {drop.advertiser && <p className="mt-0.5 truncate text-xs text-slate-500">{drop.advertiser}</p>}
          {drop.sharedReward > 0 && (
            <p className="mt-2 text-xs font-semibold text-purple-700">
              + {formatPrice(drop.sharedReward)} a view when you share it
            </p>
          )}
        </div>
      </Link>
    </li>
  );
}

/**
 * Drops anyone can watch to earn.
 *
 * This is the half of the advertising product the web has never had: adverts people are paid to
 * watch. Drops that can no longer afford their own reward are left out rather than shown to someone
 * who would watch an advert and not be paid.
 */
export default async function DropsPage() {
  const [{ drops }, leaderboard, account, questions] = await Promise.all([
    getWatchableDrops(),
    getLeaderboard(),
    getAccount(),
    getOpenQuestions(),
  ]);

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-8">
      <header className="flex flex-col gap-3">
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Get paid to watch</h1>
        <p className="max-w-2xl text-slate-600">
          Every drop below pays you for watching it, once. Share one and you earn again each time someone watches
          through your link.
        </p>
        {!account && (
          <Link
            href="/marketplace/login?next=/drops"
            className="self-start rounded-xl bg-purple-700 px-5 py-3 text-sm font-bold text-white hover:bg-purple-800"
          >
            Sign in to start earning
          </Link>
        )}
        {questions && questions.length > 0 && (
          <Link href="/dashboard/questions" className="self-start font-semibold text-purple-700 underline underline-offset-4 hover:text-purple-900">
            Businesses are also paying for answers to their questions. See what you can answer
          </Link>
        )}
      </header>

      {drops.length === 0 ? (
        <div className="mt-10 rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <p className="text-lg font-bold text-slate-900">No drops to watch right now</p>
          <p className="mt-2 text-sm text-slate-500">Advertisers add them through the day — check back soon.</p>
        </div>
      ) : (
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {drops.map((drop) => (
            <Card key={drop.id} drop={drop} />
          ))}
        </ul>
      )}

      {leaderboard.length > 0 && (
        <section className="mt-12">
          <h2 className="text-sm font-extrabold uppercase tracking-widest text-slate-500">Top earners</h2>
          <ol className="mt-4 divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white">
            {leaderboard.slice(0, 10).map((entry, i) => (
              <li key={entry.userId} className="flex items-center gap-3 px-4 py-3">
                <span className="w-5 text-sm font-extrabold text-slate-400">{i + 1}</span>
                <div className="relative size-9 shrink-0 overflow-hidden rounded-full bg-slate-200">
                  {entry.photo && <Image src={entry.photo} alt="" fill sizes="36px" className="object-cover" />}
                </div>
                <p className="min-w-0 flex-1 truncate font-semibold text-slate-900">{entry.name}</p>
                <p className="text-sm font-bold text-slate-500">{entry.points.toLocaleString("en-NG")}</p>
              </li>
            ))}
          </ol>
        </section>
      )}
    </main>
  );
}
