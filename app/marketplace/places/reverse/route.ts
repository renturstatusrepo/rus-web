import { NextResponse, type NextRequest } from "next/server";
import { getToken } from "@/lib/account";
import { placeNear } from "@/lib/places";

export async function GET(req: NextRequest) {
  if (!(await getToken())) return NextResponse.json({ place: null }, { status: 401 });
  const latitude = Number(req.nextUrl.searchParams.get("lat"));
  const longitude = Number(req.nextUrl.searchParams.get("lon"));
  const place = await placeNear(latitude, longitude);
  return NextResponse.json({ place }, { status: place ? 200 : 404 });
}
