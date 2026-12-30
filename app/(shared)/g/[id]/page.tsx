import type { Metadata } from "next";
import { notFound } from "next/navigation";
import SharedView, { missingMetadata, sharedMetadata } from "@/components/shared/SharedView";
import { getGood } from "@/lib/shared";

type Params = Promise<{ id: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  const item = await getGood(decodeURIComponent(id));
  if (!item) return missingMetadata;
  return sharedMetadata({ title: item.title, description: item.description || item.title, path: `/g/${id}`, image: item.image });
}

export default async function SharedGoodPage({ params }: { params: Params }) {
  const { id } = await params;
  const item = await getGood(decodeURIComponent(id));
  if (!item) notFound();
  return <SharedView item={item} appPath={`g/${encodeURIComponent(item.id)}`} note="Donate to this cause in the RUS app." />;
}
