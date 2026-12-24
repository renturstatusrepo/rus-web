import { getToken } from "@/lib/account";
import { getWalletPage, type WalletEntry } from "@/lib/wallet";

const MAX_PAGES = 20;
const STATE: Record<WalletEntry["state"], string> = { done: "Done", pending: "Pending", held: "Held until delivery", failed: "Failed" };

/** Quoted for CSV, and never read by a spreadsheet as a formula: campaign titles are free text. */
const cell = (value: string) => `"${(/^[=+\-@\t\r]/.test(value) ? `'${value}` : value).replace(/"/g, '""')}"`;

/** The seller's wallet history as a spreadsheet, newest first. */
export async function GET() {
  if (!(await getToken())) return new Response("Please log in again.", { status: 401 });

  const entries: WalletEntry[] = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const result = await getWalletPage(page, 100);
    // Part of a statement would look like all of it
    if (!result) return new Response("We couldn’t prepare your statement. Please try again.", { status: 502 });
    entries.push(...result.entries);
    if (page >= result.pages) break;
  }

  const lines = entries.map((e) =>
    [
      cell(new Date(e.date).toLocaleDateString("en-CA", { timeZone: "Africa/Lagos" })),
      cell(e.title),
      cell(e.detail),
      cell(STATE[e.state]),
      e.amount.toFixed(2),
      cell(e.reference),
    ].join(","),
  );
  // The mark at the start tells Excel the file is UTF-8
  return new Response(`\uFEFF${["Date,What for,Details,Status,Amount (NGN),Reference", ...lines].join("\r\n")}\r\n`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="rus-wallet-statement.csv"',
      "Cache-Control": "private, no-store",
    },
  });
}
