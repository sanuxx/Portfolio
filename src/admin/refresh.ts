import { revalidatePath } from "next/cache";
import type { Access, PayloadRequest } from "payload";

/** Nothing is readable through the public API. The site reads content on the server. */
export const signedIn: Access = ({ req }) => Boolean(req.user);

/** Rebuilds the public pages after a change, so edits appear straight away. */
export function refresh({ req }: { req: PayloadRequest }) {
  if (req.context.seeding) return;
  revalidatePath("/", "layout");
  revalidatePath("/sitemap.xml");
}
