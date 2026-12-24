"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon, { type IconName } from "./icons";

export type NavItem = { href: string; label: string; icon: IconName; count?: number };

const isActive = (path: string, href: string) => (href === "/marketplace/sell" ? path === href : path === href || path.startsWith(`${href}/`));

export default function NavLinks({ items, place }: { items: NavItem[]; place: "side" | "bottom" }) {
  const path = usePathname();

  if (place === "bottom") {
    return items.map((item) => {
      const active = isActive(path, item.href);
      return (
        <Link
          key={item.href}
          href={item.href}
          aria-current={active ? "page" : undefined}
          className={`relative flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 text-xs font-semibold ${active ? "text-dash-accent" : "text-dash-muted"}`}
        >
          <Icon name={item.icon} size={22} />
          {item.label}
          {!!item.count && (
            <span className="absolute left-1/2 top-1 ml-1 min-w-[18px] rounded-full bg-[#b81b74] px-1 text-center text-[11px] font-bold leading-[18px] text-white">
              {item.count > 99 ? "99+" : item.count}
              <span className="sr-only"> waiting</span>
            </span>
          )}
        </Link>
      );
    });
  }

  return items.map((item) => {
    const active = isActive(path, item.href);
    return (
      <Link
        key={item.href}
        href={item.href}
        aria-current={active ? "page" : undefined}
        className={`flex min-h-11 items-center gap-3 rounded-[9px] px-3 text-[15px] focus-visible:outline-2 focus-visible:outline-white ${
          active ? "bg-[#2a3168] font-semibold text-white" : "font-medium text-[#bdc2dc] hover:bg-[#1a1f4a] hover:text-white"
        }`}
      >
        <Icon name={item.icon} />
        <span className="flex-1">{item.label}</span>
        {!!item.count && (
          <span className="min-w-[22px] rounded-md bg-[#f59bcb] px-1.5 text-center text-[13px] font-bold leading-[22px] text-[#3a0524]">
            {item.count}
            <span className="sr-only"> waiting</span>
          </span>
        )}
      </Link>
    );
  });
}
