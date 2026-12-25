import Image from "next/image";
import Link from "next/link";
import AccountLinks from "./AccountLinks";
import { WRAP } from "./ui";

const links = [
  { href: "#startups", label: "Startups" },
  { href: "#sellers", label: "Sellers" },
  { href: "/marketplace", label: "Marketplace" },
  { href: "#earn", label: "Earn" },
  { href: "#compare", label: "Compare" },
  { href: "#pricing", label: "Pricing" },
];

export default function LandingNav() {
  return (
    <header className="border-b border-[#DFE2EE] bg-white">
      <div className={`${WRAP} flex min-h-[72px] items-center gap-4`}>
        <Link href="/" className="flex items-center gap-2.5 text-xl font-bold">
          <Image src="/logo-192.webp" alt="" width={38} height={38} priority />
          RUS
        </Link>
        <nav aria-label="Main" className="hidden flex-1 gap-1 lg:flex">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="inline-flex min-h-11 items-center px-3 font-medium hover:text-[#33469A]">
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1 sm:gap-2">
          <Link href="/marketplace" className="inline-flex min-h-11 items-center px-1.5 text-[15px] font-semibold lg:hidden">
            Marketplace
          </Link>
          <AccountLinks />
        </div>
      </div>
    </header>
  );
}
