import type { Metadata } from "next";
import { notFound } from "next/navigation";
import SharedView, { missingMetadata, sharedMetadata } from "@/components/shared/SharedView";
import { getCoupon } from "@/lib/shared";

type Params = Promise<{ id: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  const item = await getCoupon(decodeURIComponent(id));
  if (!item) return missingMetadata;
  return sharedMetadata({ title: item.title, description: item.description || item.title, path: `/cp/${id}`, image: item.image });
}

export default async function SharedCouponPage({ params }: { params: Params }) {
  const { id } = await params;
  const item = await getCoupon(decodeURIComponent(id));
  if (!item) notFound();
  return <SharedView item={item} appPath={`cp/${encodeURIComponent(item.id)}`} note="Claim this coupon in the RUS app." />;
}
