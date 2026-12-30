// Links from this site into the RUS app. Safe to use from both server and client code.

/** The App Store id, for the "open in the app" banner Safari shows by itself. */
export const APP_STORE_ID = "6503910431";

/**
 * An address that opens a screen of the installed app.
 *
 * Three slashes on purpose. In russm://c/123 the "c" is read as a host name and lost, so the app saw
 * only "123" and sent anyone with a share code to its sign-up screen. russm:///c/123 keeps the whole path,
 * on phones that already have the app as well as on newer versions.
 */
export function appUrl(path: string, query?: Record<string, string | null | undefined>): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query ?? {})) if (value) params.set(key, value);
  const qs = params.toString();
  return `russm:///${path.replace(/^\/+/, "")}${qs ? `?${qs}` : ""}`;
}

/**
 * Pages of this site that the app has a screen for. Apple and Android are told about these and no others:
 * claiming more would pull checkout, and the payment gateways' return to it, out of the browser.
 *
 * The app's own list (app.json, intentFilters) must match; Android reads that one, iPhones read this one.
 */
export const APP_PATHS = [
  "/marketplace/product/*",
  "/c/*",
  "/campaign/*",
  "/ads/*",
  "/post/*",
  "/u/*",
  "/business/*",
  "/p/*",
  "/product/*",
  "/e/*",
  "/event/*",
  "/g/*",
  "/good/*",
  "/cp/*",
  "/coupon/*",
  "/voucher/*",
  "/referral",
];
