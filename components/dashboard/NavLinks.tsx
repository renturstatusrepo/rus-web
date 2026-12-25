"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon, { type IconName } from "./icons";

export type NavItem = { href: string; label: string; icon: IconName; count?: number; exact?: boolean };
export type NavGroup = { title?: string; items: NavItem[] };

export const isActive = (path: string, item: NavItem) =>
  path === item.href || (!item.exact && item.href !== "/dashboard" && path.startsWith(`${item.href}/`));

/** The whole menu on a dark ground: the sidebar on a computer, the Menu sheet on a phone. */
export default function NavLinks({ groups }: { groups: NavGroup[] }) {
  const path = usePathname();
  return (
    <div className="flex flex-col gap-4">
      {groups.map((group) => (
        <div key={group.title ?? "top"}>
          {group.title && <p className="px-3 pb-1 text-[13px] font-semibold text-[#a9afce]">{group.title}</p>}
          <ul className="flex flex-col gap-0.5">
            {group.items.map((item) => {
              const active = isActive(path, item);
              return (
                <li key={item.href}>
                  <Link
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
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}
