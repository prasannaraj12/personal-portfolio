import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  // The home page is the 3D desk, a plain static page in public/desk.
  // To bring the previous home page (app/page.tsx) back, remove this rewrite.
  async rewrites() {
    return { beforeFiles: [{ source: "/", destination: "/desk/index.html" }], afterFiles: [], fallback: [] };
  },
  async redirects() {
    return [{ source: "/desk", destination: "/", permanent: false }];
  },
};

export default nextConfig;
