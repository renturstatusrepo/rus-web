import Link from "next/link";
import { redirect } from "next/navigation";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import { getAccount } from "@/lib/account";

/**
 * An advertiser's own drops. Signed in only: every figure on these pages — what a drop has spent,
 * what is left of its budget — is the advertiser's business and nobody else's.
 */
export default async function CampaignsLayout({ children }: { children: React.ReactNode }) {
  const account = await getAccount();
  if (!account) redirect("/marketplace/login?next=/campaigns");

  return (
    <div className="relative flex min-h-screen w-full flex-col bg-slate-50">
      <Header />
      <div className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-8 sm:py-10">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-widest text-purple-700">Advertising</p>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
              <Link href="/campaigns" className="hover:text-purple-700">
                My drops
              </Link>
            </h1>
          </div>
          <Link
            href="/campaigns/new"
            className="self-start rounded-xl bg-purple-700 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-purple-700/20 hover:bg-purple-800 sm:self-auto"
          >
            New drop
          </Link>
        </header>
        <div className="mt-8">{children}</div>
      </div>
      <Footer />
    </div>
  );
}
