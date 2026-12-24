import { redirect } from "next/navigation";
import Shell from "@/components/dashboard/Shell";
import { getAccount } from "@/lib/account";
import { getMyBusiness } from "@/lib/seller";

export default async function SellerDashboardLayout({ children }: { children: React.ReactNode }) {
  const account = await getAccount();
  if (!account) redirect("/marketplace/login?next=/marketplace/sell");
  const business = await getMyBusiness();
  if (account.role !== "business" || !business) redirect("/marketplace/sell/setup");

  return (
    <Shell account={account} business={business}>
      {children}
    </Shell>
  );
}
