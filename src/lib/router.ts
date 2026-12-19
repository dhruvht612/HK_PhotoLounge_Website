import { useSyncExternalStore } from "react";
import { flushSync } from "react-dom";

const subscribe = (fn: () => void) => {
  window.addEventListener("popstate", fn);
  return () => window.removeEventListener("popstate", fn);
};

/** The current address. Re-renders on links, Back and Forward. */
export function useUrl(): URL {
  return new URL(useSyncExternalStore(subscribe, () => window.location.href));
}

/** "/about/" and "/about" are the same page. */
export const pathOf = (url: { pathname: string }) => url.pathname.replace(/\/+$/, "") || "/";

export function navigate(to: string, replace = false) {
  const url = new URL(to, window.location.href);
  // A change of query alone (the portfolio filter) keeps the visitor where they are.
  const newPage = pathOf(url) !== pathOf(window.location) || url.hash !== window.location.hash;

  const commit = () => {
    history[replace ? "replaceState" : "pushState"](null, "", url);
    flushSync(() => window.dispatchEvent(new PopStateEvent("popstate")));
    if (!newPage) return;
    window.scrollTo({ top: 0, behavior: "instant" });
    document.getElementById("main")?.focus({ preventScroll: true });
  };

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (newPage && !reduced && "startViewTransition" in document) document.startViewTransition(commit);
  else commit();
}

/** Document click handler: plain clicks on links that start with "/" change page without a reload. */
export function followLink(e: MouseEvent) {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = (e.target as Element).closest("a");
  const href = a?.getAttribute("href");
  if (!a || !href?.startsWith("/") || href.startsWith("//") || a.target) return;
  e.preventDefault();
  if (a.href === window.location.href) window.scrollTo({ top: 0 });
  else navigate(href);
}
