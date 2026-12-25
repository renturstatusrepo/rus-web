import { redirect } from "next/navigation";
import Shell from "@/components/dashboard/Shell";
import { getAccount } from "@/lib/account";
import { getMyBusiness } from "@/lib/seller";

/** The dashboard's selling tools. These need a store. */
export default async function SellingLayout({ children }: { children: React.ReactNode }) {
  const account = await getAccount();
  if (!account) redirect("/marketplace/login?next=/marketplace/sell");
  if (account.role !== "business" || !(await getMyBusiness())) redirect("/marketplace/sell/setup");
  return <Shell account={account}>{children}</Shell>;
}
