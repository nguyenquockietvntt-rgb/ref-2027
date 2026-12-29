import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  const base = getSiteUrl();
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/dang-ky", "/tra-cuu", "/chuong-trinh-pdf"],
        disallow: ["/admin", "/check-in", "/api/", "/ve/", "/xac-nhan/"],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
