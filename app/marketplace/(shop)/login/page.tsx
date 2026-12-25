import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import LoginForm from "@/components/marketplace/LoginForm";
import { getAccount } from "@/lib/account";
import { safeNext } from "@/lib/format";

export const metadata: Metadata = { title: "Log in", robots: { index: false } };

type SearchParams = Promise<{ next?: string }>;

export default async function LoginPage({ searchParams }: { searchParams: SearchParams }) {
  const { next: requested } = await searchParams;
  const next = safeNext(requested);
  // The account, not just a cookie: an expired session has to be able to sign in again
  if (await getAccount()) redirect(next);

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:py-20">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft sm:p-8">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Log in to RUS</h1>
        <p className="mt-2 text-sm text-slate-600">Use the same account as the RUS mobile app.</p>
        <div className="mt-8">
          <LoginForm next={next} />
        </div>
      </div>
      <p className="mt-6 text-center text-sm text-slate-600">
        New to RUS?{" "}
        <Link
          href={`/marketplace/signup${next !== "/dashboard" ? `?next=${encodeURIComponent(next)}` : ""}`}
          className="font-semibold text-purple-700 hover:underline"
        >
          Create an account
        </Link>
      </p>
    </div>
  );
}
