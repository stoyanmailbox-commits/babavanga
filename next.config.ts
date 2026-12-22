import type { NextConfig } from "next";

// Static export: the whole site is prebuilt HTML/JSON, so it can be hosted for free
// (GitHub Pages now; Vercel / Cloudflare Pages later without changes).
// BASE_PATH is set by the GitHub Pages workflow ("/babavanga"); empty locally.
const basePath = process.env.BASE_PATH ?? "";

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  basePath,
  // the build month picks the payroll rules (src/lib/pay.ts), so the page and the browser always agree
  env: { NEXT_PUBLIC_BASE_PATH: basePath, NEXT_PUBLIC_BUILD_MONTH: new Date().toISOString().slice(0, 7) },
  // two root layouts (redirect, [lang]) → the 404 page needs its own document
  experimental: { globalNotFound: true },
  images: { unoptimized: true },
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
