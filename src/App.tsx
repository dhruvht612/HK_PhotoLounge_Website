import { lazy, Suspense, useEffect, useState } from "react";
import SiteApp from "./SiteApp";

// Loaded only at #/admin, so visitors to the public site never download it.
const AdminApp = lazy(() => import("./admin/AdminApp"));

const atAdmin = () => /^#\/admin(\/|$)/.test(window.location.hash);

export default function App() {
  const [admin, setAdmin] = useState(atAdmin);

  useEffect(() => {
    const onHash = () => setAdmin(atAdmin());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  if (!admin) return <SiteApp />;
  return (
    <Suspense fallback={<p className="wrap" style={{ paddingTop: 80 }} role="status">Opening the studio…</p>}>
      <AdminApp />
    </Suspense>
  );
}
