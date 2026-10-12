"use client";

import { useEffect, useId, useRef, useState } from "react";

export type PickedPlace = { placeId: string; address: string; state: string; latitude: number; longitude: number };
type Suggestion = { id: string; main: string; secondary: string };

const field =
  "mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base text-slate-900 focus:border-purple-600 focus:outline-none focus:ring-2 focus:ring-purple-600/20";

const newSession = () => crypto.randomUUID().replace(/-/g, "");

/**
 * Address search backed by Google Places, so deliveries get exact coordinates. The chosen place is
 * submitted as hidden fields (placeId, latitude, longitude, address, state); typing again clears it,
 * so a form can't be sent with an address that doesn't match its coordinates.
 */
export default function AddressPicker({
  label,
  initial,
  onChange,
}: {
  label: string;
  initial?: PickedPlace | null;
  onChange?: (place: PickedPlace | null) => void;
}) {
  const [query, setQuery] = useState(initial?.address ?? "");
  const [place, setPlace] = useState<PickedPlace | null>(initial ?? null);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const session = useRef(newSession());
  const listId = useId();

  useEffect(() => {
    if (place || query.trim().length < 3) {
      setSuggestions([]);
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const params = new URLSearchParams({ q: query, session: session.current });
        const res = await fetch(`/marketplace/places/search?${params}`, { signal: controller.signal });
        const json = await res.json();
        setSuggestions(Array.isArray(json?.suggestions) ? json.suggestions : []);
        setOpen(true);
        setActive(-1);
      } catch {
        // Aborted by the next keystroke, or offline; the list just stays as it was
      }
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, place]);

  const choose = async (s: Suggestion) => {
    setOpen(false);
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ id: s.id, session: session.current });
      const res = await fetch(`/marketplace/places/details?${params}`);
      const json = await res.json();
      const picked: PickedPlace | null = json?.place ?? null;
      if (!picked) throw new Error("no place");
      setPlace(picked);
      setQuery(picked.address || [s.main, s.secondary].filter(Boolean).join(", "));
      onChange?.(picked);
    } catch {
      setError("We couldn’t load that address. Please choose it again.");
    } finally {
      setLoading(false);
      // A details call ends Google's billing session; the next search starts a new one
      session.current = newSession();
    }
  };

  const type = (value: string) => {
    setQuery(value);
    if (place) {
      setPlace(null);
      onChange?.(null);
    }
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open || suggestions.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => (i + 1) % suggestions.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (i <= 0 ? suggestions.length - 1 : i - 1));
    } else if (e.key === "Enter" && active >= 0) {
      e.preventDefault();
      void choose(suggestions[active]);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  return (
    <div className="relative">
      <label className="block text-sm font-semibold text-slate-700">
        {label}
        <input
          type="text"
          value={query}
          onChange={(e) => type(e.target.value)}
          onKeyDown={onKeyDown}
          onFocus={() => suggestions.length > 0 && !place && setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          placeholder="Start typing the street or building"
          autoComplete="off"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
          className={field}
        />
      </label>

      {open && suggestions.length > 0 && (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-20 mt-1 max-h-72 w-full overflow-auto rounded-xl border border-slate-200 bg-white py-1 shadow-lg"
        >
          {suggestions.map((s, i) => (
            <li
              key={s.id}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => {
                e.preventDefault();
                void choose(s);
              }}
              className={`cursor-pointer px-4 py-2.5 text-sm ${i === active ? "bg-purple-50" : "hover:bg-slate-50"}`}
            >
              <span className="block font-semibold text-slate-900">{s.main}</span>
              {s.secondary && <span className="block text-xs text-slate-500">{s.secondary}</span>}
            </li>
          ))}
        </ul>
      )}

      <p className="mt-1.5 text-xs" aria-live="polite">
        {loading ? (
          <span className="text-slate-500">Finding the location…</span>
        ) : error ? (
          <span className="font-semibold text-red-600">{error}</span>
        ) : place ? (
          <span className="font-semibold text-emerald-700">✓ Location found{place.state && ` · ${place.state}`}</span>
        ) : (
          <span className="text-slate-500">Choose your address from the suggestions so the rider can find you.</span>
        )}
      </p>

      <input type="hidden" name="placeId" value={place?.placeId ?? ""} />
      <input type="hidden" name="latitude" value={place?.latitude ?? ""} />
      <input type="hidden" name="longitude" value={place?.longitude ?? ""} />
      <input type="hidden" name="placeAddress" value={place?.address ?? ""} />
      <input type="hidden" name="placeState" value={place?.state ?? ""} />
    </div>
  );
}
