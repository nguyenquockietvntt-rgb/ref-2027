import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/env";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = getSiteUrl();
  return [
    { url: `${base}/`, lastModified: new Date(), changeFrequency: "daily", priority: 1 },
    { url: `${base}/dang-ky`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/tra-cuu`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.6 },
    { url: `${base}/chuong-trinh-pdf`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/chinh-sach-bao-mat`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.3 },
    { url: `${base}/dieu-khoan-dang-ky`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.3 },
  ];
}
