import type { Metadata } from "next";
import { PageHead } from "@/components/dashboard/ui";
import ProductForm from "@/components/marketplace/ProductForm";
import { getAffiliateSettings } from "@/lib/affiliate";
import { getPickupAddress } from "@/lib/delivery";
import { getCategories } from "@/lib/marketplace";

export const metadata: Metadata = { title: "Add a product", robots: { index: false } };

export default async function NewProductPage() {
  const [categories, affiliate, pickup] = await Promise.all([getCategories(), getAffiliateSettings(), getPickupAddress()]);
  return (
    <>
      <PageHead title="Add a product" sub="Buyers can order it as soon as you save it." />
      <ProductForm
        categories={categories}
        affiliate={affiliate}
        hasPickupAddress={Boolean(pickup)}
        values={{
          title: "",
          description: "",
          price: "",
          quantity: 1,
          deliveryFee: "",
          // Kwik once riders know where to collect from; until then the seller delivers
          deliveryMode: pickup ? "kwik" : "seller",
          packageSize: 0,
          affiliateRate: "",
          category: "",
          location: "",
          status: "available",
          images: [],
          sizes: [],
          colors: [],
        }}
      />
    </>
  );
}
