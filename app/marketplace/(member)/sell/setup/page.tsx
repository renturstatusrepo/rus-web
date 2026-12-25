import type { Metadata } from "next";
import { redirect } from "next/navigation";
import BecomeSellerForm from "@/components/marketplace/BecomeSellerForm";
import { getAccount } from "@/lib/account";
import { safeNext } from "@/lib/format";
import { getCategories } from "@/lib/marketplace";
import { getMyBusiness, registerBusinessPath } from "@/lib/seller";

export const metadata: Metadata = { title: "Register your business", robots: { index: false } };

/** `next` is the business page that sent them here, such as a new campaign, and where they go once registered. */
export default async function RegisterBusinessPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const [account, { next }] = await Promise.all([getAccount(), searchParams]);
  if (!account) redirect(`/marketplace/signup?next=${encodeURIComponent(registerBusinessPath(next))}`);
  if (account.role === "business" && (await getMyBusiness())) redirect(safeNext(next));

  const categories = await getCategories();

  return (
    <div className="mx-auto w-full max-w-xl">
      <p className="text-xs font-extrabold uppercase tracking-widest text-purple-700">RUS for business</p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">Register your business</h1>
      <p className="mt-3 text-slate-600">
        Sell products, run adverts, or both. It’s free, it uses the account you already have, and your business tools
        appear on your dashboard straight away.
      </p>

      {account.role === "icon" ? (
        <p className="mt-8 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
          Your account is set up as a creator account, which can’t register a business. Contact RUS support to switch.
        </p>
      ) : (
        <div className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-soft sm:p-8">
          <BecomeSellerForm categories={categories} suggestedName={account.name} next={next} />
        </div>
      )}
    </div>
  );
}
