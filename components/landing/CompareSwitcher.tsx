"use client";

import { useState } from "react";
import type { CompareRow } from "./Compare";

/** The comparison on narrow screens, where four columns don't fit: RUS beside one option at a time. */
export default function CompareSwitcher({ options, rows }: { options: string[]; rows: CompareRow[] }) {
  const [picked, setPicked] = useState(0);

  return (
    <div className="flex flex-col gap-3.5 lg:hidden">
      <div role="group" aria-label="Compare RUS with" className="flex flex-wrap gap-2">
        {options.map((o, i) => (
          <button
            key={o}
            type="button"
            aria-pressed={i === picked}
            onClick={() => setPicked(i)}
            className={`min-h-11 cursor-pointer rounded-[10px] border px-3.5 text-[15px] font-semibold ${i === picked ? "border-[#10132B] bg-[#10132B] text-white" : "border-[#C9CEE0] bg-white"}`}
          >
            {o}
          </button>
        ))}
      </div>
      <div aria-live="polite" className="overflow-hidden rounded-2xl border border-[#DFE2EE] bg-white">
        <div className="grid grid-cols-2 leading-[22px] font-bold">
          <div className="bg-[#33469A] px-3.5 py-3 text-white">RUS</div>
          <div className="px-3.5 py-3">{options[picked]}</div>
        </div>
        {rows.map((r) => (
          <div key={r.label} className="border-t border-[#DFE2EE]">
            <div className="px-3.5 pt-2.5 text-[13px] leading-[18px] font-semibold text-[#5A6080]">{r.label}</div>
            <div className="grid grid-cols-2 text-[15px] leading-[21px]">
              <div className="px-3.5 pt-1 pb-3 font-bold text-[#33469A]">{r.rus}</div>
              <div className="px-3.5 pt-1 pb-3 text-[#3E4460]">{r.others[picked]}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
