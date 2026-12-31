import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cache Components are off on purpose: nearly every page is per-request behind a login, and with
  // them on, request-time notFound() answers HTTP 200 instead of 404 (see docs/04-decisions.md).
  async headers() {
    // Party links carry the access token in the URL; never send it to other sites as a referrer.
    return [{ source: "/formular/:path*", headers: [{ key: "Referrer-Policy", value: "no-referrer" }] }];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
