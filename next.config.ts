import createMDX from "@next/mdx";
import type { NextConfig } from "next";
import { labRedirect, legacyRedirects, movedRedirects } from "./src/lib/redirects";
import { siteHeaders } from "./src/lib/headers";

const nextConfig: NextConfig = {
  pageExtensions: ["ts", "tsx", "md", "mdx"],
  async headers() {
    return siteHeaders();
  },
  async redirects() {
    return [...legacyRedirects, ...movedRedirects, ...labRedirect(process.env.NODE_ENV)];
  },
};

const withMDX = createMDX({});

export default withMDX(nextConfig);
