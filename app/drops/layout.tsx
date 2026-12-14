import Footer from "@/components/Footer";
import Header from "@/components/Header";

/**
 * The site's own chrome, the way every page outside the marketplace carries it.
 *
 * Shared drop links land people here from a chat app, often with no idea what RUS is, so the way
 * back out to the rest of the site matters more here than on a page someone navigated to.
 */
export default function DropsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-screen w-full flex-col bg-slate-50">
      <Header />
      <div className="flex-1">{children}</div>
      <Footer />
    </div>
  );
}
