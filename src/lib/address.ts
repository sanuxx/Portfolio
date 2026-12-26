/** The site's public address, from SITE_URL in .env. Set it before the build that goes online. */
export const address = (process.env.SITE_URL || "http://localhost:3000").replace(/\/+$/, "");
