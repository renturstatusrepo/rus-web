import type { Metadata } from "next";
import PickupAddressForm from "@/components/marketplace/PickupAddressForm";
import { getAccount } from "@/lib/account";
import { getPickupAddress } from "@/lib/delivery";
import { placesEnabled } from "@/lib/places";

export const metadata: Metadata = { title: "Delivery settings", robots: { index: false } };

export default async function SellerDeliveryPage() {
  const [pickup, account] = await Promise.all([getPickupAddress(), getAccount()]);

  return (
    <div className="max-w-2xl space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="text-lg font-extrabold text-slate-900">Delivery with Kwik</h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Choose <strong>Kwik</strong> as the delivery option on a product and buyers see Kwik’s price for their address
          at checkout. When an order comes in, pack it and press <strong>Ready for pickup</strong> on the Orders tab. A Kwik
          rider collects it from the address below and delivers it. The buyer pays for delivery; it never comes out of
          your earnings.
        </p>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="text-lg font-extrabold text-slate-900">Pickup address</h2>
        <p className="mt-1 text-sm text-slate-500">Where Kwik riders collect your orders, and who they should ask for.</p>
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
      </section>
    </div>
  );
}
