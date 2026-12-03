import type { NextConfig } from "next";

const rawBackendUrl =
  process.env.BACKEND_INTERNAL_URL || "http://backend:8080";
const cleanBackendUrl = rawBackendUrl
  .trim()
  .replace(/\/api\/?$/, "")
  .replace(/\/+$/, "");

const nextConfig: NextConfig = {
  experimental: {
    authInterrupts: true,
  },
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**.susercontent.com",
      },
    ],
  },
  output: "standalone",
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${cleanBackendUrl}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;