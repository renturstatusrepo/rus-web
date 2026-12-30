import type { Metadata } from "next";
import { notFound } from "next/navigation";
import SharedView, { missingMetadata, sharedMetadata } from "@/components/shared/SharedView";
import { getVoucher } from "@/lib/shared";

type Params = Promise<{ id: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  const item = await getVoucher(decodeURIComponent(id));
  if (!item) return missingMetadata;
  return sharedMetadata({ title: item.title, description: item.description || item.title, path: `/voucher/${id}`, image: item.image });
}

export default async function SharedVoucherPage({ params }: { params: Params }) {
  const { id } = await params;
  const item = await getVoucher(decodeURIComponent(id));
  if (!item) notFound();
  return <SharedView item={item} appPath={`voucher/${encodeURIComponent(item.id)}`} note="Get this voucher in the RUS app." />;
}
