"use client";

import { useEffect } from "react";
import { APP_STORE_URL, PLAY_STORE_URL } from "@/components/landing/links";

/** Browsers inside other apps (Facebook, Instagram…) show an error page for an app address they can't open. */
const IN_APP_BROWSER = /; wv\)|FBAN|FBAV|Instagram|Line\//;

/**
 * "Open in the RUS app", and where to get it.
 *
 * On Android the app opens by itself when it is installed; when it isn't, nothing happens and the visitor
 * stays on this page. Safari shows an error for an app address it can't open, so iPhones are not pushed:
 * there an installed app has already opened from the link itself, and Safari offers its own banner.
 */
export default function OpenApp({ href, note }: { href: string; note?: string }) {
  useEffect(() => {
    const ua = navigator.userAgent;
    if (!/Android/.test(ua) || IN_APP_BROWSER.test(ua)) return;
    // Once per link and tab: coming back from the app must not bounce the visitor straight into it again
    const key = `rus-opened:${href}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      return;
    }
    window.location.href = href;
  }, [href]);

  const store =
    "inline-flex flex-1 items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-3 text-center text-sm font-bold text-slate-800 hover:border-purple-400 hover:text-purple-700";

  return (
    <div className="flex flex-col gap-3">
      <a
        href={href}
        className="inline-flex items-center justify-center rounded-xl bg-purple-700 px-6 py-4 text-center font-bold text-white hover:bg-purple-800 lg:hidden"
      >
        Open in the RUS app
      </a>
      {note && <p className="text-sm text-slate-600">{note}</p>}
      <div className="flex flex-wrap gap-3">
        <a href={APP_STORE_URL} target="_blank" rel="noopener noreferrer" className={store}>
          Get it for iPhone
        </a>
        <a href={PLAY_STORE_URL} target="_blank" rel="noopener noreferrer" className={store}>
          Get it for Android
        </a>
      </div>
    </div>
  );
}
