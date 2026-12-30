import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import OpenApp from "@/components/shared/OpenApp";
import { missingMetadata, sharedMetadata } from "@/components/shared/SharedView";
import { appUrl } from "@/lib/app-link";
import { getSellerProducts } from "@/lib/marketplace";
import { getProfile } from "@/lib/shared";

type Params = Promise<{ username: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { username } = await params;
  const user = await getProfile(decodeURIComponent(username));
  if (!user) return missingMetadata;
  return sharedMetadata({
    title: `${user.name} (@${user.username})`,
    description: user.bio || `Follow @${user.username} on RUS.`,
    path: `/u/${encodeURIComponent(user.username)}`,
    image: user.photo,
  });
}

export default async function SharedProfilePage({ params }: { params: Params }) {
  const { username } = await params;
  const user = await getProfile(decodeURIComponent(username));
  if (!user) notFound();
  const products = await getSellerProducts(user.id, 1, 1);

  return (
    <article className="flex flex-col items-center gap-5 rounded-3xl border border-slate-200 bg-white p-6 text-center sm:p-10">
      <div className="relative flex size-28 items-center justify-center overflow-hidden rounded-full bg-purple-100 text-4xl font-extrabold text-purple-700">
        {user.photo ? <Image src={user.photo} alt="" fill sizes="112px" priority className="object-cover" /> : user.name[0]?.toUpperCase()}
      </div>
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">{user.name}</h1>
        <p className="mt-1 text-slate-500">
          @{user.username}
          {user.verified && " · Verified"}
        </p>
        {user.bio && <p className="mt-3 whitespace-pre-line break-words text-slate-600">{user.bio}</p>}
      </div>
      {products.items.length > 0 && (
        <Link
          href={`/marketplace/store/${encodeURIComponent(user.username)}`}
          className="w-full rounded-xl border border-purple-700 px-6 py-4 font-bold text-purple-700 hover:bg-purple-50"
        >
          Visit their store
        </Link>
      )}
      <div className="w-full">
        {/* By id, not username: the app versions already on phones can only look a profile up by its id */}
        <OpenApp href={appUrl(`u/${user.id}`)} note={`Follow @${user.username} in the RUS app.`} />
      </div>
    </article>
  );
}
