import Footer from "@/components/Footer";
import Header from "@/components/Header";

/** The pages people land on from a link someone shared. */
export default function SharedLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen w-full flex-col overflow-x-hidden bg-slate-50">
      <Header />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-8 sm:py-12">{children}</main>
      <Footer />
    </div>
  );
}
