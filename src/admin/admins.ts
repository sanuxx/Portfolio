import { APIError, type CollectionConfig } from "payload";
import { signedIn } from "./refresh";

export const Admins: CollectionConfig = {
  slug: "admins",
  labels: { singular: "Admin", plural: "Admins" },
  admin: { useAsTitle: "email", group: "Settings" },
  auth: {
    maxLoginAttempts: 5,
    lockTime: 15 * 60 * 1000,
    tokenExpiration: 8 * 60 * 60,
    cookies: { sameSite: "Strict", secure: process.env.NODE_ENV === "production" },
  },
  access: { create: signedIn, read: signedIn, update: signedIn, delete: signedIn, unlock: signedIn },
  hooks: {
    beforeValidate: [
      async ({ operation, req, data }) => {
        const password = (data as { password?: string } | undefined)?.password;
        if (password && password.length < 12) throw new APIError("Use a password of at least 12 characters.", 400, null, true);
        // On a live server, a stranger must not be able to claim an empty admin.
        if (operation === "create" && !req.user && process.env.NODE_ENV === "production" && process.env.ADMIN_SETUP !== "1") {
          throw new APIError("Account setup is closed on this server.", 403, null, true);
        }
        return data;
      },
    ],
  },
  fields: [],
};
