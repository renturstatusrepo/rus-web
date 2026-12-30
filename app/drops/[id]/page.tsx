import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import WatchDrop from "@/components/campaigns/WatchDrop";
import { getAccount } from "@/lib/account";
import { formatPrice } from "@/lib/format";
import { normalizeRefCode } from "@/lib/campaign";
import { getDrop } from "@/lib/campaigns";
import { humanizeCategory } from "@/lib/marketplace";

type Params = Promise<{ id: string }>;
type SearchParams = Promise<{ via?: string | string[] }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  const drop = await getDrop(id);
  if (!drop) return { title: "Drop not found", robots: { index: false } };
  return {
    title: drop.title,
    description: drop.description?.slice(0, 160) || "Watch this drop on RUS and get paid.",
  };
}

export default async function DropPage({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const [{ id }, { via }] = await Promise.all([params, searchParams]);
  const [drop, account] = await Promise.all([getDrop(id), getAccount()]);
  if (!drop) notFound();

  const paid = drop.type !== "free";
  // A drop that has run out of budget cannot pay, and saying so beats paying nothing silently
  const outOfFunds = paid && drop.rewardBudget > 0 && drop.spent >= drop.rewardBudget;

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-10 sm:px-8">
      <Link href="/drops" className="text-sm font-semibold text-purple-700 hover:text-purple-900">
        ‹ All drops
      </Link>

      <article className="mt-4 flex flex-col gap-5">
        <header className="flex items-center gap-3">
          <div className="relative size-11 shrink-0 overflow-hidden rounded-full bg-slate-200">
            {drop.advertiserPhoto && <Image src={drop.advertiserPhoto} alt="" fill sizes="44px" className="object-cover" />}
          </div>
          <div className="min-w-0">
            {drop.advertiser && <p className="truncate font-semibold text-slate-900">{drop.advertiser}</p>}
            {drop.category && <p className="text-xs text-slate-500">{humanizeCategory(drop.category)}</p>}
          </div>
        </header>

        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">{drop.title}</h1>
          {drop.description && <p className="mt-2 whitespace-pre-line text-slate-600">{drop.description}</p>}
        </div>

        {outOfFunds ? (
          <div className="rounded-2xl bg-slate-100 px-5 py-4">
            <p className="font-bold text-slate-900">This drop has stopped paying</p>
            <p className="mt-1 text-sm text-slate-600">
              Its budget is spent. You can still watch it, but there is nothing left to earn.
            </p>
          </div>
        ) : null}

        <WatchDrop
          id={drop.id}
          option={drop.option}
          media={drop.media}
          link={drop.link}
          reward={outOfFunds ? 0 : drop.reward}
          sharedReward={outOfFunds ? 0 : drop.sharedReward}
          watched={drop.watched}
          liked={drop.liked}
          signedIn={!!account}
          paid={paid}
          via={normalizeRefCode(via)}
        />

        <p className="text-xs text-slate-500">
          {paid && drop.reward > 0
            ? `Each person is paid ${formatPrice(drop.reward)} once for watching this drop.`
            : "This is a free drop. It pays no reward."}
        </p>
      </article>
    </main>
  );
}
