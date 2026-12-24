import Image from "next/image";
import Link from "next/link";
import type { Account } from "@/lib/account";
import { creatorsEnabled, getMyBriefs } from "@/lib/creators";
import { getSellerOrders, type Business } from "@/lib/seller";
import Icon from "./icons";
import NavLinks, { type NavItem } from "./NavLinks";

const SELL = "/marketplace/sell";

/**
 * The frame round every business page: a sidebar on a computer, a top bar and tabs on a phone.
 * Someone who only advertises has no store, so they get their campaigns and a way to open one.
 */
export default async function Shell({ account, business, children }: { account: Account; business: Business | null; children: React.ReactNode }) {
  const [toShip, briefs, creators] = business
    ? await Promise.all([
        // A count that can't be read is left out; the Orders page itself reports the problem
        getSellerOrders().then((list) => list.filter((o) => o.status === "paid").length, () => 0),
        getMyBriefs(),
        creatorsEnabled(),
      ])
    : [0, [], false];

  const campaigns: NavItem = { href: "/campaigns", label: "Campaigns", icon: "horn" };
  const main: NavItem[] = business
    ? [
        { href: SELL, label: "Today", icon: "home" },
        { href: `${SELL}/orders`, label: "Orders", icon: "box", count: toShip },
        { href: `${SELL}/products`, label: "Products", icon: "tag" },
        campaigns,
      ]
    : [campaigns];
  const wallet: NavItem[] = business ? [{ href: `${SELL}/wallet`, label: "Wallet", icon: "wallet" }] : [];
  const extra: NavItem[] = creators ? [{ href: `${SELL}/creators`, label: "Creators", icon: "users", count: briefs.reduce((s, b) => s + b.waiting, 0) }] : [];
  const settings: NavItem[] = business
    ? [{ href: `${SELL}/settings`, label: "Store settings", icon: "store" }]
    : [{ href: `${SELL}/setup`, label: "Open a store", icon: "store" }];

  const name = business?.name || account.name || "My campaigns";
  const handle = business?.handle || account.username;
  const logo = (
    <span className="relative grid size-10 shrink-0 place-items-center overflow-hidden rounded-[10px] bg-[#2a3168] text-base font-bold text-white">
      {business?.logo ? <Image src={business.logo} alt="" fill sizes="40px" className="object-cover" /> : name[0]?.toUpperCase()}
    </span>
  );
  const foot = "flex min-h-11 items-center gap-3 rounded-[9px] px-3 text-[15px] text-[#bdc2dc] hover:bg-[#1a1f4a] hover:text-white";
  const topIcon = "relative grid size-11 place-items-center rounded-[9px] text-[#d5d9ee] hover:bg-[#1a1f4a] hover:text-white";

  return (
    <div className="dash min-h-screen bg-dash-ground text-dash-ink lg:flex">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-3 focus:font-semibold">
        Skip to the page
      </a>

      <div className="sticky top-0 hidden h-screen w-[237px] shrink-0 flex-col gap-6 overflow-y-auto bg-dash-side px-3.5 py-5 text-white lg:flex">
        <div className="flex items-center gap-3 px-2 py-1">
          {logo}
          <div className="min-w-0">
            <p className="truncate text-base font-semibold">{name}</p>
            {handle && <p className="truncate text-[13px] text-[#a9afce]">@{handle}</p>}
          </div>
        </div>
        <nav aria-label="Business" className="flex flex-col gap-1">
          <NavLinks place="side" items={[...main, ...extra, ...wallet, ...settings]} />
        </nav>
        <div className="mt-auto flex flex-col gap-1 border-t border-[#2a2e57] pt-4">
          {business && account.username && (
            <Link href={`/marketplace/store/${encodeURIComponent(account.username)}`} className={foot}>
              <Icon name="out" /> See my store page
            </Link>
          )}
          <Link href="/marketplace" className={foot}>
            <Icon name="back" /> Back to shopping
          </Link>
        </div>
      </div>

      <div className="sticky top-0 z-30 flex items-center gap-3 bg-dash-side px-4 py-2 text-white lg:hidden">
        {logo}
        <p className="min-w-0 flex-1 truncate text-base font-semibold">{name}</p>
        {extra.map((item) => (
          <Link key={item.href} href={item.href} aria-label={item.count ? `Creators, ${item.count} waiting` : "Creators"} className={topIcon}>
            <Icon name="users" size={22} />
            {!!item.count && <span className="absolute right-1.5 top-1.5 size-2.5 rounded-full bg-[#f59bcb]" />}
          </Link>
        ))}
        <Link href={settings[0].href} aria-label={settings[0].label} className={topIcon}>
          <Icon name="store" size={22} />
        </Link>
        <Link href="/marketplace" aria-label="Back to shopping" className={topIcon}>
          <Icon name="back" size={22} />
        </Link>
      </div>

      <main id="main" className="min-w-0 flex-1 px-4 py-6 pb-24 sm:px-8 sm:py-7 lg:pb-12">
        <div className="mx-auto flex max-w-[1240px] flex-col gap-6">{children}</div>
      </main>

      {business && (
        <nav aria-label="Business" className="fixed inset-x-0 bottom-0 z-30 flex border-t border-dash-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
          <NavLinks place="bottom" items={[...main, ...wallet]} />
        </nav>
      )}
    </div>
  );
}
