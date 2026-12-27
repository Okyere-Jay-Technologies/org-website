import { Html, Head, Main, NextScript } from "next/document";
import { DEFAULT_THEME, themeInitScript } from "@/lib/theme";

// Search engine ownership tokens (public by design): set in Vercel, then click Verify in
// Google Search Console / Bing Webmaster Tools. Only safe token characters are allowed.
const token = (value) => (/^[A-Za-z0-9_-]{10,100}$/.test(value ?? "") ? value : "");
const GOOGLE_VERIFICATION = token(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION);
const BING_VERIFICATION = token(process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION);

export default function Document() {
  return (
    <Html lang="en" data-theme={DEFAULT_THEME}>
      <Head>
        <meta name="color-scheme" content="light dark" />
        <meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)" />
        <meta name="theme-color" content="#0a1317" media="(prefers-color-scheme: dark)" />
        <link rel="icon" href="/brand/favicon.ico" sizes="any" />
        <link rel="icon" href="/brand/favicon-32.png" type="image/png" sizes="32x32" />
        <link rel="apple-touch-icon" href="/brand/apple-touch-icon.png" />
        <link rel="manifest" href="/site.webmanifest" />
        {GOOGLE_VERIFICATION && <meta name="google-site-verification" content={GOOGLE_VERIFICATION} />}
        {BING_VERIFICATION && <meta name="msvalidate.01" content={BING_VERIFICATION} />}
      </Head>
      <body>
        {/* Runs before the page paints so the saved theme never flashes. */}
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}
