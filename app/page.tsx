import type { Metadata } from "next";
import { Bricolage_Grotesque } from "next/font/google";
import Compare from "@/components/landing/Compare";
import Creators from "@/components/landing/Creators";
import Earn from "@/components/landing/Earn";
import Hero from "@/components/landing/Hero";
import LandingMotion from "@/components/landing/LandingMotion";
import LandingNav from "@/components/landing/LandingNav";
import MarketplacePicks, { FULL_LAYOUT } from "@/components/landing/MarketplacePicks";
import Pricing from "@/components/landing/Pricing";
import ReachCalculator from "@/components/landing/ReachCalculator";
import Sellers from "@/components/landing/Sellers";
import Startups from "@/components/landing/Startups";
import Footer from "@/components/Footer";
import { mixedPicks } from "@/lib/landing";
import { getCatalog, getCategories } from "@/lib/marketplace";

// Headings only. Its ₦ is weak, so prices stay in Inter.
const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-display", display: "swap" });

export const metadata: Metadata = {
  title: "RUS: Get Paid for Your Status | Speed Marketing Platform",
  description:
    "Put your startup or shop in front of real people in Nigeria. They get paid to watch your advert and share it on their status. Run campaigns from ₦500, open a free store, or shop the RUS Marketplace.",
};

// Still for sale in the marketplace; just not chosen automatically for the front page, where intimate
// health products have turned up large and out of context
const KEPT_OFF_FRONT_PAGE = new Set(["health-care"]);

export default async function Home() {
  // Everything built from the catalogue falls back or hides itself if the API is unreachable
  const [{ items }, categories] = await Promise.all([getCatalog({ sort: "newest" }), getCategories()]);
  const suitable = items.filter((p) => !KEPT_OFF_FRONT_PAGE.has(p.category));
  const products = mixedPicks(suitable, FULL_LAYOUT);
  // The API's list also holds categories used only by campaigns ("Zakat", "Viral Challenge"), so link to
  // the ones these products are actually in
  const inUse = new Set(suitable.map((p) => p.category));
  const shopCategories = categories.filter((c) => inUse.has(c.slug)).slice(0, 7);

  return (
    <div className={`${display.variable} flex min-h-screen w-full flex-col bg-white text-[#10132B]`}>
      <LandingNav />
      <LandingMotion>
        <Hero products={products.slice(0, 3)} />
        <Startups photo={products[0]?.image} />
        <ReachCalculator />
        <Creators photos={products.slice(1, 4).map((p) => p.image)} />
        <Compare />
        <Sellers />
        <MarketplacePicks products={products} categories={shopCategories} />
        <Earn />
        <Pricing />
      </LandingMotion>
      <Footer />
    </div>
  );
}
