import "@/styles/main.scss";

import { Inter, Playfair_Display } from "next/font/google";
import SiteLayout from "@/components/layout/SiteLayout";
import { ThemeProvider } from "@/components/theme/ThemeProvider";

// Self-hosted by next/font at build time: no request to Google from the browser.
const inter = Inter({ subsets: ["latin"], display: "swap" });
const playfair = Playfair_Display({ subsets: ["latin"], display: "swap" });

export default function App({ Component, pageProps }) {
  return (
    <ThemeProvider>
      {/* Expose the font families as tokens on :root, where --font-*-stack is defined. */}
      <style jsx global>{`
        :root {
          --font-body: ${inter.style.fontFamily};
          --font-heading: ${playfair.style.fontFamily};
        }
      `}</style>
      <SiteLayout>
        <Component {...pageProps} />
      </SiteLayout>
    </ThemeProvider>
  );
}
