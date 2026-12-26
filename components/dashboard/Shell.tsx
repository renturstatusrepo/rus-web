import Image from "next/image";
import Link from "next/link";
import { logout } from "@/app/marketplace/actions";
import { getOrders, type Account } from "@/lib/account";
import { getMyCampaigns } from "@/lib/campaigns";
import { creatorsEnabled, getMyBriefs } from "@/lib/creators";
import { getQuestionLimits } from "@/lib/questions";
import { getMyBusiness, getSellerOrders } from "@/lib/seller";
import Icon from "./icons";
import NavLinks, { type NavGroup, type NavItem } from "./NavLinks";
import PhoneNav from "./PhoneNav";

const SELL = "/marketplace/sell";

/**
 * The frame round every signed-in page: a sidebar on a computer, a top bar and tabs on a phone.
 * There is one dashboard for everybody, because a business owner also buys. The business tools (selling
 * and advertising) appear once a business is registered; until then there is one link to register it.
 */
export default async function Shell({ account, children }: { account: Account; children: React.ReactNode }) {
  const business = account.role === "business" ? await getMyBusiness() : null;
  // A count that can't be read is left out; the page it belongs to reports the problem itself
  const [toConfirm, toShip, briefs, creators, oldCampaigns, questions] = await Promise.all([
    getOrders().then((list) => list?.filter((o) => o.status === "delivered").length ?? 0, () => 0),
    business ? getSellerOrders().then((list) => list.filter((o) => o.status === "paid").length, () => 0) : 0,
    business ? getMyBriefs() : [],
    business ? creatorsEnabled() : false,
    // Campaigns bought before a business was needed still hold their owner’s money, so stay reachable
    business ? false : getMyCampaigns().then((list) => list.length > 0),
    getQuestionLimits(),
  ]);

  const today: NavItem = { href: "/dashboard", label: "Today", icon: "home" };
  const wallet: NavItem = { href: "/dashboard/wallet", label: "Wallet", icon: "wallet" };
  const purchases: NavItem = { href: "/marketplace/orders", label: "Purchases", icon: "bag", count: toConfirm };
  const campaigns: NavItem = { href: "/campaigns", label: "Campaigns", icon: "horn" };
  const sales: NavItem = { href: `${SELL}/orders`, label: "Orders", icon: "box", count: toShip };
  const products: NavItem = { href: `${SELL}/products`, label: "Products", icon: "tag" };

  const affiliate: NavItem = { href: "/marketplace/affiliate", label: "Affiliate links", icon: "link" };

  const work: NavItem[] = business
    ? [
        sales,
        products,
        campaigns,
        ...(creators ? [{ href: `${SELL}/briefs`, label: "Briefs", icon: "users" as const, count: briefs.reduce((s, b) => s + b.waiting, 0) }] : []),
        { href: `${SELL}/settings`, label: "Store settings", icon: "store" },
      ]
    : [
        ...(oldCampaigns ? [campaigns] : []),
        // Creator accounts can't register one
        ...(account.role === "icon" ? [] : [{ href: `${SELL}/setup`, label: "Register a business", icon: "store" as const }]),
      ];

  const menu: NavGroup[] = [
    { items: [today, wallet] },
    { title: "Buying", items: [{ href: "/marketplace", label: "Shop", icon: "search", exact: true }, purchases] },
    { title: business ? "Your business" : "Business", items: work },
    { title: "Earning", items: [...(questions ? [{ href: "/dashboard/questions", label: "Answer questions", icon: "check" as const }] : []), affiliate] },
  ];
  const groups = menu.filter((g) => g.items.length > 0);
  const tabs = business ? [today, sales, products, wallet] : [today, purchases, { ...affiliate, label: "Earn" }, wallet];

  const name = business?.name || account.name || "Your account";
  const handle = business?.handle || account.username;
  const storePage = business && account.username ? `/marketplace/store/${encodeURIComponent(account.username)}` : null;
  const logo = (
    <span className="relative grid size-10 shrink-0 place-items-center overflow-hidden rounded-[10px] bg-[#2a3168] text-base font-bold text-white">
      {business?.logo ? <Image src={business.logo} alt="" fill sizes="40px" className="object-cover" /> : name[0]?.toUpperCase()}
    </span>
  );
  const foot = "flex min-h-11 w-full items-center gap-3 rounded-[9px] px-3 text-left text-[15px] text-[#bdc2dc] hover:bg-[#1a1f4a] hover:text-white focus-visible:outline-2 focus-visible:outline-white";
  const footer = (
    <>
      {storePage && (
        <Link href={storePage} className={foot}>
          <Icon name="out" /> See my store page
        </Link>
      )}
      <form action={logout}>
        <button type="submit" className={foot}>
          <Icon name="back" /> Log out
        </button>
      </form>
    </>
  );

  return (
    <div className="dash min-h-screen bg-dash-ground text-dash-ink lg:flex">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-3 focus:font-semibold">
        Skip to the page
      </a>

      <div className="sticky top-0 hidden h-screen w-[237px] shrink-0 flex-col gap-5 overflow-y-auto bg-dash-side px-3.5 py-5 text-white lg:flex">
        <div className="flex items-center gap-3 px-2 py-1">
          {logo}
          <div className="min-w-0">
            <p className="truncate text-base font-semibold">{name}</p>
            {handle && <p className="truncate text-[13px] text-[#a9afce]">@{handle}</p>}
          </div>
        </div>
        <nav aria-label="Dashboard">
          <NavLinks groups={groups} />
        </nav>
        <div className="mt-auto flex flex-col gap-1 border-t border-[#2a2e57] pt-4">{footer}</div>
      </div>

      <div className="sticky top-0 z-30 flex items-center gap-3 bg-dash-side px-4 py-2 text-white lg:hidden">
        {logo}
        <p className="min-w-0 flex-1 truncate text-base font-semibold">{name}</p>
        <Link href="/marketplace" className="flex min-h-11 items-center gap-2 rounded-[9px] px-3 text-[15px] font-semibold text-[#d5d9ee] hover:bg-[#1a1f4a] hover:text-white">
          <Icon name="search" /> Shop
        </Link>
      </div>

      <main id="main" className="min-w-0 flex-1 px-4 py-6 pb-24 sm:px-8 sm:py-7 lg:pb-12">
        <div className="mx-auto flex max-w-[1240px] flex-col gap-6">{children}</div>
      </main>

      <PhoneNav tabs={tabs} groups={groups}>
        {footer}
      </PhoneNav>
    </div>
  );
}
