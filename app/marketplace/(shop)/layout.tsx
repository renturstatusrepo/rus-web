import Header from "@/components/Header";
import Footer from "@/components/Footer";
import MarketplaceNav from "@/components/marketplace/MarketplaceNav";

export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-x-hidden bg-slate-50">
      <Header />
      <MarketplaceNav />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
