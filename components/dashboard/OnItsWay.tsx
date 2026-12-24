import { plural, type onItsWay } from "@/lib/dashboard";
import { formatPrice } from "@/lib/format";

/** Paid for by buyers, not in the wallet yet. */
export default function OnItsWay({ way }: { way: ReturnType<typeof onItsWay> }) {
  const rows = [
    ["To ship", way.toShip],
    ["On the way", way.shipped],
    ["Waiting for the buyer to confirm", way.delivered],
  ] as const;
  return (
    <ul className="-mb-3 mt-1.5 divide-y divide-dash-line">
      {rows.map(([label, g]) => (
        <li key={label} className="flex items-center justify-between gap-3 py-[11px]">
          <div>
            <p className="text-[15px] font-semibold leading-5">{label}</p>
            <p className="text-[13px] leading-[18px] text-dash-muted">{plural(g.count, "order")}</p>
          </div>
          <strong className="text-base font-semibold tabular-nums">{formatPrice(g.amount)}</strong>
        </li>
      ))}
    </ul>
  );
}
