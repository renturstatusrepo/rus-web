import Image from "next/image";
import Link from "next/link";
import Icon, { type IconName } from "./icons";

const BUTTON =
  "inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-[10px] px-[18px] text-[15px] font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dash-accent disabled:cursor-wait disabled:opacity-60";

export const BTN = {
  primary: `${BUTTON} bg-dash-accent text-white hover:bg-dash-accent-dark`,
  plain: `${BUTTON} border border-[#c9cee0] bg-white text-dash-ink hover:border-dash-accent hover:text-dash-accent-dark`,
  danger: `${BUTTON} border border-[#e3b4ae] bg-white text-[#9b2417] hover:border-[#9b2417]`,
};

export const FIELD =
  "mt-1.5 min-h-12 w-full rounded-[10px] border border-[#b4bad0] bg-white px-3.5 text-base text-dash-ink focus:border-dash-accent focus:outline-none focus:ring-2 focus:ring-dash-accent/20";

export function ButtonLink({ href, kind = "plain", icon, children, className = "" }: {
  href: string;
  kind?: "primary" | "plain";
  icon?: IconName;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Link href={href} className={`${BTN[kind]} ${className}`}>
      {icon && <Icon name={icon} size={18} />}
      {children}
    </Link>
  );
}

export function PageHead({ title, sub, children }: { title: string; sub?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-[28px] font-bold leading-9 tracking-[-0.02em]">{title}</h1>
        {sub && <p className="mt-0.5 text-[15px] leading-[22px] text-dash-muted">{sub}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2.5">{children}</div>}
    </header>
  );
}

export function Panel({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`min-w-0 rounded-[14px] border border-dash-line bg-white p-4 sm:p-6 ${className}`}>{children}</section>;
}

export function PanelHead({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <h2 className="text-lg font-semibold leading-[26px]">{title}</h2>
      {children}
    </div>
  );
}

export function TextLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="text-sm font-semibold text-dash-accent underline underline-offset-2 hover:text-dash-accent-dark">
      {children}
    </Link>
  );
}

export type Tone = "blue" | "pink" | "green" | "amber" | "grey" | "red";
export const TONE: Record<Tone, string> = {
  blue: "bg-dash-tint text-[#33469a]",
  pink: "bg-[#fcebf4] text-[#b81b74]",
  green: "bg-[#e4f3ea] text-[#14643f]",
  amber: "bg-[#fdf0d9] text-[#855000]",
  grey: "bg-[#ecedf3] text-[#4e536b]",
  red: "bg-[#fbe9e7] text-[#9b2417]",
};

export function Chip({ tone, children }: { tone: Tone; children: React.ReactNode }) {
  return <span className={`inline-block whitespace-nowrap rounded-md px-2 py-[3px] text-[13px] font-semibold leading-[18px] ${TONE[tone]}`}>{children}</span>;
}

export function Meter({ percent, tone = "accent", label }: { percent: number; tone?: "accent" | "amber" | "grey"; label: string }) {
  const fill = { accent: "bg-dash-accent", amber: "bg-[#a86400]", grey: "bg-[#7a80a0]" }[tone];
  return (
    <div role="img" aria-label={label} className="h-2 overflow-hidden rounded bg-[#e3e6f2]">
      <div className={`h-full rounded ${fill}`} style={{ width: `${Math.max(0, Math.min(100, percent))}%` }} />
    </div>
  );
}

export function Thumb({ src, icon = "tag", className = "size-12" }: { src: string | null | undefined; icon?: IconName; className?: string }) {
  return (
    <span className={`relative grid shrink-0 place-items-center overflow-hidden rounded-lg bg-dash-tint text-dash-accent ${className}`}>
      {src ? <Image src={src} alt="" fill sizes="96px" className="object-cover" /> : <Icon name={icon} />}
    </span>
  );
}

export function Empty({ title, children, action }: { title: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="rounded-[14px] border border-dashed border-[#c9cee0] bg-white px-6 py-14 text-center">
      <p className="text-lg font-semibold">{title}</p>
      <p className="mx-auto mt-1.5 max-w-md text-[15px] leading-[22px] text-dash-muted">{children}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Notice({ tone, children }: { tone: "good" | "bad"; children: React.ReactNode }) {
  return (
    <p role={tone === "bad" ? "alert" : "status"} className={`rounded-[10px] px-4 py-3 text-[15px] font-medium ${tone === "bad" ? TONE.red : TONE.green}`}>
      {children}
    </p>
  );
}

/** Filter buttons that are links, so a filtered list can be bookmarked and the back button works. */
export function Filters({ label, items }: { label: string; items: { href: string; label: string; count: number; active: boolean }[] }) {
  return (
    <nav aria-label={label} className="-mx-4 flex gap-2 overflow-x-auto [scrollbar-width:none] px-4 py-0.5 sm:mx-0 sm:flex-wrap sm:px-0">
      {items.map((f) => (
        <Link
          key={f.label}
          href={f.href}
          scroll={false}
          aria-current={f.active ? "page" : undefined}
          className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-[10px] border px-3.5 text-[15px] font-semibold ${
            f.active ? "border-dash-ink bg-dash-ink text-white" : "border-[#c9cee0] bg-white hover:border-dash-accent"
          }`}
        >
          {f.label} <span className="font-medium tabular-nums">{f.count}</span>
        </Link>
      ))}
    </nav>
  );
}

export function Search({ action, label, value, keep }: { action: string; label: string; value: string; keep: Record<string, string | undefined> }) {
  return (
    <form action={action} role="search" className="w-full sm:w-auto">
      {Object.entries(keep).map(([k, v]) => v && <input key={k} type="hidden" name={k} value={v} />)}
      <label className="flex min-h-11 items-center gap-2.5 rounded-[10px] border border-[#c9cee0] bg-white px-3.5 text-dash-muted focus-within:border-dash-accent focus-within:ring-2 focus-within:ring-dash-accent/20">
        <Icon name="search" size={18} />
        <input name="q" type="search" defaultValue={value} placeholder={label} aria-label={label} className="w-full bg-transparent text-base text-dash-ink outline-none sm:w-56" />
      </label>
    </form>
  );
}
