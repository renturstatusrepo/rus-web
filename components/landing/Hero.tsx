"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { formatPrice } from "@/lib/format";
import { MIN_REWARD, REWARD_SHARE } from "@/lib/campaign-fields";
import type { ProductSummary } from "@/lib/marketplace";
import { gsap, MOTION_OK, ScrollTrigger, SplitText, useGSAP } from "./gsap";
import { Cta, CTA_SHAPE, DISPLAY, MiniAdvert, Photo, PINK, StatusRing, WRAP, YELLOW, type Tone } from "./ui";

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

/** The middle of the phone, measured like the rings: they come out of it when the page opens. */
const PHONE_MIDDLE = 320;
/** How long each advert stays up, as a status does. */
const SECONDS = 7;

const EXAMPLE_BUDGET = 10_000;
const visits = Math.floor((EXAMPLE_BUDGET * REWARD_SHARE) / MIN_REWARD.link);

function Toast({ title, body }: { title: string; body: string }) {
  return (
    <div data-toast className="absolute inset-x-3.5 bottom-3.5 rounded-[14px] bg-white px-4 py-3.5 text-[#10132B]">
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

/** A slide's words, laid out but unseen, so the page below never jumps when the advert changes. */
function RoomFor({ slide }: { slide: Slide }) {
  return (
    <div aria-hidden="true" className="invisible [grid-area:1/1]">
      <div className={TITLE}>{slide.title}</div>
      <div className={BODY}>{slide.body}</div>
      <div className={ACTIONS}>
        {slide.actions.map(([label]) => (
          <span key={label} className={CTA_SHAPE}>
            {label}
          </span>
        ))}
      </div>
      {slide.tab !== "Shoppers" && <div className={ASIDE}>Just here to shop? Go to the marketplace</div>}
    </div>
  );
}

const TITLE = `${DISPLAY} text-[44px] leading-[0.98] md:text-[60px] xl:text-[78px]`;
const BODY = "mt-6 max-w-[34em] text-xl leading-[30px] text-pretty";
const ACTIONS = "mt-8 flex flex-wrap gap-3";
const ASIDE = "mt-5 text-[17px] leading-[26px]";

export default function Hero({ products }: { products: ProductSummary[] }) {
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(true);
  const root = useRef<HTMLElement>(null);
  const shown = useRef(0);
  const reading = useRef(false);
  const clock = useRef<gsap.core.Tween | null>(null);
  const hold = (on: boolean) => {
    reading.current = on;
    clock.current?.paused(on);
  };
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

  // Always on: the rings drift, turn, and lean away from the pointer
  useGSAP(
    (_, contextSafe) => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const drift = gsap.timeline({ scrollTrigger: { trigger: root.current, start: "top bottom", end: "bottom top", toggleActions: "play pause resume pause" } });
        gsap.utils.toArray<HTMLElement>("[data-ring]", root.current).forEach((ring, i) => {
          drift
            .to(ring, { y: i % 2 ? 14 : -14, duration: 2.6 + (i % 3) * 0.7, repeat: -1, yoyo: true, ease: "sine.inOut" }, 0)
            .to(ring.querySelector("svg"), { rotation: i % 2 ? -360 : 360, duration: 26 + i * 4, repeat: -1, ease: "none" }, 0);
        });
      });
      mm.add(`${MOTION_OK} and (hover: hover) and (pointer: fine)`, () => {
        const layers = gsap.utils.toArray<HTMLElement>("[data-depth]", root.current).map((el) => ({
          depth: Number(el.dataset.depth),
          x: gsap.quickTo(el, "x", { duration: 0.9, ease: "power3" }),
          y: gsap.quickTo(el, "y", { duration: 0.9, ease: "power3" }),
        }));
        const move = contextSafe!((e: PointerEvent) => {
          const dx = e.clientX / window.innerWidth - 0.5;
          const dy = e.clientY / window.innerHeight - 0.5;
          layers.forEach((l) => {
            l.x(dx * l.depth);
            l.y(dy * l.depth);
          });
        });
        const section = root.current;
        section?.addEventListener("pointermove", move);
        return () => section?.removeEventListener("pointermove", move);
      });
    },
    { scope: root },
  );

  // A new advert: it slides on to the phone, then turns up on everyone's status
  useGSAP(
    () => {
      if (shown.current === active) return;
      shown.current = active;
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const words = SplitText.create("[data-title]", { type: "lines", mask: "lines" });
        gsap
          .timeline({ onComplete: () => words.revert() })
          .from("[data-advert]", { xPercent: 100, duration: 0.55, ease: "expo.out" }, 0)
          .from(words.lines, { yPercent: 105, duration: 0.65, stagger: 0.07, ease: "power4.out" }, 0)
          .from("[data-words]", { y: 18, autoAlpha: 0, duration: 0.5, ease: "power2.out" }, 0.18)
          .from("[data-toast]", { yPercent: 130, duration: 0.55, ease: "back.out(1.3)" }, 0.35)
          .fromTo("[data-pop]", { scale: 0.72 }, { scale: 1, duration: 0.7, stagger: { each: 0.05, from: "random" }, ease: "back.out(2.6)" }, 0.2);
      });
    },
    { scope: root, dependencies: [active], revertOnUpdate: true },
  );

  // The bars fill like a status's, then the next advert comes on
  useGSAP(
    () => {
      if (!playing) return;
      gsap.matchMedia().add(MOTION_OK, () => {
        clock.current = gsap.fromTo(
          "[data-fill=on]",
          { scaleX: 0 },
          { scaleX: 1, duration: SECONDS, ease: "none", paused: reading.current, onComplete: () => setActive((i) => (i + 1) % slides.length) },
        );
        ScrollTrigger.create({
          trigger: root.current,
          start: "top bottom",
          end: "bottom 30%",
          onToggle: (self) => clock.current?.paused(!self.isActive || reading.current),
        });
        return () => {
          clock.current = null;
        };
      });
    },
    { scope: root, dependencies: [active, playing], revertOnUpdate: true },
  );

  return (
    <section ref={root} id="top" className={`overflow-hidden transition-colors duration-300 motion-reduce:transition-none ${slide.section}`}>
      <div className={`${WRAP} flex flex-col gap-12 pt-7 pb-10 lg:flex-row lg:items-center lg:gap-16 lg:pt-12 lg:pb-16`}>
        <div className="relative z-10 min-w-0 flex-1">
          <div role="group" aria-label="Who are you?" className="mb-6 flex max-w-[570px] items-start gap-2.5 lg:mb-11">
            {slides.map((s, i) => (
              <button
                key={s.tab}
                type="button"
                aria-pressed={i === active}
                onClick={() => {
                  setPlaying(false);
                  setActive(i);
                }}
                className={`min-h-12 min-w-0 flex-1 cursor-pointer text-left text-[15px] sm:text-base ${i === active ? "font-bold" : "font-medium"}`}
              >
                <span aria-hidden="true" className="relative mb-2.5 block h-[5px] overflow-hidden rounded-[3px]">
                  <span className="absolute inset-0 bg-current opacity-35" />
                  <span key={`${i === active}`} data-fill={i === active ? "on" : undefined} className={`absolute inset-0 origin-left bg-current ${i === active ? "" : "scale-x-0"}`} />
                </span>
                {s.tab}
              </button>
            ))}
            <button
              type="button"
              aria-label={playing ? "Pause the adverts" : "Play the adverts"}
              onClick={() => setPlaying(!playing)}
              className="-mt-2 grid size-11 shrink-0 cursor-pointer place-items-center rounded-full hover:bg-current/15 motion-reduce:hidden"
            >
              <svg aria-hidden="true" viewBox="0 0 20 20" className="size-5" fill="currentColor">
                {playing ? <path d="M5 3.5h3.5v13H5zM11.5 3.5H15v13h-3.5z" /> : <path d="M5.5 3v14l11-7z" />}
              </svg>
            </button>
          </div>

          <div className="grid">
            {slides.map((s) => (
              <RoomFor key={s.tab} slide={s} />
            ))}
            {/* Someone reading or about to press a button isn't hurried on to the next advert */}
            <div
              aria-live={playing ? "off" : "polite"}
              className="[grid-area:1/1]"
              onPointerEnter={(e) => e.pointerType === "mouse" && hold(true)}
              onPointerLeave={() => hold(false)}
              onFocus={() => hold(true)}
              onBlur={() => hold(false)}
            >
              <h1 key={slide.tab} data-title className={TITLE}>
                {slide.title}
              </h1>
              <div data-words>
                <p className={BODY}>{slide.body}</p>
                <div className={ACTIONS}>
                  {slide.actions.map(([label, href], i) => (
                    <Cta key={label} href={href} tone={slide.tones[i]}>
                      {label}
                    </Cta>
                  ))}
                </div>
                {slide.tab !== "Shoppers" && (
                  <p className={ASIDE}>
                    Just here to shop?{" "}
                    <Link href="/marketplace" className="font-bold underline underline-offset-4">
                      Go to the marketplace
                    </Link>
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="relative flex h-[640px] min-w-0 items-center justify-center lg:w-[44%] lg:flex-none">
          <div aria-hidden="true" className="absolute inset-0">
            {rings.map((r, i) => (
              // Four layers, one per movement: lean, drift, the opening burst (CSS, so it needs no script), and the pop
              <div
                key={`${r.x},${r.y}`}
                data-depth={r.size * -0.4}
                // On small laptops the picture sits close to the text, so only the right-hand rings fit
                className={`absolute ${r.x < 0 ? "lg:max-xl:hidden" : ""}`}
                style={{ left: `calc(50% + ${r.x}px)`, top: r.y, width: r.size, height: r.size }}
              >
                <div data-ring className="size-full">
                  <div
                    className="landing-burst size-full"
                    style={{ "--from-x": `${-r.x - r.size / 2}px`, "--from-y": `${PHONE_MIDDLE - r.y - r.size / 2}px`, animationDelay: `${150 + i * 70}ms` } as React.CSSProperties}
                  >
                    <div data-pop className="size-full">
                      <StatusRing size={r.size} posts={r.posts} color={slide.rings[r.strong ? 0 : 1]}>
                        {product ? <Photo src={product.image} sizes="150px" /> : <MiniAdvert />}
                      </StatusRing>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="relative h-[600px] w-[324px] max-w-full overflow-hidden rounded-[40px] border-[10px] border-[#05071A] bg-[#05071A]">
            <div key={active} data-advert className="absolute inset-0">
              {product ? <Photo src={product.image} alt={product.title} sizes="324px" /> : <LaunchAdvert />}
            </div>
            <Toast {...toast} />
            <div className="absolute inset-x-0 top-0 bg-gradient-to-b from-[#05071A]/75 to-transparent px-3.5 pt-3.5 pb-6">
              <div aria-hidden="true" className="flex gap-1">
                {slides.map((s, i) => (
                  <span key={s.tab} className="relative h-[3px] flex-1 overflow-hidden rounded-sm bg-white/40">
                    <span key={`${i === active}`} data-fill={i === active ? "on" : undefined} className={`absolute inset-0 origin-left bg-white ${i <= active ? "" : "scale-x-0"}`} />
                  </span>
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
