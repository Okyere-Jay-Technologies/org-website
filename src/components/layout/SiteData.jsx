import { createContext, useContext } from "react";

/** Layout data (site facts and service summaries) from getLayoutData(), shared by header, footer and CTAs. */
const SiteDataContext = createContext(null);

export function SiteDataProvider({ value, children }) {
  return <SiteDataContext.Provider value={value}>{children}</SiteDataContext.Provider>;
}

export function useSiteData() {
  const value = useContext(SiteDataContext);
  if (!value) {
    throw new Error("Layout data missing: return pageProps() from the page's getStaticProps.");
  }
  return value;
}
