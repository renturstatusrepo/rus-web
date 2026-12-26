"use client";

import { useRef, useState } from "react";
import { formatPrice } from "@/lib/format";
import { MIN_BUDGET, MIN_REWARD, REWARD_SHARE } from "@/lib/campaign-fields";
import { gsap, MOTION_OK, REDUCED_MOTION, useGSAP } from "./gsap";
import { Heading, PINK, SECTION, WRAP, YELLOW } from "./ui";

const formats = [
  { value: "link", label: "Link", result: "paid visits to your link" },
  { value: "image", label: "Photo", result: "people who see your photo" },
  { value: "video", label: "Video", result: "people who watch your video" },
] as const;

const MAX_SHARING = 50;
const MAX_FRIENDS = 200;

const count = (n: number) => n.toLocaleString("en-NG");

// Nine sharers around the advert, nine friends around each sharer. Rounded so server and browser agree.
const round = (n: number) => Math.round(n * 10) / 10;
const sharers = Array.from({ length: 9 }, (_, k) => {
  const angle = (2 * Math.PI * k) / 9 - 1.2;
  return {
    x: round(300 + 128 * Math.cos(angle)),
    y: round(300 + 128 * Math.sin(angle)),
    friends: Array.from({ length: 9 }, (_, j) => {
      const a = angle + (j - 4) * 0.072;
      const r = 232 + ((j * 37) % 5) * 13;
      return { x: round(300 + r * Math.cos(a)), y: round(300 + r * Math.sin(a)), r: 5 + (j % 3) * 1.8, white: (j + k) % 4 === 0 };
    }),
  };
});

// Who lights up first as a slider rises: sharers from all sides, friends from the middle outwards
const SHARER_ORDER = [0, 4, 7, 2, 5, 8, 1, 3, 6];
const FRIEND_ORDER = [4, 3, 5, 2, 6, 1, 7, 0, 8];
/** How many of nine to light for a slider's place in its range. The curve keeps low settings visible. */
const lit = (value: number, max: number) => Math.max(1, Math.round(9 * Math.sqrt(value / max)));

/** One advert spreading. The sliders light more sharers and friends, and views keep running outwards. */
function SpreadPicture({ sharing, friends }: { sharing: number; friends: number }) {
  const root = useRef<SVGSVGElement>(null);
  const sharersOn = new Set(SHARER_ORDER.slice(0, lit(sharing, MAX_SHARING)));
  const friendsOn = new Set(FRIEND_ORDER.slice(0, lit(friends, MAX_FRIENDS)));
  const shade = (on: boolean) => `transition-opacity duration-500 motion-reduce:transition-none ${on ? "" : "opacity-30"}`;

  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        const pop = { scale: 0, transformOrigin: "50% 50%", ease: "back.out(2)" };
        gsap
          .timeline({ scrollTrigger: { trigger: root.current, start: "top 70%", once: true } })
          .from("[data-hub]", { ...pop, duration: 0.6 })
          .from("[data-first]", { strokeDashoffset: 1, duration: 0.6, stagger: 0.05, ease: "power2.inOut" }, 0.3)
          .from("[data-sharer]", { ...pop, duration: 0.45, stagger: 0.05 }, 0.65)
          .from("[data-second]", { strokeDashoffset: 1, duration: 0.5, stagger: 0.008, ease: "power1.out" }, 0.95)
          .from("[data-friend]", { ...pop, duration: 0.4, stagger: 0.008 }, 1.15)
          .from("[data-view]", { autoAlpha: 0, duration: 0.3 }, 2);

        const views = gsap.timeline({ scrollTrigger: { trigger: root.current, start: "top bottom", end: "bottom top", toggleActions: "play pause resume pause" } });
        gsap.utils.toArray<SVGCircleElement>("[data-view]", root.current).forEach((dot, i) => {
          const s = sharers[Math.floor(i / 2)];
          const f = s.friends[FRIEND_ORDER[i % 2]];
          views.add(
            gsap
              .timeline({ repeat: -1, repeatDelay: 0.7 })
              .to(dot, { attr: { cx: s.x, cy: s.y }, duration: 0.9, ease: "power1.in" })
              .to(dot, { attr: { cx: f.x, cy: f.y }, duration: 0.7, ease: "power1.out" }, "+=0.15"),
            i * 0.23,
          );
        });
      });
    },
    { scope: root },
  );

  return (
    <svg
      ref={root}
      role="img"
      aria-label="One advert reaching the people who share it, then the people who see their statuses"
      viewBox="0 0 600 600"
      className="mx-auto block w-full max-w-[560px] overflow-visible"
    >
      {sharers.map((s, k) => (
        <g key={`${s.x},${s.y}`} className={shade(sharersOn.has(k))}>
          <path data-first d={`M300 300L${s.x} ${s.y}`} stroke={YELLOW} strokeWidth="3" pathLength={1} strokeDasharray="1" />
          {s.friends.map((f, j) => (
            <g key={`${f.x},${f.y}`} className={shade(friendsOn.has(j))}>
              <path data-second d={`M${s.x} ${s.y}L${f.x} ${f.y}`} stroke="#6A75B5" strokeWidth="1.4" pathLength={1} strokeDasharray="1" />
              <circle data-friend cx={f.x} cy={f.y} r={f.r} fill={f.white ? "#fff" : "#A9E2F8"} />
            </g>
          ))}
          <g className={`motion-reduce:hidden ${sharersOn.has(k) ? "" : "invisible"}`}>
            <circle data-view cx="300" cy="300" r="5" fill="#fff" />
            <circle data-view cx="300" cy="300" r="5" fill="#fff" />
          </g>
          <g data-sharer>
            <circle cx={s.x} cy={s.y} r="19" fill="#0D1030" stroke={YELLOW} strokeWidth="5" />
            <circle cx={s.x} cy={s.y} r="10" fill={PINK} />
          </g>
        </g>
      ))}
      <g data-hub>
        <circle cx="300" cy="300" r="62" fill={YELLOW} />
        <text x="300" y="294" textAnchor="middle" fontSize="19" fontWeight="700" fill="#10132B">
          Your
        </text>
        <text x="300" y="318" textAnchor="middle" fontSize="19" fontWeight="700" fill="#10132B">
          advert
        </text>
      </g>
    </svg>
  );
}

