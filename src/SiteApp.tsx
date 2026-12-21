import { useCallback, useEffect, useState } from "react";
import { PAGES } from "./data/pages";
import { SERVICES } from "./data/services";
import { pathOf, useUrl } from "./lib/router";
import { About } from "./components/About";
import { BookPanel, Page } from "./components/Backdrop";
import { Contact } from "./components/Contact";
import { Faq } from "./components/Faq";
import { Footer } from "./components/Footer";
import { Header } from "./components/Header";
import { MobileMenu } from "./components/MobileMenu";
import { Portfolio } from "./components/Portfolio";
import { Services } from "./components/Services";
import { Home } from "./pages/Home";
import { ServicePage } from "./pages/ServicePage";

/** Add a page here and in data/pages.ts. */
function view(path: string, query: URLSearchParams) {
  const service = Object.values(SERVICES).find((s) => path === `/photography/${s.id}`);
  if (service) return <ServicePage s={service} />;

  switch (path) {
    case "/":
      return <Home />;
    case "/about":
      return (
        <Page
          bg="bg-about.webp"
          title="Harikishan Thakar"
          lede="A photographer based in Brampton, Ontario, creating work that feels intimate, patient, and alive with detail."
        >
          <About />
          <BookPanel />
        </Page>
      );
    case "/photography":
      return (
        <Page
          bg="bg-photography.webp"
          title="Photography"
          lede="From quiet details to once-in-a-lifetime celebrations, each session is photographed with care across Brampton and the Greater Toronto Area."
        >
          <Services />
          <BookPanel />
        </Page>
      );
    case "/portfolio":
      return (
        <Page bg="bg-portfolio.webp" title="Portfolio" lede="Wildlife, weddings, and intimate detail.">
          <Portfolio shown={query.get("show")} />
          <BookPanel />
        </Page>
      );
    case "/questions":
      return (
        <Page bg="bg-questions.webp" title="Questions" lede="How to book, and what I photograph.">
          <Faq />
          <BookPanel />
        </Page>
      );
    case "/contact":
      return (
        <Page bg="bg-contact.webp">
          <Contact asked={query.get("session")} />
        </Page>
      );
    case "/portal": // reached only while the portal is not connected, see lib/config.ts
      return (
        <Page bg="bg-contact.webp" title="The client portal is not open yet." lede="Until then, write or call and I will help you directly.">
          <p className="wrap page__way">
            <a className="btn btn--solid" href="/contact">
              Get in touch
            </a>
            <a className="btn btn--ghost" href="/demo">
              Try the demo
            </a>
          </p>
        </Page>
      );
    default:
      return (
        <Page bg="bg-questions.webp" title="This page does not exist." lede="The address may be mistyped, or the page may have moved.">
          <p className="wrap page__way">
            <a className="btn btn--solid" href="/">
              Go to the home page
            </a>
          </p>
        </Page>
      );
  }
}

export default function SiteApp() {
  const url = useUrl();
  const path = pathOf(url);
  const [menu, setMenu] = useState(false);
  const closeMenu = useCallback(() => setMenu(false), []);

  useEffect(() => {
    document.title = PAGES.find((p) => p.path === path)?.title ?? "Page not found | HK Photo Lounge";
  }, [path]);

  return (
    <>
      <a
        className="skip-link"
        href="#main"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById("main")?.focus();
        }}
      >
        Skip to content
      </a>
      <Header path={path} menuOpen={menu} onMenu={() => setMenu(true)} />
      <MobileMenu open={menu} path={path} onClose={closeMenu} />
      <main id="main" tabIndex={-1} key={path}>
        {view(path, url.searchParams)}
      </main>
      <Footer />
    </>
  );
}
