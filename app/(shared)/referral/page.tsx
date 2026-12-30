import type { Metadata } from "next";
import Link from "next/link";
import OpenApp from "@/components/shared/OpenApp";
import { sharedMetadata } from "@/components/shared/SharedView";
import { appUrl } from "@/lib/app-link";
import { normalizeInvite } from "@/lib/referral";
import { getProfile } from "@/lib/shared";

type SearchParams = Promise<{ ref?: string | string[] }>;

/** The person whose invitation this is. Their username is the code, so a mistyped one invites nobody. */
async function inviter(searchParams: SearchParams) {
  const code = normalizeInvite((await searchParams).ref);
  return code ? getProfile(code) : null;
}

export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const from = await inviter(searchParams);
  return {
    ...sharedMetadata({
      title: from ? `${from.name} invited you to RUS` : "Join RUS",
      description: "Get paid to watch and share adverts, and shop from Nigerian sellers.",
      path: "/referral",
      appPath: from ? `/referral?ref=${encodeURIComponent(from.username)}` : "/referral",
    }),
    robots: { index: false },
  };
}

export default async function ReferralPage({ searchParams }: { searchParams: SearchParams }) {
  const from = await inviter(searchParams);

  return (
    <article className="flex flex-col gap-6 rounded-3xl border border-slate-200 bg-white p-6 sm:p-10">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">{from ? `${from.name} invited you to RUS` : "Join RUS"}</h1>
        <p className="mt-3 text-slate-600">Get paid to watch and share adverts, and shop from Nigerian sellers. One account works here and in the app.</p>
      </div>
      {from && (
        <div className="rounded-2xl bg-purple-50 px-5 py-4">
          <p className="text-sm text-purple-900/70">Referral code</p>
          <p className="mt-0.5 break-all text-2xl font-extrabold text-purple-900">{from.username}</p>
          <p className="mt-1 text-sm text-purple-900/70">Filled in for you here. If you install the app first, type it in when you sign up.</p>
        </div>
      )}
      <Link
        href={`/marketplace/signup${from ? `?invite=${encodeURIComponent(from.username)}` : ""}`}
        className="rounded-xl bg-purple-700 px-6 py-4 text-center font-bold text-white hover:bg-purple-800"
      >
        Create your account
      </Link>
      <OpenApp href={appUrl("referral", { ref: from?.username })} />
    </article>
  );
}
