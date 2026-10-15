"use client";

import { useEffect, useId, useRef, useState } from "react";
import dynamic from "next/dynamic";

export type PickedPlace = { placeId: string; address: string; state: string; latitude: number; longitude: number };
type Suggestion = PickedPlace & { main: string; secondary: string };

// Leaflet touches window as it loads, so the map only ever renders in the browser
const MapPin = dynamic(() => import("./MapPin"), {
  ssr: false,
  loading: () => <div className="h-56 w-full animate-pulse rounded-xl bg-slate-100 sm:h-64" />,
});

const field =
  "mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base text-slate-900 focus:border-purple-600 focus:outline-none focus:ring-2 focus:ring-purple-600/20";

// Mirrors locationKey in lib/places; the server works it out again rather than trusting this one
const locationKey = (latitude: number, longitude: number) => `geo:${latitude.toFixed(5)},${longitude.toFixed(5)}`;

async function placeNear(latitude: number, longitude: number): Promise<PickedPlace | null> {
  const params = new URLSearchParams({ lat: String(latitude), lon: String(longitude) });
  const res = await fetch(`/marketplace/places/reverse?${params}`);
  if (!res.ok) return null;
  return (await res.json())?.place ?? null;
}

/**
 * Address search (OpenStreetMap, through /marketplace/places/*) plus a map pin, so deliveries get exact
 * coordinates even where street data is thin. The chosen place is submitted as hidden fields (placeId,
 * latitude, longitude, address, state); typing again clears it, so a form can't be sent with an address
 * that doesn't match its coordinates.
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
  // Only the latest pin move may update the state, if lookups come back out of order
  const lastMove = useRef(0);
  const listId = useId();

  const pick = (next: PickedPlace | null) => {
    setPlace(next);
    onChange?.(next);
  };

  useEffect(() => {
    if (place || query.trim().length < 3) {
      setSuggestions([]);
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/marketplace/places/search?${new URLSearchParams({ q: query })}`, {
          signal: controller.signal,
        });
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

  const choose = (s: Suggestion) => {
    setOpen(false);
    setError("");
    setQuery(s.address);
    pick({ placeId: s.placeId, address: s.address, state: s.state, latitude: s.latitude, longitude: s.longitude });
  };

  const useMyLocation = () => {
    if (!("geolocation" in navigator)) {
      setError("Your browser can’t share your location. Search for your address instead.");
      return;
    }
    setLoading(true);
    setError("");
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try {
          const near = await placeNear(coords.latitude, coords.longitude);
          if (!near) throw new Error("not found");
          const address = `Near ${near.address}`;
          setQuery(address);
          pick({ ...near, address });
        } catch {
          setError("We couldn’t find an address there. Search for your address instead.");
        } finally {
          setLoading(false);
        }
      },
      () => {
        setLoading(false);
        setError("We couldn’t get your location. Search for your address instead.");
      },
      { enableHighAccuracy: true, timeout: 15000 },
    );
  };

  // The rider goes to the pin. The address text stays as chosen; the state follows the pin if it crosses a border.
  const movePin = async (latitude: number, longitude: number) => {
    if (!place) return;
    const moved = { ...place, latitude, longitude, placeId: locationKey(latitude, longitude) };
    pick(moved);
    const id = ++lastMove.current;
    const near = await placeNear(latitude, longitude).catch(() => null);
    if (id !== lastMove.current) return;
    if (!near) {
      setError("That spot looks outside Nigeria. Move the pin to your delivery address.");
    } else {
      setError("");
      if (near.state && near.state !== moved.state) pick({ ...moved, state: near.state });
    }
  };

  const type = (value: string) => {
    setQuery(value);
    if (place) pick(null);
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
      choose(suggestions[active]);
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
          placeholder="Start typing the street, area or building"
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
              key={s.placeId}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => {
                e.preventDefault();
                choose(s);
              }}
              className={`cursor-pointer px-4 py-2.5 text-sm ${i === active ? "bg-purple-50" : "hover:bg-slate-50"}`}
            >
              <span className="block font-semibold text-slate-900">{s.main}</span>
              {s.secondary && <span className="block text-xs text-slate-500">{s.secondary}</span>}
            </li>
          ))}
        </ul>
      )}

      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs" aria-live="polite">
        {loading ? (
          <span className="text-slate-500">Finding your location…</span>
        ) : error ? (
          <span className="font-semibold text-red-600">{error}</span>
        ) : place ? (
          <span className="font-semibold text-emerald-700">✓ Location set{place.state && ` · ${place.state}`}</span>
        ) : (
          <span className="text-slate-500">Choose your address from the suggestions so the rider can find you.</span>
        )}
        {!place && !loading && (
          <button type="button" onClick={useMyLocation} className="font-bold text-purple-700 hover:underline">
            Use my current location
          </button>
        )}
      </div>

      {place && (
        <div className="mt-3 space-y-1.5">
          <MapPin latitude={place.latitude} longitude={place.longitude} onMove={movePin} />
          <p className="text-xs text-slate-500">Drag the pin, or tap the map, to mark your exact gate or building.</p>
        </div>
      )}

      <input type="hidden" name="placeId" value={place?.placeId ?? ""} />
      <input type="hidden" name="latitude" value={place?.latitude ?? ""} />
      <input type="hidden" name="longitude" value={place?.longitude ?? ""} />
      <input type="hidden" name="placeAddress" value={place?.address ?? ""} />
      <input type="hidden" name="placeState" value={place?.state ?? ""} />
    </div>
  );
}
