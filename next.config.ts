import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  // The 3D desk is a plain static page in public/desk. This gives it a short address.
  async redirects() {
    return [{ source: "/desk", destination: "/desk/index.html", permanent: false }];
  },
};

export default nextConfig;
