import Link from "next/link";

export default function SharedNotFound() {
  return (
    <div className="py-16 text-center">
      <h1 className="text-2xl font-extrabold text-slate-900">This link doesn’t lead anywhere now</h1>
      <p className="mt-3 text-slate-600">What was shared has been removed, or the link was copied with a piece missing.</p>
      <Link href="/drops" className="mt-8 inline-block rounded-xl bg-purple-700 px-6 py-3 text-sm font-bold text-white hover:bg-purple-800">
        See what’s on RUS
      </Link>
    </div>
  );
}
