"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { formatPrice } from "@/lib/format";
import { MIN_REWARD, REWARD_SHARE } from "@/lib/campaign-fields";
import type { ProductSummary } from "@/lib/marketplace";
import { Cta, DISPLAY, MiniAdvert, Photo, PINK, StatusRing, WRAP, YELLOW, type Tone } from "./ui";

type Showcase = Pick<ProductSummary, "title" | "price" | "image"> | undefined;

type Slide = {
  tab: string;
  section: string;
  /** Ring colours that show up on this background */
  rings: [string, string];
  tones: [Tone, Tone];
  title: string;
  body: string;
  actions: [string, string][];
};

const slides: Slide[] = [
  {
    tab: "Startups",
    section: "bg-[#33469A] text-white",
    rings: [YELLOW, "#fff"],
    tones: ["white", "outlineWhite"],
    title: "Get your startup in front of real people.",
    body: "People watch your advert, then post it on their status and social media. They earn when their friends watch, so it keeps moving.",
    actions: [["Launch a campaign", "/campaigns/new"], ["See what a budget buys", "#calculator"]],
  },
  {
    tab: "Sellers",
    section: "bg-[#A9E2F8] text-[#10132B]",
    rings: [PINK, "#0D1030"],
    tones: ["ink", "outlineInk"],
    title: "Open a store. Then send people to it.",
    body: "List your products, advertise them and get paid to your bank, all from one dashboard.",
    actions: [["Open your store", "/marketplace/sell"], ["See the dashboard", "#sellers"]],
  },
  {
    tab: "Earners",
    section: "bg-[#A8176A] text-white",
    rings: [YELLOW, "#fff"],
    tones: ["white", "outlineWhite"],
    title: "Get paid to watch adverts and share them.",
    body: "Earn when you watch. Post your link on your status, and earn again each time someone watches through it.",
    actions: [["Start watching", "/drops"], ["How earning works", "#earn"]],
  },
  {
    tab: "Shoppers",
    section: "bg-[#0D1030] text-white",
    rings: [YELLOW, "#fff"],
    tones: ["white", "outlineWhite"],
    title: "Shop straight from Nigerian sellers.",
    body: "Fashion, food, gadgets, books and more. Your money is held until you confirm the order arrived.",
    actions: [["Shop the marketplace", "/marketplace"], ["Sell on RUS", "/marketplace/sell"]],
  },
];

// Status rings around the phone: x is measured from the centre of the picture. `strong` takes the first ring colour.
const rings = [
  { x: -300, y: 18, size: 120, posts: 3, strong: true },
  { x: 170, y: -6, size: 104, posts: 2 },
  { x: -262, y: 236, size: 86, posts: 1 },
  { x: 186, y: 190, size: 150, posts: 4, strong: true },
  { x: -300, y: 420, size: 150, posts: 5 },
  { x: 150, y: 440, size: 116, posts: 3 },
  { x: -196, y: 570, size: 64, posts: 1, strong: true },
  { x: 262, y: 96, size: 60, posts: 1, strong: true },
];

const EXAMPLE_BUDGET = 10_000;
const visits = Math.floor((EXAMPLE_BUDGET * REWARD_SHARE) / MIN_REWARD.link);

function Toast({ title, body }: { title: string; body: string }) {
  return (
    <div className="absolute inset-x-3.5 bottom-3.5 rounded-[14px] bg-white px-4 py-3.5 text-[#10132B]">
      <div className="line-clamp-2 text-[17px] leading-6 font-bold">{title}</div>
      <div className="text-sm leading-5 text-[#5A6080]">{body}</div>
    </div>
  );
}