/** A figure that rolls to its new value. The start value is all React renders; GSAP writes the rest. */
function Rolling({ value, prefix = "" }: { value: number; prefix?: string }) {
  const el = useRef<HTMLSpanElement>(null);
  const shown = useRef({ n: value });
  const [first] = useState(`${prefix}${count(value)}`);

  useGSAP(
    () => {
      const still = window.matchMedia(REDUCED_MOTION).matches;
      gsap.to(shown.current, {
        n: value,
        duration: still ? 0 : 0.45,
        ease: "power2.out",
        overwrite: true,
        onUpdate: () => {
          if (el.current) el.current.textContent = `${prefix}${count(Math.round(shown.current.n))}`;
        },
      });
    },
    { dependencies: [value, prefix] },
  );

  return (
    <span ref={el} aria-hidden="true">
      {first}
    </span>
  );
}

function Slider(props: { id: string; label: string; shown: string; value: number; min: number; max: number; step: number; onChange: (n: number) => void }) {
  const { id, label, shown, onChange, ...range } = props;
  return (
    <div>
      <div className="flex justify-between gap-3 leading-6 font-semibold">
        <label htmlFor={id}>{label}</label>
        <span className="tabular-nums">{shown}</span>
      </div>
      <input
        id={id}
        type="range"
        aria-valuetext={shown}
        onChange={(e) => onChange(Number(e.target.value))}
        className="m-0 h-11 w-full cursor-pointer accent-[#F6C445]"
        {...range}
      />
    </div>
  );
}

export default function ReachCalculator() {
  const [format, setFormat] = useState<(typeof formats)[number]>(formats[0]);
  const [budget, setBudget] = useState(10_000);
  const [sharing, setSharing] = useState(10);
  const [friends, setFriends] = useState(50);

  const paid = Math.floor((budget * REWARD_SHARE) / MIN_REWARD[format.value]);
  const seen = Math.floor((paid * sharing) / 100) * friends;
  const figure = "text-[44px] leading-none font-bold tracking-[-0.045em] tabular-nums xl:text-[72px]";

  return (
    <section id="calculator" className="scroll-mt-0 bg-[#0D1030] text-white">
      <div className={`${WRAP} ${SECTION} grid items-center gap-10 lg:grid-cols-[1fr_1.1fr] lg:gap-16`}>
        <SpreadPicture sharing={sharing} friends={friends} />
        <div className="flex min-w-0 flex-col gap-6">
          <Heading>You pay for the viewers. Their friends come on top.</Heading>
          <div className="grid grid-cols-2 gap-5">
            <p aria-live="polite" className="sr-only">
              {count(paid)} {format.result}, and {count(seen)} could see it on a status, at no extra cost
            </p>
            <div className="min-w-0">
              <div className={figure}>
                <Rolling value={paid} />
              </div>
              <div aria-hidden="true" className="mt-2 text-[17px] leading-6">{format.result}</div>
            </div>
            <div className="min-w-0">
              <div className={`${figure} text-[#F6C445]`}>
                <Rolling value={seen} prefix="+" />
              </div>
              <div aria-hidden="true" className="mt-2 text-[17px] leading-6">could see it on a status, at no extra cost</div>
            </div>
          </div>
          <div role="group" aria-label="Advert type" className="flex gap-2">
            {formats.map((f) => {
              const on = f.value === format.value;
              return (
                <button
                  key={f.value}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setFormat(f)}
                  className={`min-h-12 flex-1 cursor-pointer rounded-xl border-2 px-2 font-bold ${on ? "border-[#F6C445] bg-[#F6C445] text-[#10132B]" : "border-[#5A6190] hover:border-white"}`}
                >
                  {f.label} {formatPrice(MIN_REWARD[f.value])}
                </button>
              );
            })}
          </div>
          <div className="flex flex-col gap-1">
            <Slider id="reach-budget" label="Your budget" shown={formatPrice(budget)} value={budget} min={MIN_BUDGET} max={100_000} step={500} onChange={setBudget} />
            <Slider id="reach-sharing" label="Viewers who post it" shown={`${sharing}%`} value={sharing} min={5} max={MAX_SHARING} step={5} onChange={setSharing} />
            <Slider id="reach-friends" label="People who see each status" shown={count(friends)} value={friends} min={10} max={MAX_FRIENDS} step={10} onChange={setFriends} />
          </div>
          <p className="text-[15px] leading-[23px] text-[#BDC2DC]">
            An example at the lowest reward. Move the sliders to match your guess. When someone watches through a shared link,
            that view and the sharer’s reward come from your budget.
          </p>
        </div>
      </div>
    </section>
  );
}
