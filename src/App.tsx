import { lazy, Suspense, useEffect } from "react";
import { LIVE, PORTAL_ON } from "./lib/config";
import { followLink, pathOf, useUrl } from "./lib/router";
import SiteApp from "./SiteApp";

// Loaded only when opened, so visitors to the public site never download them.
const DemoAdmin = lazy(() => import("./admin/AdminApp"));
const Studio = lazy(() => import("./admin/live/Studio"));
const Portal = lazy(() => import("./portal/PortalApp"));

export default function App() {
  const url = useUrl();

  useEffect(() => {
    document.addEventListener("click", followLink);
    return () => document.removeEventListener("click", followLink);
  }, []);

  const admin = /^#\/admin(\/|$)/.test(url.hash);
  const portal = PORTAL_ON && /^\/portal(\/|$)/.test(pathOf(url));
  if (!admin && !portal) return <SiteApp />;
  return (
    <Suspense fallback={<p className="wrap" style={{ paddingTop: 80 }} role="status">Opening…</p>}>
      {admin ? LIVE ? <Studio /> : <DemoAdmin /> : <Portal />}
    </Suspense>
  );
}
