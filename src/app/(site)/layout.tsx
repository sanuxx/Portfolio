import type { Metadata, Viewport } from "next";
import { Hanken_Grotesk, Newsreader } from "next/font/google";
import { Cursor } from "@/components/Cursor";
import { Header } from "@/components/Header";
import { address } from "@/lib/address";
import { getProfile } from "@/lib/content";
import { preview } from "@/lib/preview";
import "./globals.css";

const display = Newsreader({ subsets: ["latin"], style: ["normal", "italic"], axes: ["opsz"], variable: "--font-newsreader" });
const text = Hanken_Grotesk({ subsets: ["latin"], variable: "--font-hanken" });

export async function generateMetadata(): Promise<Metadata> {
  const { name, title, intro } = await getProfile();
  return {
    metadataBase: new URL(address),
    title: `${name}, ${title}`,
    description: intro,
    alternates: { canonical: "./" },
    openGraph: { type: "website", siteName: name },
    twitter: { card: "summary_large_image" },
    robots: preview ? { index: false, follow: false } : undefined,
  };
}

export const viewport: Viewport = { themeColor: "#faf9f7", colorScheme: "light" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { name } = await getProfile();
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${display.variable} ${text.variable}`}>
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <Header name={name} />
        {children}
        <Cursor />
      </body>
    </html>
  );
}
