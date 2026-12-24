import type { Metadata } from "next";
import Icon from "@/components/dashboard/icons";
import StoreForm from "@/components/dashboard/StoreForm";
import { ButtonLink, Chip, PageHead, Panel, PanelHead } from "@/components/dashboard/ui";
import PickupAddressForm from "@/components/marketplace/PickupAddressForm";
import { getAccount } from "@/lib/account";
import { plural } from "@/lib/dashboard";
import { getPickupAddress } from "@/lib/delivery";
import { getCategories } from "@/lib/marketplace";
import { placesEnabled } from "@/lib/places";
import { getMyBusiness, getMyProducts } from "@/lib/seller";

export const metadata: Metadata = { title: "Store settings", robots: { index: false } };

export default async function StoreSettingsPage() {
  const [account, business, products, pickup, categories] = await Promise.all([
    getAccount(),
    getMyBusiness(),
    getMyProducts(),
    getPickupAddress(),
    getCategories(),
  ]);
  const offering = products.filter((p) => p.affiliateRate > 0).length;

  const checklist = [
    { title: "Add your business details", detail: "Name, handle, category and state", done: Boolean(business?.name && business.handle && business.category && business.state) },
    { title: "Add your logo", detail: "Buyers see it on your store and orders", done: Boolean(business?.logo) },
    { title: "Add your first product", detail: products.length ? `${products.length} added` : "Buyers have nothing to order yet", done: products.length > 0 },
    { title: "Set a pickup address", detail: "Needed for Kwik delivery", done: Boolean(pickup) },
    {
      title: "Offer affiliates a commission",
      detail: products.length ? `${offering} of ${plural(products.length, "product")} so far` : "They sell for you and earn a share",
      done: products.length > 0 && offering === products.length,
    },
  ];

  return (
    <>
      <PageHead title="Store settings" sub="What buyers and riders need to know about your business.">
        {account?.username && (
          <ButtonLink href={`/marketplace/store/${encodeURIComponent(account.username)}`} icon="out">
            See my store page
          </ButtonLink>
        )}
      </PageHead>

      <div className="grid items-start gap-6 xl:grid-cols-[2fr_1fr]">
        <div className="flex min-w-0 flex-col gap-6">
          <Panel>
            <h2 className="text-lg font-semibold">Store profile</h2>
            <StoreForm
              store={{
                name: business?.name ?? "",
                handle: business?.handle ?? "",
                category: business?.category ?? "",
                state: business?.state ?? "",
                logo: business?.logo ?? null,
              }}
              categories={categories}
            />
          </Panel>

          <Panel>
            <div id="pickup" className="scroll-mt-24">
              <PanelHead title="Pickup address">{pickup && <Chip tone="green">Kwik is on</Chip>}</PanelHead>
              <p className="mt-0.5 max-w-xl text-sm leading-5 text-dash-muted">
                Kwik riders collect your parcels here. The buyer pays for the delivery, never you. Choose Kwik on each product you want riders to deliver.
              </p>
            </div>
            {placesEnabled() ? (
              <div className="mt-5">
                <PickupAddressForm
                  initial={
                    pickup && Number.isFinite(pickup.latitude) && Number.isFinite(pickup.longitude)
                      ? pickup
                      : { contactName: account?.name ?? "", phone: "", address: "", state: "", latitude: NaN, longitude: NaN, placeId: "" }
                  }
                  saved={Boolean(pickup)}
                />
              </div>
            ) : (
              <p className="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
                Address search is switched off on the website right now, so the pickup address can only be set in the RUS app.
              </p>
            )}
          </Panel>
        </div>

        <Panel>
          <PanelHead title="Store checklist">
            <p className="text-sm text-dash-muted">
              {checklist.filter((c) => c.done).length} of {checklist.length} done
            </p>
          </PanelHead>
          <ul className="-mb-3 mt-3 divide-y divide-dash-line border-t border-dash-line">
            {checklist.map((c) => (
              <li key={c.title} className="flex gap-3 py-3">
                <span className={`mt-px grid size-[22px] shrink-0 place-items-center rounded-full ${c.done ? "bg-[#14643f] text-white" : "border-2 border-[#9aa0bb]"}`}>
                  {c.done && <Icon name="check" size={14} />}
                </span>
                <div>
                  <p className="text-[15px] font-semibold leading-5">
                    {c.title}
                    <span className="sr-only">{c.done ? ", done" : ", not done"}</span>
                  </p>
                  <p className="text-[13px] leading-[18px] text-dash-muted">{c.detail}</p>
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </>
  );
}
