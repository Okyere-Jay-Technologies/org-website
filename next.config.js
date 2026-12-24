/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Pin the project root so a lockfile in a parent folder is not picked up.
  outputFileTracingRoot: __dirname,
  sassOptions: {
    // The SCSS still uses @import. Moving to @use changes how @extend applies
    // across files (dark/RTL theme selectors), so it needs a manual rework.
    // "legacy-js-api" comes from how Next.js calls Sass, not from our code.
    silenceDeprecations: ["import", "legacy-js-api"],
  },
}

module.exports = nextConfig
