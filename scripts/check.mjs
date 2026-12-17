// Checks the built site in dist/: internal links and anchors, axe accessibility, and screenshots.
// Usage: npm run build && npm run check [-- --no-screens]
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { chromium } from 'playwright';
import { AxeBuilder } from '@axe-core/playwright';

const dist = resolve('dist');
const screensDir = resolve('screens');
const takeScreens = !process.argv.includes('--no-screens');

const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.xml': 'application/xml',
  '.txt': 'text/plain',
};

/** Maps a URL path to a file the way shared hosting would serve build.format: 'file' output. */
function fileFor(pathname) {
  let p = decodeURIComponent(pathname);
  if (p.endsWith('/')) p += 'index.html';
  const candidate = join(dist, p);
  if (existsSync(candidate)) return candidate;
  if (existsSync(candidate + '.html')) return candidate + '.html';
  return null;
}

const server = createServer(async (req, res) => {
  const file = fileFor(new URL(req.url, 'http://x').pathname);
  if (!file) {
    res.writeHead(404, { 'content-type': types['.html'] });
    res.end(await readFile(join(dist, '404.html')));
    return;
  }
  res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' });
  res.end(await readFile(file));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;

const pages = ['/', '/njdesktop.html', '/ne-chunk-uploader.html', '/hotseat.html', '/articles.html', '/the-bare-rig.html', '/local-model-harness.html', '/404.html'];
// Links that existed on the old site and must keep resolving.
const legacyLinks = [
  '/#news',
  '/#about',
  '/the-bare-rig.html',
  '/njdesktop.html#news',
  '/njdesktop.html#njDesktop',
  '/njdesktop.html#docs',
  '/njdesktop.html#demo',
  '/ne-chunk-uploader.html#news',
  '/ne-chunk-uploader.html#ne-chunk-uploader',
  '/ne-chunk-uploader.html#docs',
];

const browser = await chromium.launch();
const problems = [];

// ---- Links and anchors ----
const ctx = await browser.newContext();
const page = await ctx.newPage();
const idsByPage = new Map();
const hrefs = new Set(legacyLinks);
for (const path of pages) {
  const resp = await page.goto(base + path);
  if (path !== '/404.html' && resp.status() !== 200) problems.push(`${path}: HTTP ${resp.status()}`);
  idsByPage.set(path, new Set(await page.$$eval('[id]', (els) => els.map((e) => e.id))));
  for (const href of await page.$$eval('a[href]', (as) => as.map((a) => a.getAttribute('href')))) {
    if (href.startsWith('#')) hrefs.add(path + href);
    else if (href.startsWith('/')) hrefs.add(href);
  }
  // Lazy images further down haven't loaded yet: load every one, then look for those that failed.
  const failed = await page.$$eval('img', (imgs) =>
    Promise.all(
      imgs.map((i) => {
        i.loading = 'eager';
        return i.decode().then(
          () => (i.naturalWidth === 0 ? i.currentSrc || i.src : null),
          () => i.currentSrc || i.src,
        );
      }),
    ).then((r) => r.filter(Boolean)),
  );
  for (const src of failed) {
    problems.push(`${path}: broken image ${src}`);
  }
}
for (const href of hrefs) {
  const url = new URL(href, base);
  const path = url.pathname === '/index.html' ? '/' : url.pathname;
  if (!fileFor(path)) {
    problems.push(`broken link ${href}`);
    continue;
  }
  if (url.hash) {
    const id = decodeURIComponent(url.hash.slice(1));
    let ids = idsByPage.get(path);
    if (!ids) {
      await page.goto(base + path);
      ids = new Set(await page.$$eval('[id]', (els) => els.map((e) => e.id)));
      idsByPage.set(path, ids);
    }
    if (!ids.has(id)) problems.push(`missing anchor ${href}`);
  }
}
console.log(`links: checked ${hrefs.size} internal links`);

// ---- Accessibility (axe), both themes ----
// The theme comes from prefers-color-scheme at load, as it does for visitors (no mid-transition colours).
for (const theme of ['light', 'dark']) {
  // Reduced motion: every element is shown and still, so contrast is measured on final colours.
  const themed = await browser.newContext({ colorScheme: theme, reducedMotion: 'reduce' });
  const tp = await themed.newPage();
  for (const path of pages) {
    await tp.goto(base + path);
    if ((await tp.evaluate(() => document.documentElement.dataset.theme)) !== theme) problems.push(`${path}: theme ${theme} not applied`);
    const { violations } = await new AxeBuilder({ page: tp }).analyze();
    for (const v of violations) {
      problems.push(`axe [${theme}] ${path}: ${v.impact} ${v.id}: ${v.help} (${v.nodes.length}x: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')})`);
    }
  }  await themed.close();
}
console.log('axe: done');

// ---- Interactions: theme toggle and mobile menu ----
{
  const c = await browser.newContext({ viewport: { width: 375, height: 800 }, colorScheme: 'light' });
  const p = await c.newPage();
  const theme = () => p.evaluate(() => document.documentElement.dataset.theme);
  await p.goto(base + '/njdesktop.html');
  const expanded = () => p.getAttribute('.menu-button', 'aria-expanded');
  if (!(await p.isHidden('#site-nav'))) problems.push('mobile: menu should start closed');
  await p.click('.menu-button');
  if ((await expanded()) !== 'true' || !(await p.isVisible('#site-nav'))) problems.push('mobile: menu does not open');
  await p.keyboard.press('Escape');
  if ((await expanded()) !== 'false' || !(await p.isHidden('#site-nav'))) problems.push('mobile: Escape does not close the menu');
  await p.click('.menu-button');
  await p.click('#site-nav a[href="#docs"]');
  if (!(await p.isHidden('#site-nav'))) problems.push('mobile: menu stays open after following a link');
  await p.click('.menu-button');
  await p.click('.theme-toggle');
  if ((await theme()) !== 'dark') problems.push('theme toggle does not switch to dark');
  await p.reload();
  if ((await theme()) !== 'dark') problems.push('theme choice is not kept after reload');
  // Without JavaScript the menu must be reachable.
  const nojs = await browser.newContext({ viewport: { width: 375, height: 800 }, javaScriptEnabled: false });
  const np = await nojs.newPage();
  await np.goto(base + '/');
  if (!(await np.isVisible('#site-nav')) || (await np.isVisible('.menu-button'))) problems.push('no-JS: nav should be visible, menu button hidden');
  await nojs.close();
  await c.close();
  console.log('interactions: done');
}

// ---- Screenshots ----
if (takeScreens) {
  await mkdir(screensDir, { recursive: true });
  for (const width of [375, 768, 1440]) {
    for (const theme of ['light', 'dark']) {
      const c = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: theme, deviceScaleFactor: 1 });
      const p = await c.newPage();
      for (const path of pages.filter((p) => p !== '/404.html')) {
        await p.goto(base + path);
        await p.evaluate(() => document.fonts.ready);
        // Scroll through so every scroll reveal fires, then let the entrance animations finish.
        await p.evaluate(async () => {
          for (let y = 0; y < document.body.scrollHeight; y += 300) {
            window.scrollTo({ top: y, behavior: 'instant' });
            await new Promise((r) => setTimeout(r, 40));
          }
          window.scrollTo({ top: 0, behavior: 'instant' });
        });
        await p.waitForTimeout(1600);
        const name = (path === '/' ? 'home' : path.slice(1, -5)) + `-${width}-${theme}.png`;
        await p.screenshot({ path: join(screensDir, name), fullPage: width !== 1440 });
      }
      if (width === 375) {
        await p.goto(base + '/njdesktop.html');
        await p.click('.menu-button');
        await p.screenshot({ path: join(screensDir, `menu-open-375-${theme}.png`) });
      }
      await c.close();
    }
  }
  console.log(`screens: written to ${screensDir}`);
}

await browser.close();
server.close();

if (problems.length) {
  console.error(`\n${problems.length} problem(s):\n- ` + problems.join('\n- '));
  process.exit(1);
}
console.log('\nAll checks passed.');
