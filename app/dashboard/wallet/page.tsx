import type { Metadata } from "next";
import Link from "next/link";
import AddMoney from "@/components/dashboard/AddMoney";
import OnItsWay from "@/components/dashboard/OnItsWay";
import { BTN, ButtonLink, Chip, Notice, PageHead, Panel, PanelHead, type Tone } from "@/components/dashboard/ui";
import WithdrawForm from "@/components/dashboard/WithdrawForm";
import { getAccount, getGateways } from "@/lib/account";
import { dayLabel, onItsWay } from "@/lib/dashboard";
import { formatPrice } from "@/lib/format";
import { getMyBusiness, getSellerOrders } from "@/lib/seller";
import { getBanks, getWalletPage, MIN_TOPUP, MIN_WITHDRAWAL, type WalletEntry } from "@/lib/wallet";

export const metadata: Metadata = { title: "Wallet", robots: { index: false } };

const STATE: Record<WalletEntry["state"], { label: string; tone: Tone }> = {
  done: { label: "Paid", tone: "green" },
  pending: { label: "Pending", tone: "amber" },
  held: { label: "On its way", tone: "blue" },
  failed: { label: "Failed", tone: "red" },
};

function Amount({ entry: e }: { entry: WalletEntry }) {
  const settled = e.state === "done";
  return (
    <strong className={`font-semibold tabular-nums ${settled && e.amount > 0 ? "text-[#14643f]" : e.state === "failed" ? "text-dash-muted line-through" : settled ? "" : "text-dash-muted"}`}>
      {e.amount < 0 ? "−" : "+"}
      {formatPrice(Math.abs(e.amount))}
    </strong>
  );
}

export default async function WalletPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const raw = await searchParams;
  const page = Math.max(1, Math.floor(Number(raw.page)) || 1);
  const account = await getAccount();
  const business = account?.role === "business" ? await getMyBusiness() : null;
  const [orders, history, banks, gateways] = await Promise.all([business ? getSellerOrders() : [], getWalletPage(page), getBanks(), getGateways()]);
  const balance = account?.walletBalance ?? 0;
  const way = onItsWay(orders);

  return (
    <>
      <PageHead title="Wallet" sub="Everything you earn, spend and withdraw on RUS.">
        <a href="#add-money" className={BTN.plain}>
          Add money
        </a>
      </PageHead>

      {raw.added === "yes" && <Notice tone="good">The money is in your wallet.</Notice>}
      {raw.added === "no" && <Notice tone="bad">That payment didn’t go through. If you were charged, it reaches your wallet once the bank confirms it.</Notice>}

      <div className="grid items-start gap-6 xl:grid-cols-[2fr_1fr]">
        <Panel className="max-xl:order-2">
          <PanelHead title="Money in and out">
            {history && history.entries.length > 0 && (
              // A plain link: this downloads a file rather than opening a page
              <a href="/dashboard/wallet/statement" download className={BTN.plain}>
                Download statement
              </a>
            )}
          </PanelHead>
          {!history ? (
            <p className="py-10 text-center text-[15px] text-dash-muted">We couldn’t load your history. Refresh the page to try again.</p>
          ) : history.entries.length === 0 ? (
            <p className="py-10 text-center text-[15px] text-dash-muted">{page > 1 ? "There is nothing older." : "Nothing yet. Money you earn, spend or withdraw will be listed here."}</p>
          ) : (
            <ul className="mt-3 divide-y divide-dash-line">
              {history.entries.map((e) => (
                <li key={e.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 py-3 sm:grid-cols-[72px_minmax(0,1fr)_100px_120px]">
                  <span className="text-sm text-dash-muted max-sm:order-3">{dayLabel(e.date)}</span>
                  <div className="min-w-0">
                    <p className="text-[15px] font-semibold leading-5 [overflow-wrap:anywhere]">{e.title}</p>
                    {e.detail && <p className="text-[13px] leading-[18px] text-dash-muted [overflow-wrap:anywhere]">{e.detail}</p>}
                  </div>
                  <span className="max-sm:order-4 max-sm:text-right">
                    <Chip tone={STATE[e.state].tone}>{STATE[e.state].label}</Chip>
                  </span>
                  <span className="text-right">
                    <Amount entry={e} />
                  </span>
                </li>
              ))}
            </ul>
          )}
          {history && (page > 1 || history.pages > page) && (
            <nav aria-label="Wallet history pages" className="mt-4 flex justify-between gap-3 border-t border-dash-line pt-4">
              {page > 1 ? <ButtonLink href={`/dashboard/wallet?page=${page - 1}`}>Newer</ButtonLink> : <span />}
              {history.pages > page && <ButtonLink href={`/dashboard/wallet?page=${page + 1}`}>Older</ButtonLink>}
            </nav>
          )}
        </Panel>

        <div className="flex min-w-0 flex-col gap-6">
          <Panel>
            <h2 id="withdraw" className="scroll-mt-24 text-lg font-semibold">
              Withdraw
            </h2>
            <p className="mt-1.5 text-[34px] font-bold leading-[42px] tracking-[-0.025em]">{formatPrice(balance)}</p>
            <p className="text-sm text-dash-muted">available now</p>
            {balance < MIN_WITHDRAWAL ? (
              <p className="mt-4 text-[15px] text-dash-muted">You can withdraw once you have {formatPrice(MIN_WITHDRAWAL)} or more.</p>
            ) : banks.length === 0 ? (
              <p className="mt-4 text-[15px] text-dash-muted">Withdrawals aren’t available on the website right now. Please use the RUS app.</p>
            ) : (
              <WithdrawForm balance={balance} min={MIN_WITHDRAWAL} banks={banks} email={account?.email ?? ""} />
            )}
          </Panel>

          {business && (
            <Panel>
              <h2 className="text-lg font-semibold">{formatPrice(way.total)} on its way</h2>
              <p className="mt-0.5 text-sm text-dash-muted">
                {way.total > 0 ? (
                  "Before the 3% RUS fee and any affiliate commission."
                ) : (
                  <>
                    Money from orders waits here until the buyer confirms delivery. <Link href="/marketplace/sell/orders" className="font-semibold text-dash-accent underline">See orders</Link>
                  </>
                )}
              </p>
              {way.total > 0 && <OnItsWay way={way} />}
            </Panel>
          )}

          <Panel>
            <h2 id="add-money" className="scroll-mt-24 text-lg font-semibold">
              Add money
            </h2>
            <p className="mt-0.5 text-sm text-dash-muted">Pay by card or transfer, then spend it in the shop{business && " or on campaigns"}.</p>
            <AddMoney gateways={gateways} min={MIN_TOPUP} />
          </Panel>
        </div>
      </div>
    </>
  );
}
