"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

export type Session = { signedIn: boolean; cartCount: number };

/**
 * Who is visiting, asked for after the page has loaded. Reading the session cookie on the server
 * would make every page under the menu render fresh for each request, so nothing could be cached.
 */
export function useSession(): Session | null {
  const [session, setSession] = useState<Session | null>(null);
  const pathname = usePathname();

  useEffect(() => {
    let active = true;
    fetch("/marketplace/session", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: Session | null) => {
        if (active && data) setSession(data);
      })
      .catch(() => {
        // A menu that can't confirm the session still navigates; it just shows the signed-out links
      });
    return () => {
      active = false;
    };
    // Signing in or out, or changing the cart, happens through a navigation
  }, [pathname]);

  return session;
}
