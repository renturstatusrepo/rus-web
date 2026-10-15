import { NextResponse, type NextRequest } from "next/server";
import { getToken } from "@/lib/account";
import { searchPlaces } from "@/lib/places";

// Signed-in shoppers and sellers only, so this can't be used as a free proxy to the address search
export async function GET(req: NextRequest) {
  if (!(await getToken())) return NextResponse.json({ suggestions: [] }, { status: 401 });
  const q = req.nextUrl.searchParams.get("q") ?? "";
  return NextResponse.json({ suggestions: await searchPlaces(q) });
}
