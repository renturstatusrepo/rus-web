import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { ButtonLink, PageHead } from "@/components/dashboard/ui";
import DeleteProductButton from "@/components/marketplace/DeleteProductButton";
import ProductForm from "@/components/marketplace/ProductForm";
import { getAccount } from "@/lib/account";
import { getAffiliateSettings } from "@/lib/affiliate";
import { getPickupAddress } from "@/lib/delivery";
import { getCategories } from "@/lib/marketplace";
import { getMyProduct } from "@/lib/seller";

export const metadata: Metadata = { title: "Edit product", robots: { index: false } };

type Params = Promise<{ id: string }>;

export default async function EditProductPage({ params }: { params: Params }) {
  const { id } = await params;
  const account = await getAccount();
  if (!account) redirect("/marketplace/login?next=/marketplace/sell");

  const [product, categories, affiliate, pickup] = await Promise.all([
    getMyProduct(decodeURIComponent(id), account.id),
    getCategories(),
    getAffiliateSettings(),
    getPickupAddress(),
  ]);
  if (!product) notFound();

  // Keep the product's current category selectable even if it isn't in the public list
  const options = categories.some((c) => c.slug === product.category)
    ? categories
    : [...categories, { slug: product.category, title: product.category }];

  return (
    <>
      <PageHead title="Edit product" sub={product.title}>
        {product.status === "available" && (
          <ButtonLink href={`/marketplace/product/${encodeURIComponent(product.id)}`} icon="out">
            See it in the shop
          </ButtonLink>
        )}
        <DeleteProductButton id={product.id} title={product.title} />
      </PageHead>
      <ProductForm
        categories={options}
        affiliate={affiliate}
        hasPickupAddress={Boolean(pickup)}
        values={{
          id: product.id,
          title: product.title,
          description: product.description,
          price: product.price,
          quantity: product.quantity,
          deliveryFee: product.deliveryFee || "",
          deliveryMode: product.deliveryMode,
          // Older products may carry size 3, which Kwik doesn't offer
          packageSize: Math.min(product.packageSize, 2),
          affiliateRate: product.affiliateRate || "",
          category: product.category,
          location: product.location,
          status: product.status,
          images: product.imageFiles.map((file, i) => ({ file, url: product.images[i] ?? "" })),
          sizes: product.sizes,
          colors: product.colors,
        }}
      />
    </>
  );
}
