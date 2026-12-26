import { notFound } from "next/navigation";

/** Any address without a page of its own. */
export default function Missing() {
  notFound();
}
