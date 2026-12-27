/**
 * Choices shared by the admin forms and the admin APIs, taken from the same data the public site
 * uses, so a value picked in the admin is always one the site knows how to show.
 * Pure (data files only, no path aliases): safe in the browser, the server and tests.
 */
import { GALLERY_CATEGORIES } from "../data/gallery.js";
import { POST_CATEGORIES } from "../data/posts.js";
import { services } from "../data/services.js";

export { GALLERY_CATEGORIES, POST_CATEGORIES };
export const SERVICE_SLUGS = services.map((s) => s.slug);
export const PARTNER_TYPES = ["partner", "client"];
export const IMPACT_SECTIONS = ["community", "training", "sustainability"];
export const JOB_TYPES = ["Full-time", "Part-time", "Contract", "Internship", "Temporary"];
