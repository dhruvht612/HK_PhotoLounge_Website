import { lazy, Suspense, useEffect } from "react";
import { followLink, useUrl } from "./lib/router";
import SiteApp from "./SiteApp";

// Loaded only at /#/admin, so visitors to the public site never download it.
const AdminApp = lazy(() => import("./admin/AdminApp"));

export default function App() {
  const { hash } = useUrl();

  useEffect(() => {
    document.addEventListener("click", followLink);
    return () => document.removeEventListener("click", followLink);
  }, []);

  if (!/^#\/admin(\/|$)/.test(hash)) return <SiteApp />;
  return (
    <Suspense fallback={<p className="wrap" style={{ paddingTop: 80 }} role="status">Opening the studio…</p>}>
      <AdminApp />
    </Suspense>
  );
}
