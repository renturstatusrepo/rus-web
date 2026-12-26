"use client";

import { useState, useTransition } from "react";
import { reportAnswer } from "@/app/campaigns/questions/actions";

export default function ReportAnswer({ id }: { id: string }) {
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  return (
    <span className="flex flex-wrap items-center gap-x-3">
      <button
        type="button"
        disabled={pending}
        className="min-h-11 text-sm font-semibold text-[#9b2417] underline underline-offset-2 disabled:opacity-60"
        onClick={() =>
          start(async () => {
            const res = await reportAnswer(id);
            setError(res.ok ? "" : res.error);
          })
        }
      >
        {pending ? "Reporting…" : "Report as junk"}
      </button>
      {error && <span role="alert" className="text-sm font-medium text-[#9b2417]">{error}</span>}
    </span>
  );
}
