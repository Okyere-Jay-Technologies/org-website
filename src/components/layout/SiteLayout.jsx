import Footer from "./Footer";
import Header from "./Header";
import RouteProgress from "./RouteProgress";
import ScrollTop from "./ScrollTop";

/** Shared layout for every company page: header, main content, footer. */
export default function SiteLayout({ children }) {
  return (
    <div className="ojt-site">
      <Header />
      <main id="main-content" className="ojt-main" tabIndex={-1}>
        {children}
      </main>
      <Footer />
      <RouteProgress />
      <ScrollTop />
    </div>
  );
}
