import type { MetadataRoute } from "next";
import { address } from "@/lib/address";
import { getBooks, getLessons, getProjects } from "@/lib/content";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [projects, lessons, books] = await Promise.all([getProjects(), getLessons(), getBooks()]);
  return ["", "/work", ...projects.map((p) => `/work/${p.slug}`), "/life", "/books", ...books.filter((b) => b.readable).map((b) => `/books/${b.slug}`), "/learn", ...lessons.map((l) => `/learn/${l.slug}`), "/research", "/must-read", "/only-a-spark", "/privacy"].map((path) => ({ url: address + path }));
}
