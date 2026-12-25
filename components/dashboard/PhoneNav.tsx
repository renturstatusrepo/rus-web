"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import Icon from "./icons";
import NavLinks, { isActive, type NavGroup, type NavItem } from "./NavLinks";

const TAB = "relative flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 text-xs font-semibold";

function Badge({ count }: { count: number }) {
  if (!count) return null;
  return (
    <span className="absolute left-1/2 top-1 ml-1 min-w-[18px] rounded-full bg-[#b81b74] px-1 text-center text-[11px] font-bold leading-[18px] text-white">
      {count > 99 ? "99+" : count}
      <span className="sr-only"> waiting</span>
    </span>
  );
}

/** Four tabs for the pages used most, and a Menu with all of them. */
export default function PhoneNav({ tabs, groups, children }: { tabs: NavItem[]; groups: NavGroup[]; children: React.ReactNode }) {
  const path = usePathname();
  const menu = useRef<HTMLDialogElement>(null);

  // Following a link in the menu keeps this component on screen, so the menu has to be put away
  useEffect(() => menu.current?.close(), [path]);

  const hidden = groups.flatMap((g) => g.items).filter((i) => !tabs.some((t) => t.href === i.href));
  const inMenu = !tabs.some((t) => isActive(path, t));

  return (
    <>
      <nav aria-label="Dashboard" className="fixed inset-x-0 bottom-0 z-30 flex border-t border-dash-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
        {tabs.map((item) => {
          const active = isActive(path, item);
          return (
            <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined} className={`${TAB} ${active ? "text-dash-accent" : "text-dash-muted"}`}>
              <Icon name={item.icon} size={22} />
              {item.label}
              <Badge count={item.count ?? 0} />
            </Link>
          );
        })}
        <button type="button" aria-haspopup="dialog" onClick={() => menu.current?.showModal()} className={`${TAB} ${inMenu ? "text-dash-accent" : "text-dash-muted"}`}>
          <Icon name="menu" size={22} />
          Menu
          <Badge count={hidden.reduce((s, i) => s + (i.count ?? 0), 0)} />
        </button>
      </nav>

      <dialog
        ref={menu}
        aria-label="Menu"
        // A tap on the dimmed page lands on the dialog itself; one inside lands on its contents
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
        className="m-0 ml-auto h-dvh max-h-none w-[300px] max-w-[85vw] bg-dash-side text-white backdrop:bg-black/50 lg:hidden"
      >
        <div className="flex min-h-full flex-col gap-5 px-3.5 py-4">
          <div className="flex items-center justify-between pl-3">
            <p className="text-lg font-semibold">Menu</p>
            <button type="button" onClick={() => menu.current?.close()} className="min-h-11 rounded-[9px] px-3 text-[15px] font-semibold text-[#d5d9ee] hover:bg-[#1a1f4a]">
              Close
            </button>
          </div>
          <NavLinks groups={groups} />
          <div className="mt-auto flex flex-col gap-1 border-t border-[#2a2e57] pt-4">{children}</div>
        </div>
      </dialog>
    </>
  );
}
