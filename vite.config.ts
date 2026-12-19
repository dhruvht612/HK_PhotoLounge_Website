import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { PAGES } from "./src/data/pages";

/**
 * Writes dist/about/index.html and so on, each with its own title and description, so every page has a
 * real address on any static host. 404.html lets the app show its own "not found" page.
 */
function pages(): Plugin {
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
  return {
    name: "pages",
    apply: "build",
    closeBundle() {
      const html = readFileSync("dist/index.html", "utf8");
      const fill = (title: string, description: string) =>
        html
          .replace(/(<title>)[^<]*/, (_, start) => start + esc(title))
          .replace(/(name="description"\s+content=")[^"]*/, (_, start) => start + esc(description))
          .replace(/(property="og:title" content=")[^"]*/, (_, start) => start + esc(title))
          .replace(/(property="og:description" content=")[^"]*/, (_, start) => start + esc(description));
      for (const p of PAGES.slice(1)) {
        mkdirSync(`dist${p.path}`, { recursive: true });
        writeFileSync(`dist${p.path}/index.html`, fill(p.title, p.description));
      }
      writeFileSync("dist/404.html", fill("Page not found | HK Photo Lounge", ""));
    },
  };
}

export default defineConfig({
  plugins: [react(), pages()],
});
