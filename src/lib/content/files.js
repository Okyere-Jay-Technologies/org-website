/**
 * File-backed content source. Reads src/data/*. Used in development and tests,
 * and whenever Supabase is not configured.
 */
import * as about from "../../data/about.js";
import * as company from "../../data/company.js";
import { image } from "../../data/images.js";
import { GALLERY_CATEGORIES, gallery } from "../../data/gallery.js";
import { impact } from "../../data/impact.js";
import { industries } from "../../data/industries.js";
import { posts } from "../../data/posts.js";
import { roles } from "../../data/careers.js";
import { partners } from "../../data/partners.js";
import { projects } from "../../data/projects.js";
import { serviceImage, services } from "../../data/services.js";
import { site } from "../../data/site.js";
import { team } from "../../data/team.js";

/** Turns an image path into { src, width, height, alt }. Objects (CMS media) pass through. */
export function resolveImage(value) {
  if (!value) return null;
  if (typeof value === "object") return value;
  return image(value);
}

const withImage = (item, key = "image") => ({ ...item, [key]: resolveImage(item[key]) });

export const fileSource = {
  name: "files",
  async site() {
    return site;
  },
  async services() {
    return services.map((service) => ({ ...service, image: resolveImage(serviceImage(service.slug)) }));
  },
  async industries() {
    return industries;
  },
  async projects() {
    return projects.map((project) => withImage(project));
  },
  async team() {
    return team.map((member) => withImage(member, "photo"));
  },
  async partners() {
    return partners.map((partner) => withImage(partner, "logo"));
  },
  async gallery() {
    return { items: gallery.map((item) => withImage(item)), categories: GALLERY_CATEGORIES };
  },
  async posts() {
    return posts.map((post) => withImage(post));
  },
  async roles() {
    return roles;
  },
  async page(key) {
    if (key === "about") {
      return {
        ...about,
        images: {
          hero: resolveImage("/images/company/data-center.webp"),
          overview: resolveImage("/images/company/devops-loop.webp"),
        },
      };
    }
    if (key === "impact") return impact;
    if (key === "company") {
      return {
        ...company,
        images: {
          hero: resolveImage("/images/hero/network.webp"),
          intro: resolveImage("/images/company/data-center.webp"),
          whyUs: resolveImage("/images/company/office.webp"),
          cta: resolveImage("/images/backgrounds/cta.webp"),
        },
      };
    }
    return null;
  },
};
