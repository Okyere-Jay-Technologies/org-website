/**
 * Strings that must never appear in company data or rendered pages:
 * unverified claims carried over from the main branch, and Axtra template leftovers.
 * Shared by the data tests and scripts/routes.config.mjs.
 */
export const BANNED = [
  // Unverified claims from the earlier site.
  "99.99%",
  "99%",
  "uptime guarantee",
  "SOC2",
  "SOC 2",
  "50+ senior",
  "10+ enterprise",
  "5M+",
  "Michael Chen",
  "Elena Rodriguez",
  "David Kim",
  "global largest brands",
  "TECHNOLOGIES INC",
  "okyerejaytechnologies.xyz",
  // Template leftovers.
  "Axtra",
  "Wealcoder",
  "example.com",
  "buildyexample",
  "New York",
  "lorem ipsum",
];
