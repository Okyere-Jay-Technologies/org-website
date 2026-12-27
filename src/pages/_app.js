import "@/styles/main.scss";

import { Inter, Playfair_Display } from "next/font/google";
import { SiteDataProvider } from "@/components/layout/SiteData";
import SiteLayout from "@/components/layout/SiteLayout";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import CookieConsent from "@/components/ui/CookieConsent";
import WhatsAppButton from "@/components/ui/WhatsAppButton";
import NewsletterPopup from "@/components/ui/NewsletterPopup";

// Self-hosted by next/font at build time: no request to Google from the browser.
const inter = Inter({ subsets: ["latin"], display: "swap" });
const playfair = Playfair_Display({ subsets: ["latin"], display: "swap" });

export default function App({ Component, pageProps }) {
  const { layout, ...props } = pageProps;
  // Pages opt out of the public layout (for example the admin area) with `Page.layout = "none"`.
  const page = <Component {...props} />;

  return (
    <ThemeProvider>
      {/* Expose the font families as tokens on :root, where --font-*-stack is defined. */}
      <style jsx global>{`
        :root {
          --font-body: ${inter.style.fontFamily};
          --font-heading: ${playfair.style.fontFamily};
        }
      `}</style>
      {/* No layout data means an internal Next.js page (for example _error): render it bare. */}
      {Component.layout === "none" || !layout ? (
        page
      ) : (
        <SiteDataProvider value={layout}>
          <SiteLayout>{page}</SiteLayout>
          <WhatsAppButton number={layout.site.whatsapp} />
          <CookieConsent />
          <NewsletterPopup />
        </SiteDataProvider>
      )}
    </ThemeProvider>
  );
}
