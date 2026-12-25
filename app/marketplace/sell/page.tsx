import { redirect } from "next/navigation";
import { getAccount } from "@/lib/account";
import { getMyBusiness } from "@/lib/seller";

/** Where every "Sell on RUS" link points: opening a store, or the dashboard for someone who has one. */
export default async function SellPage() {
  const account = await getAccount();
  if (!account) redirect("/marketplace/login?next=/marketplace/sell");
  redirect(account.role === "business" && (await getMyBusiness()) ? "/dashboard" : "/marketplace/sell/setup");
}