function LaunchAdvert() {
  return (
    <div className="absolute inset-0 bg-[#F6C445] px-6 pt-24 text-[#10132B]">
      <div className={`${DISPLAY} text-[58px] leading-[0.95]`}>We just launched.</div>
      <p className="mt-4 text-[17px] leading-6 font-medium">The app that does the thing you hate doing.</p>
      <svg aria-hidden="true" viewBox="0 0 280 160" className="mt-4 block w-full">
        <circle cx="70" cy="92" r="62" fill={PINK} />
        <rect x="118" y="26" width="118" height="118" rx="26" fill="#33469A" />
        <path d="M150 85h54M184 64l22 21-22 21" fill="none" stroke="#fff" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

export default function Hero({ products }: { products: ProductSummary[] }) {
  const [active, setActive] = useState(0);
  const slide = slides[active];
  // Startups see a made-up launch advert; everyone else sees something really for sale
  const product: Showcase = active === 0 || products.length === 0 ? undefined : products[(active - 1) % products.length];
  const named = product ? `${product.title}, ${formatPrice(product.price)}` : null;
  const toast = [
    { title: `${visits} visits for ${formatPrice(EXAMPLE_BUDGET)}`, body: `The most a link advert can bring, at ${formatPrice(MIN_REWARD.link)} each` },
    { title: named ?? "Your product here", body: "Advertise it to buyers in the states you choose" },
    { title: `+${formatPrice(MIN_REWARD.video)} to your wallet`, body: "For watching a video advert" },
    { title: named ?? "Sellers across Nigeria", body: "Your money is held until you confirm delivery" },
  ][active];

  return (
    <section id="top" className={`overflow-hidden transition-colors duration-300 motion-reduce:transition-none ${slide.section}`}>
      <div className={`${WRAP} flex flex-col gap-12 pt-7 pb-10 lg:flex-row lg:items-center lg:gap-16 lg:pt-12 lg:pb-16`}>
        <div className="relative z-10 min-w-0 flex-1">
          <div role="group" aria-label="Who are you?" className="mb-6 flex max-w-[520px] gap-2.5 lg:mb-11">
            {slides.map((s, i) => (
              <button
                key={s.tab}
                type="button"
                aria-pressed={i === active}
                onClick={() => setActive(i)}
                className={`min-h-12 min-w-0 flex-1 cursor-pointer text-left text-[15px] sm:text-base ${i === active ? "font-bold" : "font-medium"}`}
              >
                <span aria-hidden="true" className={`mb-2.5 block h-[5px] rounded-[3px] bg-current ${i === active ? "" : "opacity-35"}`} />
                {s.tab}
              </button>
            ))}
          </div>

          <div aria-live="polite" className="lg:min-h-[420px]">
            <h1 className={`${DISPLAY} text-[44px] leading-[0.98] md:text-[60px] xl:text-[78px]`}>{slide.title}</h1>
            <p className="mt-6 max-w-[34em] text-xl leading-[30px] text-pretty">{slide.body}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              {slide.actions.map(([label, href], i) => (
                <Cta key={label} href={href} tone={slide.tones[i]}>
                  {label}
                </Cta>
              ))}
            </div>
            {slide.tab !== "Shoppers" && (
              <p className="mt-5 text-[17px] leading-[26px]">
                Just here to shop?{" "}
                <Link href="/marketplace" className="font-bold underline underline-offset-4">
                  Go to the marketplace
                </Link>
              </p>
            )}
          </div>
        </div>

        <div className="relative flex h-[640px] min-w-0 items-center justify-center lg:w-[44%] lg:flex-none">
          <div aria-hidden="true" className="absolute inset-0">
            {rings.map((r) => (
              <StatusRing
                key={`${r.x},${r.y}`}
                size={r.size}
                posts={r.posts}
                color={slide.rings[r.strong ? 0 : 1]}
                // On small laptops the picture sits close to the text, so only the right-hand rings fit
                className={r.x < 0 ? "lg:max-xl:hidden" : ""}
                style={{ left: `calc(50% + ${r.x}px)`, top: r.y }}
              >
                {product ? <Photo src={product.image} sizes="150px" /> : <MiniAdvert />}
              </StatusRing>
            ))}
          </div>

          <div className="relative h-[600px] w-[324px] max-w-full overflow-hidden rounded-[40px] border-[10px] border-[#05071A] bg-[#05071A]">
            {product ? <Photo src={product.image} alt={product.title} sizes="324px" /> : <LaunchAdvert />}
            <Toast {...toast} />
            <div className="absolute inset-x-0 top-0 bg-gradient-to-b from-[#05071A]/75 to-transparent px-3.5 pt-3.5 pb-6">
              <div aria-hidden="true" className="flex gap-1">
                {slides.map((s, i) => (
                  <span key={s.tab} className={`h-[3px] flex-1 rounded-sm ${i <= active ? "bg-white" : "bg-white/40"}`} />
                ))}
              </div>
              <div className="mt-3 flex items-center gap-2.5 text-sm font-semibold text-white">
                <Image src="/logo-192.webp" alt="" width={30} height={30} />
                RUS advert
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
