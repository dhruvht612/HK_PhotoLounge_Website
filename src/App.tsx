import { lazy, Suspense, useEffect } from "react";
import { isDemo, LIVE } from "./lib/config";
import { followLink, pathOf, useUrl } from "./lib/router";
import SiteApp from "./SiteApp";

// Loaded only when opened, so visitors to the public site never download them.
const DemoAdmin = lazy(() => import("./admin/AdminApp"));
const Studio = lazy(() => import("./admin/live/Studio"));
const Portal = lazy(() => import("./portal/PortalApp"));

// The portal's connection is fixed when its code first loads (lib/supabase.ts), so crossing between
// the demo and the real portal or studio loads the page again. That also starts the demo afresh.
let side: "demo" | "live" | undefined;

export default function App() {
  const url = useUrl();

  useEffect(() => {
    document.addEventListener("click", followLink);
    return () => document.removeEventListener("click", followLink);
  }, []);

  const admin = /^#\/admin(\/|$)/.test(url.hash);
  const demo = isDemo(url);
  const portal = demo || (LIVE && /^\/portal(\/|$)/.test(pathOf(url)));
  if (!admin && !portal) return <SiteApp />;
  const want = demo ? "demo" : LIVE ? "live" : undefined; // the sample-data admin needs no connection
  if (want && side && want !== side) {
    window.location.reload();
    return null;
  }
  side ??= want;
  return (
    <Suspense fallback={<div className="app-wait" role="status"><span className="sr-only">Opening</span></div>}>
      {admin ? LIVE ? <Studio /> : <DemoAdmin /> : <Portal />}
    </Suspense>
  );
}
