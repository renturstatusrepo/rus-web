import Image from "next/image";
import { Cta, Heading, SECTION, WRAP } from "./ui";

const points = [
  { title: "A store buyers can trust", body: "Payments are held until the buyer confirms, so nobody has to send money first and hope." },
  { title: "Riders who come to you", body: "Pack the order, press Ready for pickup, and a Kwik rider collects it where Kwik delivers." },
  { title: "Other people selling for you", body: "Set a commission and affiliates share your products. You pay only when one sells." },
];

export default function Sellers() {
  return (
    <section id="sellers" className="overflow-x-clip bg-[#C5EBFA]">
      <div className={`${WRAP} ${SECTION} flex flex-col gap-7 lg:gap-10`}>
        <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr] lg:items-end lg:gap-16">
          <Heading>Run the whole shop from one page.</Heading>
          <p className="text-lg leading-7 text-pretty text-[#24304F]">
            Your dashboard opens on what needs doing today: orders to ship, stock to top up and money on its way.
          </p>
        </div>
        <div data-motion="lift" className="overflow-hidden rounded-2xl border-8 border-[#0D1030] bg-[#0D1030]">
          <Image
            src="/landing/dashboard.webp"
            alt="The RUS business dashboard, showing orders to ship, the wallet, sales and campaigns"
            width={1440}
            height={1000}
            className="block h-auto w-full rounded-lg"
          />
        </div>
        <ul className="grid gap-7 md:grid-cols-3 md:gap-10">
          {points.map((p) => (
            <li key={p.title}>
              <h3 className="text-[19px] leading-[26px] font-bold">{p.title}</h3>
              <p className="mt-1.5 leading-6 text-[#24304F]">{p.body}</p>
            </li>
          ))}
        </ul>
        <div>
          <Cta href="/marketplace/sell">Open your store</Cta>
        </div>
      </div>
    </section>
  );
}
