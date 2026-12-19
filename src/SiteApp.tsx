import { useCallback, useState } from "react";
import type { Filter } from "./data/photos";
import { SESSION_TYPES, type SessionType } from "./data/site";
import { useScrollSpy } from "./hooks/useScrollSpy";
import { scrollToSection } from "./lib/scroll";
import { Header } from "./components/Header";
import { MobileMenu } from "./components/MobileMenu";
import { Hero } from "./components/Hero";
import { About } from "./components/About";
import { Services } from "./components/Services";
import { Portfolio } from "./components/Portfolio";
import { Testimonials } from "./components/Testimonials";
import { Faq } from "./components/Faq";
import { Contact } from "./components/Contact";
import { Footer } from "./components/Footer";

export default function SiteApp() {
  const active = useScrollSpy();
  const [menu, setMenu] = useState(false);
  const [filter, setFilter] = useState<Filter>("All");
  const [session, setSession] = useState<SessionType>(SESSION_TYPES[0]);
  const [focusSignal, setFocusSignal] = useState(0);

  const closeMenu = useCallback(() => setMenu(false), []);

  const openPortfolio = useCallback((f: Filter) => {
    setFilter(f);
    scrollToSection("portfolio");
  }, []);

  const ask = useCallback((s: SessionType) => {
    setSession(s);
    setFocusSignal((n) => n + 1);
    scrollToSection("contact");
  }, []);

  return (
    <>
      <a className="skip-link" href="#about">
        Skip to content
      </a>
      <Header active={active} menuOpen={menu} onMenu={() => setMenu(true)} />
      <MobileMenu open={menu} active={active} onClose={closeMenu} />
      <main>
        <Hero />
        <About />
        <Services onPortfolio={openPortfolio} onAsk={ask} />
        <Portfolio filter={filter} onFilter={setFilter} />
        <Testimonials />
        <Faq />
        <Contact session={session} onSession={setSession} focusSignal={focusSignal} />
      </main>
      <Footer />
    </>
  );
}
