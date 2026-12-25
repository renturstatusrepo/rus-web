import Image from "next/image";
import Link from "next/link";
import { formatPrice } from "@/lib/format";
import type { Category, ProductSummary } from "@/lib/marketplace";
import { categoryPath, productPath } from "@/lib/site";
import { Cta, Heading, SECTION, WRAP } from "./ui";

/** How many products fill the large layout exactly: one big tile, one wide one and six small. */
export const FULL_LAYOUT = 8;

export default function MarketplacePicks({ products, categories }: { products: ProductSummary[]; categories: Category[] }) {
  const full = products.length === FULL_LAYOUT;

  return (
    <section id="marketplace" className="bg-white">
      <div className={`${WRAP} ${SECTION} flex flex-col gap-8`}>
        <div className="flex flex-wrap items-end justify-between gap-5">
          <Heading>On the marketplace now</Heading>
          <Cta href="/marketplace">Shop the marketplace</Cta>
        </div>
        {categories.length > 0 && (
          <nav aria-label="Categories" className="-mr-6 flex gap-2 overflow-x-auto pr-6 [scrollbar-width:none] lg:mr-0 lg:flex-wrap lg:pr-0">
            {categories.map((c) => (
              <Link
                key={c.slug}
                href={categoryPath(c.slug)}
                className="inline-flex min-h-11 flex-none items-center rounded-[10px] border border-[#C9CEE0] px-4 text-[15px] font-semibold whitespace-nowrap hover:border-[#10132B]"
              >
                {c.title}
              </Link>
            ))}
          </nav>
        )}
        {products.length > 0 && (
          <ul className="grid grid-cols-2 gap-x-5 gap-y-7 lg:grid-cols-4">
            {products.map((p, i) => {
              const big = full && i === 0;
              const wide = full && i === FULL_LAYOUT - 1;
              // Phones show the big tile and the next four
              const cell = big ? "col-span-2 lg:row-span-2" : wide ? "hidden lg:block lg:col-span-2" : full && i > 4 ? "hidden lg:block" : "";
              const box = big ? "aspect-[1.1] lg:aspect-auto lg:flex-1" : wide ? "flex-1" : "aspect-square";
              return (
                <li key={p.id} data-motion="tile" className={`min-w-0 ${cell}`}>
                  <Link href={productPath(p.id)} className="group flex h-full flex-col">
                    <div className={`relative overflow-hidden rounded-[18px] bg-[#ECEDF3] ${box}`}>
                      {p.image && (
                        <Image
                          src={p.image}
                          alt=""
                          fill
                          sizes={big || wide ? "(min-width: 1024px) 590px, 100vw" : "(min-width: 1024px) 285px, 50vw"}
                          className="object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none"
                        />
                      )}
                    </div>
                    <span className="mt-3 line-clamp-1 leading-[22px] font-medium group-hover:underline">{p.title}</span>
                    <span className="flex flex-wrap justify-between gap-x-2.5">
                      <strong className="text-lg leading-[26px]">{formatPrice(p.price)}</strong>
                      <span className="truncate text-sm leading-[26px] text-[#5A6080]">{p.location}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
