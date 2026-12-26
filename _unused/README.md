# `_unused/`: archived template and earlier-site material

Nothing in this folder is built, served or routed. Next.js only builds `src/pages`
and serves `public/`, and this folder sits outside both. ESLint ignores it (`.eslintignore`),
and `jsconfig.json` excludes it.

Everything was moved here with `git mv`, so each file keeps its history.
Nothing was deleted.

## Contents

| Folder | Files | What it is | Origin |
|---|---|---|---|
| `pages/home-variants/` | 7 | The Axtra homepages: digital-agency, digital-marketing, creative-agency, startup-agency, design-studio, modern-agency, personal-portfolio | Axtra template |
| `pages/dark-variants/` | 32 | The `*-dark.jsx` twin of every template page (same page with `defaultMode="dark"`) | Axtra template |
| `pages/about/`, `services/`, `portfolio/`, `blog/`, `team/`, `career/`, `contact/`, `faq/`, `error/` | 25 | Inner template pages, grouped by type | Axtra template |
| `pages/api/` | 1 | `hello.js`, the default Next.js API example | create-next-app |
| `components/` | 123 | Every template component the company pages do not import. Mirrors the old `src/components/<folder>/` layout, including `common/layout/RootLayout.jsx` | Axtra template |
| `data/` | 2 | `navData.json`, `searchData.json` (template navigation and demo search) | Axtra template |
| `lib/utils/` | 2 | `animationCharCome.js`, `animationWordCome.js` (GSAP SplitText heading effects) | Axtra template |
| `lib/plugins/` | 1 | `index.js`, re-exports of the GSAP plugins and chroma | Axtra template |
| `styles/scss/` | 48 | The template SCSS (`master.scss` with utils, components and layout partials, including the RTL and dark overrides) | Axtra template |
| `styles/extra.css` | 1 | Template offcanvas menu styles | Axtra template |
| `public/imgs/` | 343 | Template images (the old `public/assets/imgs/`), including the template logos and favicon | Axtra template |
| `public/video/` | 3 | Demo videos: `hero-3.mp4`, `testimonial.mp4`, `video.mp4` | Axtra template |
| `public/gsap-plugins/`, `public/gsap-old/` | 10 | Old local copies of GSAP 3.11 plugins (ScrollTrigger, ScrollSmoother, ScrollToPlugin, SplitText) and chroma.js; `gsap-old` is an exact duplicate | Axtra template |
| `public/fonts/` | 1 | `newyork/FontsFree-Net-NewYork.ttf` (licence unclear; check before any commercial use) | Axtra template |
| `public/root/` | 4 | `next.svg`, `vercel.svg`, `thirteen.svg`, and the template `favicon.ico` | create-next-app, Axtra |
| `from-main/` | 18 | Material from the `main` branch the rebuild does not use: 15 3D images, 2 one-off scripts, and `content.md` with the old copy, including the claims that must not be published | `main` branch |

The six tech-stack logos (AWS, Azure, Google Cloud, Docker, Kubernetes, React) and 21 of the
3D images from `main` **are** used (see `scripts/image-manifest.mjs`). They live in `public/images/`.

## Restoring something

1. Move it back with `git mv`, for example
   `git mv _unused/components/faq/Faq1.jsx src/components/faq/Faq1.jsx`.
2. Fix its imports:
   - Template components import images by relative path, such as
     `../../../public/assets/imgs/...`. Move the images back to `public/assets/imgs/`
     or point the imports at their new location.
   - Template components expect the template styles (`styles/scss/master.scss`), Bootstrap CSS,
     Font Awesome CSS and, for some, jQuery, Swiper, react-bootstrap or react-parallax-tilt.
     These packages are still installed; the CSS imports were removed from `src/pages/_app.js`.
   - GSAP plugins: import them from the npm package (`gsap/ScrollTrigger` and so on).
     Since GSAP 3.13 all plugins are free in the public package.
3. Template pages wrap themselves in `RootLayout`, while `_app.js` now wraps every page in
   `SiteLayout`. A restored template page would get both layouts. Rebuild it with the company
   components instead, or give it its own layout.
4. Old template URLs currently redirect (see `redirects()` in `next.config.js`). Remove the
   matching redirect if you restore a route.
