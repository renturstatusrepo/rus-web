import Shell from "@/components/dashboard/Shell";
import ShopFrame from "@/components/marketplace/ShopFrame";
import { getAccount } from "@/lib/account";

/**
 * Marketplace pages about one person: what they bought, what they earn by sharing, opening a store.
 * Signed in, they are part of the dashboard. Signed out, the affiliate page still explains itself in
 * the shop, and the others send the visitor to log in.
 */
export default async function MemberLayout({ children }: { children: React.ReactNode }) {
  const account = await getAccount();
  return account ? <Shell account={account}>{children}</Shell> : <ShopFrame>{children}</ShopFrame>;
}
