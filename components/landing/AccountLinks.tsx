"use client";

import Link from "next/link";
import { useSession } from "@/components/useSession";

const primary = "inline-flex min-h-11 items-center rounded-[10px] bg-[#10132B] px-3.5 text-[15px] font-semibold whitespace-nowrap text-white hover:bg-[#262B52]";

/** Log in and Get started, or the way back to the dashboard for someone already signed in. */
export default function AccountLinks() {
  if (useSession()?.signedIn) {
    return (
      <Link href="/dashboard" className={primary}>
        Dashboard
      </Link>
    );
  }
  return (
    <>
      <Link href="/marketplace/login" className="hidden min-h-11 items-center px-3 font-medium hover:text-[#33469A] sm:inline-flex">
        Log in
      </Link>
      <Link href="/marketplace/signup" className={primary}>
        Get started
      </Link>
    </>
  );
}
