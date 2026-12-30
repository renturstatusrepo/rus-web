import type { Metadata } from "next";
import { notFound } from "next/navigation";
import SharedView, { missingMetadata, sharedMetadata } from "@/components/shared/SharedView";
import { getPost } from "@/lib/shared";

type Params = Promise<{ id: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  const item = await getPost(decodeURIComponent(id));
  if (!item) return missingMetadata;
  return sharedMetadata({ title: item.title, description: item.description || item.title, path: `/post/${id}`, image: item.image });
}

export default async function SharedPostPage({ params }: { params: Params }) {
  const { id } = await params;
  const item = await getPost(decodeURIComponent(id));
  if (!item) notFound();
  return <SharedView item={item} appPath={`post/${encodeURIComponent(item.id)}`} note="Like, comment and share in the RUS app." />;
}
