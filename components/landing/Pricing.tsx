import { formatPrice } from "@/lib/format";
import { MIN_BUDGET } from "@/lib/campaign-fields";
import { Cta, Heading, SECTION, WRAP } from "./ui";

const prices = [
  { what: "Open a store", note: "Add your products, photos and prices yourself.", price: "Free" },
  { what: "Sell a product", note: "Taken when the buyer confirms delivery.", price: "3% of the sale" },
  { what: "Run a campaign", note: "70% goes to the people who watch and share, 30% to RUS.", price: `From ${formatPrice(MIN_BUDGET)}` },
  { what: "Use affiliates", note: "You choose the rate, and pay only when they sell.", price: "1% to 50%" },
  { what: "Earn or shop", note: "Buyers pay for the item and its delivery.", price: "Free" },
];

export default function Pricing() {
  return (
    <>
      <section id="pricing" className="bg-white">
        <div className={`${WRAP} ${SECTION} grid gap-8 lg:grid-cols-[1fr_1.75fr] lg:gap-16`}>
          <div>
            <Heading>What it costs</Heading>
            <p className="mt-3.5 text-lg leading-7 text-[#5A6080]">No monthly fee to open a store or run a campaign.</p>
          </div>
          <table className="w-full text-left">
            <caption className="sr-only">What RUS costs</caption>
            <thead className="text-[13px] text-[#5A6080]">
              <tr>
                <th scope="col" className="py-2.5 font-semibold">
                  What you do
                </th>
                <th scope="col" className="py-2.5 text-right font-semibold">
                  You pay
                </th>
              </tr>
            </thead>
            <tbody>
              {prices.map((p) => (
                <tr key={p.what} className="border-t border-[#DFE2EE]">
                  <th scope="row" className="py-4 pr-4 font-normal">
                    <span className="block text-lg leading-[26px] font-semibold">{p.what}</span>
                    <span className="block leading-6 text-[#5A6080]">{p.note}</span>
                  </th>
                  <td className="py-4 text-right text-lg font-semibold whitespace-nowrap">{p.price}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="bg-[#33469A] text-white">
        <div className={`${WRAP} flex flex-col gap-8 py-11 lg:flex-row lg:items-center lg:justify-between lg:py-[88px]`}>
          <Heading className="lg:max-w-[640px]">Your first campaign can start at five hundred naira.</Heading>
          <div className="flex flex-wrap gap-3">
            <Cta href="/campaigns/new" tone="white">
              Launch a campaign
            </Cta>
            <Cta href="/marketplace/sell" tone="outlineWhite">
              Open your store
            </Cta>
          </div>
        </div>
      </section>
    </>
  );
}
