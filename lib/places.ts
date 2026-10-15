// Address search for delivery, through Photon (OpenStreetMap data, no key or billing). The browser talks to
// /marketplace/places/*, which only signed-in shoppers can use, so we can identify ourselves to Photon and
// cache answers. PHOTON_URL points at a self-hosted Photon if the public one's fair-use limits are reached;
// ADDRESS_SEARCH=off falls back to the free-text address.
import "server-only";
import { NIGERIAN_STATES } from "@/lib/format";

const BASE = (process.env.PHOTON_URL || "https://photon.komoot.io").replace(/\/$/, "");
const USER_AGENT = "Renturstatus marketplace (https://renturstatus.com)";

export const placesEnabled = () => process.env.ADDRESS_SEARCH !== "off";

export type Place = { placeId: string; address: string; state: string; latitude: number; longitude: number };
export type PlaceSuggestion = Place & { main: string; secondary: string };

// Nigeria's bounding box, as minLon,minLat,maxLon,maxLat
const NIGERIA = { minLat: 4.0, maxLat: 14.0, minLon: 2.6, maxLon: 14.8 };
// Searches lean towards Lagos, where Kwik delivers most
const BIAS = { lat: 6.52, lon: 3.38 };

export const inNigeria = (latitude: number, longitude: number) =>
  Number.isFinite(latitude) &&
  Number.isFinite(longitude) &&
  latitude >= NIGERIA.minLat &&
  latitude <= NIGERIA.maxLat &&
  longitude >= NIGERIA.minLon &&
  longitude <= NIGERIA.maxLon;

/**
 * The id a delivery quote is tied to. It comes from the coordinates themselves (about 1 m precision), so
 * moving the map pin, or sending coordinates that don't match the quote, always asks for a new price.
 */
export const locationKey = (latitude: number, longitude: number) => `geo:${latitude.toFixed(5)},${longitude.toFixed(5)}`;

// OpenStreetMap's names for states that differ from the ones the checkout uses
const STATE_ALIASES: Record<string, string> = {
  "federal capital territory": "FCT Abuja",
  abuja: "FCT Abuja",
  fct: "FCT Abuja",
  "akwa-ibom": "Akwa Ibom",
  "cross-river": "Cross River",
};

export function toNigerianState(name: string): string {
  const clean = name.replace(/\s+state$/i, "").trim();
  const alias = STATE_ALIASES[clean.toLowerCase()];
  if (alias) return alias;
  return NIGERIAN_STATES.find((s) => s.toLowerCase() === clean.toLowerCase()) ?? "";
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function toSuggestion(f: any): PlaceSuggestion | null {
  const p = f?.properties ?? {};
  const [longitude, latitude] = (f?.geometry?.coordinates ?? []).map(Number);
  if (p.countrycode !== "NG" || !inNigeria(latitude, longitude)) return null;
  const street = [p.housenumber, p.street].filter(Boolean).join(" ");
  const main = String(p.name || street || p.district || p.city || "").trim();
  if (!main) return null;
  const secondary = [p.name && street, p.district || p.locality, p.city, p.state]
    .filter((part, i, all) => part && part !== main && all.indexOf(part) === i)
    .join(", ");
  return {
    placeId: locationKey(latitude, longitude),
    main,
    secondary,
    address: [main, secondary].filter(Boolean).join(", "),
    state: toNigerianState(String(p.state ?? "")),
    latitude,
    longitude,
  };
}

async function photon(path: string, params: Record<string, string>): Promise<PlaceSuggestion[]> {
  try {
    const res = await fetch(`${BASE}${path}?${new URLSearchParams({ lang: "en", ...params })}`, {
      headers: { "User-Agent": USER_AGENT },
      // The same search from many shoppers only reaches Photon once a day
      next: { revalidate: 86400 },
    });
    if (!res.ok) {
      console.error("Address search failed:", res.status, await res.text().catch(() => ""));
      return [];
    }
    const json = await res.json();
    const seen = new Set<string>();
    return (Array.isArray(json?.features) ? json.features : []).flatMap((f: unknown) => {
      const s = toSuggestion(f);
      if (!s || seen.has(s.address)) return [];
      seen.add(s.address);
      return [s];
    });
  } catch (error) {
    console.error("Address search failed:", error);
    return [];
  }
}

/** Address suggestions in Nigeria, each with its coordinates and state. */
export async function searchPlaces(input: string): Promise<PlaceSuggestion[]> {
  const q = input.trim().replace(/\s+/g, " ").slice(0, 200);
  if (q.length < 3) return [];
  const results = await photon("/api", {
    q,
    limit: "8",
    bbox: `${NIGERIA.minLon},${NIGERIA.minLat},${NIGERIA.maxLon},${NIGERIA.maxLat}`,
    lat: String(BIAS.lat),
    lon: String(BIAS.lon),
  });
  return results.slice(0, 6);
}

/** The nearest named place to a point, used for "use my location" and to keep the state right when the pin moves. */
export async function placeNear(latitude: number, longitude: number): Promise<PlaceSuggestion | null> {
  if (!inNigeria(latitude, longitude)) return null;
  const [nearest] = await photon("/reverse", { lat: latitude.toFixed(5), lon: longitude.toFixed(5), limit: "1" });
  // The pin, not the nearest place, is where the rider goes
  return nearest ? { ...nearest, latitude, longitude, placeId: locationKey(latitude, longitude) } : null;
}
