"use client";

import { useRef } from "react";
import { gsap, MOTION_OK, ScrollTrigger, useGSAP } from "./gsap";

const once = (trigger: Element, start = "top 75%") => ({ trigger, start, once: true });

/**
 * The scroll-driven movement of the landing page's sections, found by their data-motion names so the
 * sections themselves stay server-rendered. Each one acts out what its section says; words are never
 * hidden, and without JavaScript, or with reduced motion on, everything is simply in place.
 */
export default function LandingMotion({ children }: { children: React.ReactNode }) {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const all = (name: string) => gsap.utils.toArray<HTMLElement>(`[data-motion="${name}"]`, root.current);
        const parts = (el: Element) => gsap.utils.toArray<HTMLElement>("[data-part]", el);

        // "You post an advert": the post is sent up from below the card
        all("post").forEach((el) => {
          gsap
            .timeline({ scrollTrigger: once(el) })
            .from(el, { y: 150, rotation: -10, duration: 0.8, ease: "back.out(1.5)" })
            .from(parts(el), { scaleX: 0, transformOrigin: "0 50%", duration: 0.45, stagger: 0.12, ease: "power2.out" }, 0.45);
        });
        // "People get paid to watch": one payment after another
        all("payments").forEach((el) => {
          gsap.from(parts(el), { scrollTrigger: once(el), scale: 0.4, autoAlpha: 0, y: 26, transformOrigin: "0 100%", duration: 0.5, stagger: 0.28, delay: 0.2, ease: "back.out(2)" });
        });
        // "They post it on their status": the small statuses come out of the big one
        all("statuses").forEach((el) => {
          const [first, ...rest] = parts(el);
          const from = first.getBoundingClientRect();
          const tl = gsap.timeline({ scrollTrigger: once(el), delay: 0.35 });
          tl.from(first, { scale: 0, rotation: -120, duration: 0.7, ease: "back.out(1.4)" });
          rest.forEach((ring) => {
            const to = ring.getBoundingClientRect();
            tl.from(
              ring,
              { x: from.left + from.width / 2 - to.left - to.width / 2, y: from.top + from.height / 2 - to.top - to.height / 2, scale: 0, duration: 0.7, ease: "back.out(1.4)" },
              "-=0.42",
            );
          });
        });
        // "You see what worked": the chart climbs
        all("chart").forEach((el) => {
          gsap.from(parts(el), { scrollTrigger: once(el), scaleY: 0, transformOrigin: "50% 100%", duration: 0.7, stagger: 0.09, delay: 0.5, ease: "power3.out" });
        });

        // Three adverts are dealt from one pile
        all("deal").forEach((el) => {
          const cards = parts(el);
          const middle = cards[1]?.offsetLeft ?? 0;
          gsap.from(cards, {
            scrollTrigger: { trigger: el, start: "top 90%", end: "top 35%", scrub: 0.6 },
            x: (i: number) => middle - cards[i].offsetLeft,
            y: 60,
            rotation: 0,
            ease: "power1.out",
          });
        });

        // Prices are compared by length, so the lengths are what moves: the cheapest finishes first
        all("bars").forEach((el) => {
          gsap.from(parts(el), { scrollTrigger: once(el), scaleX: 0, transformOrigin: "0 50%", duration: (i: number) => 0.4 + i * 1.1, ease: "power2.out" });
        });

        // The dashboard is lifted to face the reader
        all("lift").forEach((el) => {
          gsap.from(el, {
            scrollTrigger: { trigger: el, start: "top 95%", end: "top 30%", scrub: 0.5 },
            rotationX: 24,
            scale: 0.93,
            transformPerspective: 1400,
            transformOrigin: "50% 100%",
            ease: "none",
          });
        });

        // Products are set out on the shelf row by row
        const tiles = all("tile");
        if (tiles.length) {
          gsap.set(tiles, { y: 44, autoAlpha: 0 });
          ScrollTrigger.batch(tiles, {
            start: "top 92%",
            once: true,
            onEnter: (batch) => gsap.to(batch, { y: 0, autoAlpha: 1, duration: 0.6, stagger: 0.08, ease: "power3.out", clearProps: "transform,opacity,visibility" }),
          });
        }

        // Earnings add up
        const counters = all("count").map((el) => {
          const text = el.textContent ?? "";
          const n = { value: 0 };
          gsap.to(n, {
            scrollTrigger: once(el, "top 85%"),
            value: Number(text.replace(/[^\d.]/g, "")),
            duration: 1.1,
            ease: "power2.out",
            onUpdate: () => {
              el.textContent = `₦${Math.round(n.value).toLocaleString("en-NG")}`;
            },
            onComplete: () => {
              el.textContent = text;
            },
          });
          return () => {
            el.textContent = text;
          };
        });
        return () => counters.forEach((restore) => restore());
      });
    },
    { scope: root },
  );

  return (
    <main ref={root} className="flex-1">
      {children}
    </main>
  );
}
