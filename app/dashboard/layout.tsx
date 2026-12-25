import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Shell from "@/components/dashboard/Shell";
import { getAccount } from "@/lib/account";

export const metadata: Metadata = { title: { default: "Dashboard | RUS", template: "%s | RUS" }, robots: { index: false } };

/** Everyone's dashboard, opened as soon as they sign in. A store adds to it; it isn't needed. */
export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const account = await getAccount();
  if (!account) redirect("/marketplace/login?next=/dashboard");
  return <Shell account={account}>{children}</Shell>;
}
