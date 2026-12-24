import type { Metadata } from "next";

export const metadata: Metadata = {
  title: {
    default: "RUS Marketplace – Shop from Nigerian sellers",
    template: "%s | RUS Marketplace",
  },
  description:
    "Browse electronics, fashion, beauty, books and made-in-Nigeria products from verified sellers on the RUS marketplace.",
};

/** The shop and the seller dashboard share titles only; each brings its own header and navigation. */
export default function MarketplaceLayout({ children }: { children: React.ReactNode }) {
  return children;
}
