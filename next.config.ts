import type { NextConfig } from "next";

// Product photos, store logos and avatars are served from ASSET_URL: the RUS assets CDN in production,
// or local Supabase storage when developing against a local API.
const assets = new URL(process.env.ASSET_URL || "https://rus-assets.fra1.cdn.digitaloceanspaces.com");
const assetsAreLocal = ["localhost", "127.0.0.1"].includes(assets.hostname);

const nextConfig: NextConfig = {
  images: {
    // Serve images as-is instead of through Vercel Image Optimization: the account's monthly
    // optimization allowance ran out and Vercel answered every /_next/image request with 402.
    unoptimized: true,
    remotePatterns: [
      { protocol: "https", hostname: "rus-assets.fra1.cdn.digitaloceanspaces.com", pathname: "/images/**" },
      {
        protocol: assets.protocol === "http:" ? "http" : "https",
        hostname: assets.hostname,
        port: assets.port,
        pathname: `${assets.pathname.replace(/\/$/, "")}/images/**`,
      },
    ],
    // Next refuses to optimise images from private addresses unless told to; only ever for local development
    dangerouslyAllowLocalIP: assetsAreLocal,
  },
  // Every address a shared link has ever used leads to one page per thing. Redirects run before the
  // affiliate proxy and keep the query, so ?ref= codes are carried over, not stripped.
  async redirects() {
    return [
      { source: "/campaign/:id", destination: "/c/:id", permanent: true },
      { source: "/ads/:id", destination: "/c/:id", permanent: true },
      { source: "/p/:id", destination: "/marketplace/product/:id", permanent: true },
      { source: "/product/:id", destination: "/marketplace/product/:id", permanent: true },
      { source: "/business/:username", destination: "/u/:username", permanent: true },
      { source: "/event/:id", destination: "/e/:id", permanent: true },
      { source: "/good/:id", destination: "/g/:id", permanent: true },
      { source: "/coupon/:id", destination: "/cp/:id", permanent: true },
      // Addresses from before buying and selling shared one dashboard
      { source: "/marketplace/account", destination: "/dashboard", permanent: false },
      { source: "/marketplace/sell/creators", destination: "/marketplace/sell/briefs", permanent: false },
      { source: "/marketplace/sell/wallet/:path*", destination: "/dashboard/wallet/:path*", permanent: false },
    ];
  },
  // Product photos are sent through server actions when sellers upload them
  experimental: {
    // Up to six 5 MB photos per product, plus the rest of the form
    serverActions: { bodySizeLimit: "32mb" },
  },
};

export default nextConfig;
