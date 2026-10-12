import { NextResponse, type NextRequest } from "next/server";
import { getToken } from "@/lib/account";
import { placeDetails } from "@/lib/places";

export async function GET(req: NextRequest) {
  if (!(await getToken())) return NextResponse.json({ place: null }, { status: 401 });
  const id = req.nextUrl.searchParams.get("id") ?? "";
  const session = req.nextUrl.searchParams.get("session") ?? "";
  const place = await placeDetails(id, session.slice(0, 64));
  return NextResponse.json({ place }, { status: place ? 200 : 404 });
}
