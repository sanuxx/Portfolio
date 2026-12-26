import { withPayload } from "@payloadcms/next/withPayload";
import type { NextConfig } from "next";

const dev = process.env.NODE_ENV === "development";
const secure = process.env.SITE_URL?.startsWith("https://");

/** The browser may only load things from this site itself. */
const policy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "font-src 'self' data:",
  "connect-src 'self' blob: data:",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const headers = [
  { key: "Content-Security-Policy", value: policy },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  // Only once the site has its secure address: browsers remember this for a year.
  ...(secure ? [{ key: "Strict-Transport-Security", value: "max-age=31536000" }] : []),
];

const config: NextConfig = {
  poweredByHeader: false,
  // They load their own files from disk, for the pages of books.
  serverExternalPackages: ["pdfjs-dist", "@napi-rs/canvas"],
  turbopack: { root: import.meta.dirname },
  images: { formats: ["image/avif", "image/webp"], qualities: [75, 90] },
  headers: async () => [{ source: "/(.*)", headers }],
};

export default withPayload(config, { devBundleServerPackages: false });
