import "bootstrap/dist/css/bootstrap.min.css";
import "../../public/assets/scss/master.scss";
import "@/styles/extra.css";
import "@fortawesome/fontawesome-svg-core/styles.css";
import "@fortawesome/fontawesome-free/css/all.min.css";

import { config } from "@fortawesome/fontawesome-svg-core";
import { Inter, Playfair_Display } from "next/font/google";
import SiteLayout from "@/components/layout/SiteLayout";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import { LEGACY_ROUTES } from "@/lib/legacyRoutes";

config.autoAddCss = false;

// Self-hosted by next/font at build time: no request to Google from the browser.
const inter = Inter({ subsets: ["latin"], display: "swap" });
const playfair = Playfair_Display({ subsets: ["latin"], display: "swap" });

export default function App({ Component, pageProps, router }) {
  const page = <Component {...pageProps} />;
  return (
    <ThemeProvider>
      {/* Expose the font families as tokens on :root, where --font-*-stack is defined. */}
      <style jsx global>{`
        :root {
          --font-body: ${inter.style.fontFamily};
          --font-heading: ${playfair.style.fontFamily};
        }
      `}</style>
      {LEGACY_ROUTES.has(router.pathname) ? page : <SiteLayout>{page}</SiteLayout>}
    </ThemeProvider>
  );
}
