// Address search for delivery, through Google Places (New). The key stays on the server: the browser
// talks to /marketplace/places/*, which only signed-in shoppers can use.
import "server-only";
import { NIGERIAN_STATES } from "@/lib/format";

const KEY = process.env.GOOGLE_MAPS_API_KEY ?? "";
const BASE = "https://places.googleapis.com/v1";

export const placesEnabled = () => KEY.length > 0;

export type PlaceSuggestion = { id: string; main: string; secondary: string };
export type Place = { placeId: string; address: string; state: string; latitude: number; longitude: number };

// Google's names for states that differ from the ones the checkout uses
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

/** Address suggestions in Nigeria. sessionToken groups a search and its details call into one billed session. */
export async function searchPlaces(input: string, sessionToken: string): Promise<PlaceSuggestion[]> {
  if (!KEY || input.trim().length < 3) return [];
  try {
    const res = await fetch(`${BASE}/places:autocomplete`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Goog-Api-Key": KEY },
      body: JSON.stringify({ input: input.trim().slice(0, 200), includedRegionCodes: ["ng"], sessionToken }),
      cache: "no-store",
    });
    if (!res.ok) {
      console.error("Places search failed:", res.status, await res.text().catch(() => ""));
      return [];
    }
    const json = await res.json();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (json?.suggestions ?? []).flatMap((s: any) => {
      const p = s?.placePrediction;
      if (!p?.placeId) return [];
      return [{
        id: String(p.placeId),
        main: String(p.structuredFormat?.mainText?.text ?? p.text?.text ?? ""),
        secondary: String(p.structuredFormat?.secondaryText?.text ?? ""),
      }];
    }).slice(0, 6);
  } catch (error) {
    console.error("Places search failed:", error);
    return [];
  }
}

/** The chosen suggestion's full address, state and coordinates. */
export async function placeDetails(placeId: string, sessionToken: string): Promise<Place | null> {
  if (!KEY || !/^[\w-]{10,300}$/.test(placeId)) return null;
  try {
    const params = new URLSearchParams({ sessionToken });
    const res = await fetch(`${BASE}/places/${encodeURIComponent(placeId)}?${params}`, {
      headers: { "X-Goog-Api-Key": KEY, "X-Goog-FieldMask": "id,formattedAddress,location,addressComponents" },
      cache: "no-store",
    });
    if (!res.ok) {
      console.error("Place details failed:", res.status, await res.text().catch(() => ""));
      return null;
    }
    const p = await res.json();
    const latitude = Number(p?.location?.latitude);
    const longitude = Number(p?.location?.longitude);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const area = (p.addressComponents ?? []).find((c: any) => c?.types?.includes("administrative_area_level_1"));
    return {
      placeId: String(p.id ?? placeId),
      address: String(p.formattedAddress ?? ""),
      state: toNigerianState(String(area?.longText ?? "")),
      latitude,
      longitude,
    };
  } catch (error) {
    console.error("Place details failed:", error);
    return null;
  }
}
