import type { Metadata } from "next";
import { notFound } from "next/navigation";
import SharedView, { missingMetadata, sharedMetadata } from "@/components/shared/SharedView";
import { getEvent } from "@/lib/shared";

type Params = Promise<{ id: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  const item = await getEvent(decodeURIComponent(id));
  if (!item) return missingMetadata;
  return sharedMetadata({ title: item.title, description: item.description || item.title, path: `/e/${id}`, image: item.image });
}

export default async function SharedEventPage({ params }: { params: Params }) {
  const { id } = await params;
  const item = await getEvent(decodeURIComponent(id));
  if (!item) notFound();
  return <SharedView item={item} appPath={`e/${encodeURIComponent(item.id)}`} note="Tickets for this event are in the RUS app." />;
}
