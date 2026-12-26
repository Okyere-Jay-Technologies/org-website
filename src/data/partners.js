/**
 * Clients and partners shown in the logo strip and on /partners.
 *
 * ALL ENTRIES ARE PLACEHOLDERS until the company supplies real logos.
 * A placeholder renders as a labeled tile ("Client logo" / "Partner logo"), never as a fake brand.
 * To add a real one: set name, type, logo (path under /public, ideally SVG or transparent PNG),
 * url (optional) and remove `placeholder`.
 */
const placeholders = (type, count) =>
  Array.from({ length: count }, (_, index) => ({
    id: `${type}-placeholder-${index + 1}`,
    name: type === "client" ? `Client ${index + 1}` : `Partner ${index + 1}`,
    type,
    logo: null,
    url: null,
    placeholder: true,
  }));

export const partners = [...placeholders("partner", 6), ...placeholders("client", 6)];
