import Link from "next/link";
import { formatPrice } from "@/lib/format";
import { MIN_REWARD } from "@/lib/campaign-fields";
import { MIN_ANSWER_REWARD } from "./Compare";
import { DISPLAY, Heading, SECTION, WRAP } from "./ui";

const ways = [
  {
    title: "Watch and share adverts",
    body: "Get paid to watch. Then post your link on your status and earn again each time someone watches through it.",
    figure: formatPrice(MIN_REWARD.video),
    note: "for one video advert at the lowest reward. Sharing pays what the business sets, shown on each advert.",
    action: { label: "Start watching", href: "/drops" },
  },
  {
    title: "Recommend products",
    body: "Share a product with your own link. When someone buys within 7 days, you get the seller’s commission.",
    figure: "₦4,500",
    note: "on a ₦45,000 pair of shoes, if the seller offers 10%.",
    action: { label: "Become an affiliate", href: "/affiliate" },
  },
];

export default function Earn() {
  return (
    <section id="earn" className="bg-[#A8176A] text-white">
      <div className={`${WRAP} ${SECTION} flex flex-col gap-7 lg:gap-10`}>
        <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr] lg:items-end lg:gap-16">
          <Heading>Startups and sellers pay. You earn.</Heading>
          <p className="text-lg leading-7 text-pretty">Free to join. What you make depends on the adverts running and what you share.</p>
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          {ways.map((w) => (
            <div key={w.title} className="flex flex-col gap-3.5 rounded-[20px] bg-white p-6 text-[#10132B] lg:p-9">
              <h3 className={`${DISPLAY} text-[30px] leading-9`}>{w.title}</h3>
              <p className="text-[17px] leading-[26px] text-[#5A6080]">{w.body}</p>
              <div className="mt-auto border-t border-[#DFE2EE] pt-4">
                <div data-motion="count" className="tabular-nums text-[44px] leading-[52px] font-bold tracking-[-0.03em]">{w.figure}</div>
                <p className="leading-6 text-[#5A6080] lg:min-h-12">{w.note}</p>
              </div>
              <Link href={w.action.href} className="inline-flex min-h-11 w-fit items-center text-[17px] font-semibold text-[#A8176A] underline underline-offset-4">
                {w.action.label}
              </Link>
            </div>
          ))}
        </div>
        <p className="text-lg leading-7">
          Businesses also pay for answers to their questions, from {formatPrice(MIN_ANSWER_REWARD)} each time.{" "}
          <Link href="/marketplace/login?next=/dashboard/questions" className="font-semibold underline underline-offset-4">
            Answer questions
          </Link>
        </p>
      </div>
    </section>
  );
}
