import Image from "next/image";
import Link from "next/link";

/** Colours of the landing page, as Tailwind arbitrary values need them spelled out where they are used. */
export const YELLOW = "#F6C445";
export const PINK = "#B81B74";

export const WRAP = "mx-auto w-full max-w-[1240px] px-6";
export const SECTION = "py-11 md:py-20 xl:py-24";
export const DISPLAY = "font-[family-name:var(--font-display)] font-bold tracking-[-0.025em] text-balance";

export function Heading({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <h2 className={`${DISPLAY} text-[32px] leading-[1.06] md:text-[42px] xl:text-[52px] ${className}`}>{children}</h2>;
}

const tones = {
  ink: "border-[#10132B] bg-[#10132B] text-white hover:bg-[#262B52]",
  white: "border-white bg-white text-[#10132B] hover:bg-white/90",
  outlineInk: "border-[#10132B] text-[#10132B] hover:bg-[#10132B]/10",
  outlineWhite: "border-white text-white hover:bg-white/10",
};
export type Tone = keyof typeof tones;

/** Every big button's size, also used to keep room for one. */
export const CTA_SHAPE = "inline-flex min-h-[52px] items-center justify-center rounded-xl border-2 px-6 text-center text-[17px] font-[650]";

export function Cta({ href, tone = "ink", children }: { href: string; tone?: Tone; children: React.ReactNode }) {
  const className = `${CTA_SHAPE} ${tones[tone]}`;
  return /^https?:/.test(href) ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      {children}
    </a>
  ) : (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}

/** The made-up launch advert, small enough to sit inside a status ring. */
export function MiniAdvert() {
  return (
    <svg aria-hidden="true" viewBox="0 0 100 100" className="block size-full">
      <rect width="100" height="100" fill={YELLOW} />
      <circle cx="37" cy="53" r="22" fill={PINK} />
      <rect x="46" y="31" width="38" height="38" rx="9" fill="#33469A" />
      <path d="M55 50h18M67 43l7 7-7 7" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** A photo that fills its (positioned) parent, or the made-up advert when there is no photo to show. */
export function Photo({ src, alt = "", sizes, priority }: { src?: string | null; alt?: string; sizes: string; priority?: boolean }) {
  if (!src) return <MiniAdvert />;
  return <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className="object-cover" />;
}

/** A status ring: one dash per post, with whatever was posted inside. */
export function StatusRing({
  size,
  posts,
  color,
  className = "",
  style,
  children,
}: {
  size: number;
  posts: number;
  color: string;
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}) {
  const around = 2 * Math.PI * 47;
  const gap = posts > 1 ? 9 : 0;
  return (
    <div data-part className={`absolute ${className}`} style={{ width: size, height: size, ...style }}>
      <svg aria-hidden="true" viewBox="0 0 100 100" className="absolute inset-0 size-full">
        <circle
          cx="50"
          cy="50"
          r="47"
          fill="none"
          stroke={color}
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={posts > 1 ? `${(around / posts - gap).toFixed(1)} ${gap}` : undefined}
          transform="rotate(-80 50 50)"
        />
      </svg>
      <div className="absolute inset-[9%] overflow-hidden rounded-full bg-white">{children}</div>
    </div>
  );
}
