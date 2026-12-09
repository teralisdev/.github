/* Renders the art for the GitHub organisation profile (teralisdev/.github).
 *
 * The banner, the footer strip and the section rules are drawn by the site's
 * own terrain, wordmark, grain and fonts, so this runs against a checkout of
 * the site repo with its dev server up:
 *
 *   cp template.html  <site>/tools/profile-template.html
 *   cp build.mjs      <site>/tools/build-profile.mjs
 *   (cd <site> && node serve.mjs &)
 *   (cd <site> && PLAYWRIGHT=<path to playwright-core/index.mjs> \
 *      CHROME=<path to a Chromium binary> node tools/build-profile.mjs <out dir>)
 *
 * The icon tiles need no browser: they are the site's dot matrix icons
 * (assets/icon-*.svg) set on the ground colour, the way the favicon is.
 *
 * The grain is real noise, so the banner and footer come out with different
 * bytes on every run. Rerun only when the art should change.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const OUT = process.argv[2] || 'profile-out';
const BASE = process.env.SITE || 'http://localhost:4321';
const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright-core');

const GROUND = '#1E211F';
const OAT = '#F0EDE5';
const SUB = 'A small group of software companies, built and run in the open.';

const RULES = ['What we back', 'Backed', 'Built', 'Labs'];
const ICONS = ['kozyn', 'tuistore', 'ltui', 'gheat', 'snowfall', 'seradon', 'labs'];

mkdirSync(OUT, { recursive: true });

/* Icon tiles. 34 units of icon inside a 48 unit tile, then 14 units of nothing
 * on the right so a floated tile keeps its distance from the text beside it:
 * GitHub strips margin and hspace from an img. */
for (const name of ICONS) {
  const src = readFileSync(`assets/icon-${name}.svg`, 'utf8');
  const dots = src.replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
  writeFileSync(`${OUT}/tile-${name}.svg`,
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 62 48">`
    + `<rect width="48" height="48" rx="9" fill="${GROUND}"/>`
    + `<g fill="${OAT}" transform="translate(7 7)">${dots}</g></svg>\n`);
  console.log(`tile-${name}.svg`);
}

const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const p = await b.newPage({ viewport: { width: 1280, height: 600 }, deviceScaleFactor: 2 });

async function shot(params, selector, file) {
  await p.goto(`${BASE}/tools/profile-template.html?${new URLSearchParams(params)}`,
    { waitUntil: 'networkidle' });
  await p.waitForFunction(() => window.__ready === true, null, { timeout: 15000 });
  await p.waitForTimeout(400);
  await p.locator(selector).screenshot({ path: `${OUT}/${file}`, omitBackground: true });
  console.log(file);
}

await shot({ kind: 'banner', sub: SUB, tag: 'teralis.dev', seed: '0' }, '.banner', 'banner.png');
await shot({ kind: 'footer', seed: '900' }, '.footer', 'footer.png');
for (const label of RULES) {
  const slug = label.toLowerCase().replace(/[^a-z]+/g, '-');
  await shot({ kind: 'rule', label, ink: OAT }, '.rule', `rule-${slug}-dark.png`);
  await shot({ kind: 'rule', label, ink: GROUND }, '.rule', `rule-${slug}-light.png`);
}
await b.close();
