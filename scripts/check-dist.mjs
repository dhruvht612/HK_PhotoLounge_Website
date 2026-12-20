// Checks the built site: every page has its own file and title, and every local file it loads exists.
// Run after `npm run build`. Node 22.18 or newer.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { PAGES } from '../src/data/pages.ts';

const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
const files = [...PAGES.map((p) => [`dist${p.path === '/' ? '' : p.path}/index.html`, p.title]), ['dist/404.html', 'Page not found | HK Photo Lounge']];

for (const [file, title] of files) {
  assert.ok(existsSync(file), `${file} is missing`);
  const html = readFileSync(file, 'utf8');
  assert.ok(html.includes(`<title>${esc(title)}</title>`), `${file} does not have the title "${title}"`);
  const assets = [...html.matchAll(/(?:src|href)="(\/[^"]+\.\w+)"/g)].map((m) => m[1]);
  assert.ok(assets.some((a) => a.endsWith('.js')), `${file} loads no script`);
  for (const a of assets) assert.ok(existsSync(`dist${a}`), `${file} loads ${a}, which was not built`);
}
console.log(`built site ok, ${files.length} pages`);
