// Regenerates public/favicon.png, public/apple-touch-icon.png and public/og.png from src/assets/logo.png.
// Usage: npm run images
import { readFile } from 'node:fs/promises';
import sharp from 'sharp';
import { chromium } from 'playwright';

const logo = 'src/assets/logo.png';
const png = { compressionLevel: 9, palette: true, quality: 90 };

await sharp(logo)
  .resize(64, 64, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
  .png(png)
  .toFile('public/favicon.png');

await sharp(logo)
  .resize(150, 150, { fit: 'contain', background: '#3e3e3e' })
  .extend({ top: 15, bottom: 15, left: 15, right: 15, background: '#3e3e3e' })
  .flatten({ background: '#3e3e3e' })
  .png(png)
  .toFile('public/apple-touch-icon.png');

// Social card: the site's sidebar/pane split, rendered at 1200x630.
const logoData = (await readFile(logo)).toString('base64');
const fontCss = await readFile('node_modules/@fontsource-variable/quicksand/files/quicksand-latin-wght-normal.woff2');
const html = `<!doctype html><html><head><style>
  @font-face { font-family: Q; src: url(data:font/woff2;base64,${fontCss.toString('base64')}) format('woff2'); font-weight: 300 700; }
  body { margin: 0; width: 1200px; height: 630px; display: grid; grid-template-columns: 380px 1fr; font-family: Q, sans-serif; background: #3e3e3e; }
  .side { display: flex; align-items: center; justify-content: center; }
  .side img { width: 230px; }
  .pane { background: #fff; box-shadow: -10px 0 30px rgb(0 0 0 / .4); padding: 110px 80px; color: #3e3e3e; }
  h1 { font-size: 84px; margin: 0 0 12px; color: #262626; }
  p { font-size: 34px; margin: 0 0 56px; color: #646464; line-height: 1.35; }
  .rule { height: 4px; width: 120px; background: #0066cc; margin-bottom: 40px; }
  .url { font-size: 34px; font-weight: 700; color: #0066cc; }
</style></head><body>
  <div class="side"><img src="data:image/png;base64,${logoData}"></div>
  <div class="pane"><h1>Nagy Ervin</h1><div class="rule"></div>
  <p>Full-stack developer.<br>NjDesktop 2 · NE-Chunk-Uploader</p><div class="url">nagyervin.eu</div></div>
</body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(html);
await page.evaluate(() => document.fonts.ready);
const shot = await page.screenshot();
await browser.close();
await sharp(shot).png(png).toFile('public/og.png');

console.log('Wrote public/favicon.png, public/apple-touch-icon.png, public/og.png');
