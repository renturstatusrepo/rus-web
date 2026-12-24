"use client";

import { useState } from "react";
import { formatPrice } from "@/lib/format";
import { MIN_BUDGET, MIN_REWARD, REWARD_SHARE } from "@/lib/campaign-fields";
import { Heading, PINK, SECTION, WRAP, YELLOW } from "./ui";

const formats = [
  { value: "link", label: "Link", result: "paid visits to your link" },
  { value: "image", label: "Photo", result: "people who see your photo" },
  { value: "video", label: "Video", result: "people who watch your video" },
] as const;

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

function SpreadPicture() {
  return (
    <svg
      role="img"
      aria-label="One advert reaching the people who share it, then the people who see their statuses"
      viewBox="0 0 600 600"
      className="mx-auto block w-full max-w-[560px]"
    >
      {sharers.map((s) => (
        <g key={`${s.x},${s.y}`}>
          <path d={`M300 300L${s.x} ${s.y}`} stroke={YELLOW} strokeWidth="3" />
          {s.friends.map((f) => (
            <g key={`${f.x},${f.y}`}>
              <path d={`M${s.x} ${s.y}L${f.x} ${f.y}`} stroke="#4A5490" strokeWidth="1.2" />
              <circle cx={f.x} cy={f.y} r={f.r} fill={f.white ? "#fff" : "#A9E2F8"} />
            </g>
          ))}
          <circle cx={s.x} cy={s.y} r="19" fill="#0D1030" stroke={YELLOW} strokeWidth="5" />
          <circle cx={s.x} cy={s.y} r="10" fill={PINK} />
        </g>
      ))}
      <circle cx="300" cy="300" r="62" fill={YELLOW} />
      <text x="300" y="294" textAnchor="middle" fontSize="19" fontWeight="700" fill="#10132B">
        Your
      </text>
      <text x="300" y="318" textAnchor="middle" fontSize="19" fontWeight="700" fill="#10132B">
        advert
      </text>
    </svg>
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
        <SpreadPicture />
        <div className="flex min-w-0 flex-col gap-6">
          <Heading>You pay for the viewers. Their friends come on top.</Heading>
          <div aria-live="polite" className="grid grid-cols-2 gap-5">
            <div className="min-w-0">
              <div className={figure}>{count(paid)}</div>
              <div className="mt-2 text-[17px] leading-6">{format.result}</div>
            </div>
            <div className="min-w-0">
              <div className={`${figure} text-[#F6C445]`}>+{count(seen)}</div>
              <div className="mt-2 text-[17px] leading-6">could see it on a status, at no extra cost</div>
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
            <Slider id="reach-sharing" label="Viewers who post it" shown={`${sharing}%`} value={sharing} min={5} max={50} step={5} onChange={setSharing} />
            <Slider id="reach-friends" label="People who see each status" shown={count(friends)} value={friends} min={10} max={200} step={10} onChange={setFriends} />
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
