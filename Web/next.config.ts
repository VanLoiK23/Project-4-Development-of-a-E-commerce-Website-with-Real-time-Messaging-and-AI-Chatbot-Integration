import type { NextConfig } from "next";

const rawBackendUrl =
  process.env.BACKEND_INTERNAL_URL ||
  process.env.NEXT_PUBLIC_BACKEND_URL ||
  "http://backend:8080";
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
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
    ],
  },
  output: "standalone",
  async rewrites() {
    const moduleRoutes = [
      ["slides", "banner"],
      ["articles", "bai-viet"],
      ["warehouses", "khu-vuc-kho"],
      ["suppliers", "nha-cung-cap"],
      ["discounts", "ma-giam-gia"],
      ["article-comments", "QuanlicommentArticles_controller/api"],
      ["image-upload", "uploads/image"],
    ] as const;
    const attributeRoutes = [
      ["brands", "brands"],
      ["origins", "xuatxu"],
      ["colors", "color"],
      ["ram", "ram"],
      ["rom", "rom"],
    ] as const;

    return [
      ...moduleRoutes.flatMap(([module, backendPath]) => [
        {
          source: `/api/admin/${module}`,
          destination: `${cleanBackendUrl}/quan-tri/${backendPath}`,
        },
        {
          source: `/api/admin/${module}/:path*`,
          destination: `${cleanBackendUrl}/quan-tri/${backendPath}/:path*`,
        },
      ]),
      ...attributeRoutes.flatMap(([type, backendType]) => [
        {
          source: `/api/admin/attributes/${type}`,
          destination: `${cleanBackendUrl}/quan-tri/thuoc-tinh/${backendType}`,
        },
        {
          source: `/api/admin/attributes/${type}/:path*`,
          destination: `${cleanBackendUrl}/quan-tri/thuoc-tinh/${backendType}/:path*`,
        },
      ]),
      {
        source: "/api/:path*",
        destination: `${cleanBackendUrl}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;