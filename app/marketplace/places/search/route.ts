import { NextResponse, type NextRequest } from "next/server";
import { getToken } from "@/lib/account";
import { searchPlaces } from "@/lib/places";

// Signed-in shoppers and sellers only, so the Places key can't be used by anyone who finds this URL
export async function GET(req: NextRequest) {
  if (!(await getToken())) return NextResponse.json({ suggestions: [] }, { status: 401 });
  const q = req.nextUrl.searchParams.get("q") ?? "";
  const session = req.nextUrl.searchParams.get("session") ?? "";
  return NextResponse.json({ suggestions: await searchPlaces(q, session.slice(0, 64)) });
}
