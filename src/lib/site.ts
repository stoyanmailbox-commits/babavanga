/**
 * Public address of the site, used for absolute links in metadata (share images, language versions).
 * Set SITE_URL at build time once there is a domain; until then it is the GitHub Pages address.
 */
export const siteUrl = new URL(process.env.SITE_URL || "https://stoyanmailbox-commits.github.io/babavanga/");
