import type { MetadataRoute } from "next";
import { address } from "@/lib/address";
import { preview } from "@/lib/preview";

export default function robots(): MetadataRoute.Robots {
  if (preview) return { rules: { userAgent: "*", disallow: "/" } };
  return { rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api/"] }, sitemap: `${address}/sitemap.xml` };
}
