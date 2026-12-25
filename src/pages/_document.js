import { Html, Head, Main, NextScript } from "next/document";
import { DEFAULT_THEME, themeInitScript } from "@/lib/theme";

export default function Document() {
  return (
    <Html lang="en" data-theme={DEFAULT_THEME}>
      <Head>
        <meta name="color-scheme" content="light dark" />
        <link
          href="https://fonts.googleapis.com/css2?family=Kanit:wght@300;400;500;600;700&display=swap"
          rel="stylesheet"
        ></link>
        <link
          rel="icon"
          type="image/x-icon"
          href="/assets/imgs/logo/favicon.png"
        />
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
