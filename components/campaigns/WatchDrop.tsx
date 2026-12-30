"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { getShareLink, likeDrop, recordWatch } from "@/app/drops/actions";
import { formatPrice } from "@/lib/format";

/** The app pays a view after fifteen seconds of watching. The web does the same, so a drop is worth
 *  the same attention either way. */
const WATCH_SECONDS = 15;

type Props = {
  id: string;
  option: string;
  media: string | null;
  link: string | null;
  reward: number;
  sharedReward: number;
  /** Already paid for this drop, or not signed in — either way there is nothing to earn here. */
  watched: boolean;
  liked: boolean;
  signedIn: boolean;
  paid: boolean;
  /** The share code of whoever's link brought the viewer here */
  via: string | null;
};

export default function WatchDrop({
  id,
  option,
  media,
  link,
  reward,
  sharedReward,
  watched,
  liked,
  signedIn,
  paid,
  via,
}: Props) {
  const [watching, setWatching] = useState(false);
  const [left, setLeft] = useState(WATCH_SECONDS);
  const [done, setDone] = useState(watched);
  const [earned, setEarned] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [hasLiked, setHasLiked] = useState(liked);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  // One claim per visit, however the timer behaves
  const claimed = useRef(false);

  const claim = useCallback(async () => {
    if (claimed.current) return;
    claimed.current = true;
    const result = await recordWatch(id, via);
    if (result.ok) {
      setDone(true);
      setEarned(result.earned);
    } else {
      setError(result.error);
      claimed.current = false;
    }
  }, [id, via]);

  // Counted from the clock rather than by decrementing, so a backgrounded tab cannot stretch the
  // wait, and the claim fires from the tick rather than from the effect body
  useEffect(() => {
    if (!watching || done) return;
    const started = Date.now();
    const tick = setInterval(() => {
      const remaining = WATCH_SECONDS - Math.floor((Date.now() - started) / 1000);
      setLeft(remaining > 0 ? remaining : 0);
      if (remaining <= 0) {
        clearInterval(tick);
        void claim();
      }
    }, 250);
    return () => clearInterval(tick);
  }, [watching, done, claim]);

  const onLike = async () => {
    setHasLiked(true);
    const result = await likeDrop(id);
    if (!result.ok) {
      setHasLiked(false);
      setError(result.error ?? "That didn’t work.");
    }
  };

  const onShare = async () => {
    const result = await getShareLink(id);
    if ("error" in result) {
      setError(result.error);
      return;
    }
    setShareUrl(result.url);
    try {
      await navigator.clipboard.writeText(result.url);
      setCopied(true);
    } catch {
      // Clipboard refused; the link is on screen to copy by hand
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="relative overflow-hidden rounded-2xl bg-slate-900">
        {option === "image" && media && (
          <Image src={media} alt="" width={1200} height={1200} className="max-h-[70vh] w-full object-contain" />
        )}
        {option === "video" && media && (
          <video src={media} controls={watching} autoPlay={watching} playsInline className="max-h-[70vh] w-full bg-black object-contain" />
        )}
        {option === "link" && (
          <div className="flex aspect-video items-center justify-center p-8 text-center">
            <p className="text-sm text-slate-300">Open the link to earn from this drop.</p>
          </div>
        )}

        {watching && !done && (
          <div className="absolute right-3 top-3 flex size-12 items-center justify-center rounded-full bg-black/70 text-lg font-extrabold text-white">
            {left}
          </div>
        )}
      </div>

      {error && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
          {error}
        </p>
      )}

      {done ? (
        <div className="rounded-2xl bg-green-50 px-5 py-4">
          <p className="font-bold text-green-900">
            {earned && earned > 0
              ? `You earned ${formatPrice(earned)}`
              : watched && earned === null
                ? "You have already watched this drop"
                : "Watched"}
          </p>
          <p className="mt-1 text-sm text-green-900/70">
            {earned && earned > 0
              ? "It is in your RUS wallet. Each drop pays once."
              : "Each drop pays once, and this one has already paid you."}
          </p>
        </div>
      ) : !signedIn ? (
        <Link
          href={`/marketplace/login?next=${encodeURIComponent(`/drops/${id}${via ? `?via=${via}` : ""}`)}`}
          className="rounded-xl bg-purple-700 px-6 py-4 text-center font-bold text-white hover:bg-purple-800"
        >
          {paid && reward > 0 ? `Sign in to earn ${formatPrice(reward)}` : "Sign in to watch"}
        </Link>
      ) : option === "link" && link ? (
        <a
          href={link}
          target="_blank"
          rel="noopener noreferrer nofollow"
          onClick={() => void claim()}
          className="rounded-xl bg-purple-700 px-6 py-4 text-center font-bold text-white hover:bg-purple-800"
        >
          {paid && reward > 0 ? `Open the link and earn ${formatPrice(reward)}` : "Open the link"}
        </a>
      ) : watching ? (
        <p className="rounded-xl bg-slate-100 px-5 py-4 text-center text-sm font-semibold text-slate-600">
          Keep watching — {left} second{left === 1 ? "" : "s"} to go
        </p>
      ) : (
        <button
          type="button"
          onClick={() => setWatching(true)}
          className="rounded-xl bg-purple-700 px-6 py-4 font-bold text-white hover:bg-purple-800"
        >
          {paid && reward > 0 ? `Watch and earn ${formatPrice(reward)}` : "Watch this drop"}
        </button>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={onLike}
          disabled={hasLiked || !signedIn}
          className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:border-purple-400 hover:text-purple-700 disabled:opacity-60"
        >
          {hasLiked ? "Liked" : "Like"}
        </button>

        {signedIn && (
          <button
            type="button"
            onClick={onShare}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:border-purple-400 hover:text-purple-700"
          >
            {sharedReward > 0 ? `Share and earn ${formatPrice(sharedReward)} a view` : "Share"}
          </button>
        )}
      </div>

      {shareUrl && (
        <div className="rounded-xl bg-purple-50 px-4 py-3">
          <p className="text-xs font-bold text-purple-900">
            {copied ? "Link copied — paste it anywhere" : "Your share link"}
          </p>
          <p className="mt-1 break-all text-sm text-purple-900/80">{shareUrl}</p>
          {sharedReward > 0 && (
            <p className="mt-2 text-xs text-purple-900/70">
              You earn {formatPrice(sharedReward)} each time someone watches through it.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
