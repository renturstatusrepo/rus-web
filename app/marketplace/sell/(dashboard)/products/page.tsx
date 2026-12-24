import type { Metadata } from "next";
import Link from "next/link";
import Icon from "@/components/dashboard/icons";
import { ButtonLink, Chip, Empty, Filters, Notice, PageHead, Search, Thumb, type Tone } from "@/components/dashboard/ui";
import BulkAffiliate from "@/components/marketplace/BulkAffiliate";
import { getAffiliateSettings } from "@/lib/affiliate";
import { LOW_STOCK, plural } from "@/lib/dashboard";
import { formatPrice } from "@/lib/format";
import { humanizeCategory } from "@/lib/marketplace";
import { getMyProducts, type ProductStatus, type SellerProduct } from "@/lib/seller";

export const metadata: Metadata = { title: "Your products", robots: { index: false } };

const PATH = "/marketplace/sell/products";
const STATUS: Record<ProductStatus, { slug: string; label: string; tone: Tone }> = {
  available: { slug: "for-sale", label: "For sale", tone: "green" },
  "sold out": { slug: "sold-out", label: "Sold out", tone: "amber" },
  draft: { slug: "draft", label: "Draft", tone: "grey" },
};
const STATUSES = Object.keys(STATUS) as ProductStatus[];

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

function href(status: string | undefined, q: string) {
  const params = new URLSearchParams();
  if (status) params.set("status", status);
  if (q) params.set("q", q);
  return params.size ? `${PATH}?${params}` : PATH;
}

function Row({ product: p }: { product: SellerProduct }) {
  const low = p.status === "available" && p.quantity > 0 && p.quantity <= LOW_STOCK;
  const options = p.sizes.length + p.colors.length;
  const edit = `${PATH}/${encodeURIComponent(p.id)}/edit`;
  const label = "text-dash-muted lg:hidden";
  return (
    <li className="grid items-center gap-x-4 gap-y-3 px-4 py-3.5 lg:grid-cols-[minmax(0,2.4fr)_repeat(5,minmax(0,1fr))_76px]">
      <div className="flex min-w-0 items-center gap-3.5">
        <label className="-m-2 grid size-10 shrink-0 cursor-pointer place-items-center">
          <input type="checkbox" name="productIds" value={p.id} aria-label={`Select ${p.title}`} className="size-5 accent-dash-accent" />
        </label>
        <Thumb src={p.images[0]} />
        <div className="min-w-0">
          <Link href={edit} className="line-clamp-2 text-[15px] font-semibold leading-5 hover:text-dash-accent">
            {p.title}
          </Link>
          <p className="truncate text-[13px] text-dash-muted">
            {humanizeCategory(p.category)}
            {options > 0 && ` · ${plural(options, "option")}`}
          </p>
        </div>
      </div>
      <p className="flex justify-between text-[15px] font-semibold tabular-nums lg:block lg:text-right">
        <span className={`font-normal ${label}`}>Price</span>
        {formatPrice(p.price)}
      </p>
      <p className={`flex justify-between text-[15px] tabular-nums lg:block lg:text-right ${low ? "font-semibold text-[#855000]" : p.quantity <= 0 ? "font-semibold text-[#9b2417]" : ""}`}>
        <span className={`font-normal ${label}`}>Stock</span>
        {low ? `${p.quantity}, running low` : p.quantity}
      </p>
      <p className="flex justify-between text-[15px] lg:block">
        <span className={label}>Delivery</span>
        {p.deliveryMode === "kwik" ? (
          <span className="inline-flex items-center gap-1.5">
            <Icon name="bike" size={18} /> Kwik rider
          </span>
        ) : (
          `You, ${p.deliveryFee > 0 ? formatPrice(p.deliveryFee) : "free"}`
        )}
      </p>
      <p className="flex justify-between text-[15px] lg:block">
        <span className={label}>Affiliates earn</span>
        {p.affiliateRate > 0 ? `${p.affiliateRate}%` : <span className="text-dash-muted">Not offered</span>}
      </p>
      <p className="flex items-center justify-between lg:block">
        <span className={`text-[15px] ${label}`}>Status</span>
        <Chip tone={STATUS[p.status].tone}>{STATUS[p.status].label}</Chip>
      </p>
      <ButtonLink href={edit} className="!px-3">
        Edit
      </ButtonLink>
    </li>
  );
}

export default async function SellerProductsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [products, affiliate, raw] = await Promise.all([getMyProducts(), getAffiliateSettings(), searchParams]);
  const status = STATUSES.find((s) => STATUS[s].slug === one(raw.status));
  const q = (one(raw.q) ?? "").trim().slice(0, 80);
  const saved = one(raw.saved);

  const found = q ? products.filter((p) => p.title.toLowerCase().includes(q.toLowerCase())) : products;
  const list = status ? found.filter((p) => p.status === status) : found;
  const forSale = products.filter((p) => p.status === "available").length;

  return (
    <>
      <PageHead title="Products" sub={`${plural(products.length, "product")}, ${forSale} for sale`}>
        {products.length > 0 && <Search action={PATH} label="Search products" value={q} keep={{ status: status && STATUS[status].slug }} />}
        <ButtonLink href={`${PATH}/new`} kind="primary" icon="plus">
          Add product
        </ButtonLink>
      </PageHead>

      {saved && <Notice tone="good">Saved “{saved}”.</Notice>}
      {raw.deleted && <Notice tone="good">Product deleted.</Notice>}
      {raw.failed && <Notice tone="bad">We couldn’t delete that product. Please try again.</Notice>}

      {products.length === 0 ? (
        <Empty
          title="No products yet"
          action={
            <ButtonLink href={`${PATH}/new`} kind="primary" icon="plus">
              Add product
            </ButtonLink>
          }
        >
          Add photos, a price and a description, and buyers can start ordering.
        </Empty>
      ) : (
        <>
          <Filters
            label="Filter products"
            items={[
              { label: "All", href: href(undefined, q), count: found.length, active: !status },
              ...STATUSES.map((s) => ({
                label: STATUS[s].label,
                href: href(STATUS[s].slug, q),
                count: found.filter((p) => p.status === s).length,
                active: s === status,
              })),
            ]}
          />
          {list.length === 0 ? (
            <Empty title="No products match">{q ? `Nothing found for “${q}”.` : "There are none in this group."}</Empty>
          ) : (
            <BulkAffiliate productCount={products.length} minRate={affiliate.minRate} maxRate={affiliate.maxRate}>
              <div className="rounded-[14px] border border-dash-line bg-white">
                <div
                  aria-hidden="true"
                  className="hidden grid-cols-[minmax(0,2.4fr)_repeat(5,minmax(0,1fr))_76px] gap-x-4 border-b border-dash-line px-4 py-3 text-[13px] font-semibold text-dash-muted lg:grid"
                >
                  <span>Product</span>
                  <span className="text-right">Price</span>
                  <span className="text-right">Stock</span>
                  <span>Delivery</span>
                  <span>Affiliates earn</span>
                  <span>Status</span>
                </div>
                <ul className="divide-y divide-dash-line">
                  {list.map((p) => (
                    <Row key={p.id} product={p} />
                  ))}
                </ul>
              </div>
            </BulkAffiliate>
          )}
        </>
      )}
    </>
  );
}
