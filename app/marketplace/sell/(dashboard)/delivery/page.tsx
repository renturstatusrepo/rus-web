import { redirect } from "next/navigation";

/** Delivery settings moved into Store settings; old links and bookmarks still arrive here. */
export default function SellerDeliveryPage() {
  redirect("/marketplace/sell/settings#pickup");
}
