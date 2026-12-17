# nagyervin.eu

Source of [nagyervin.eu](https://nagyervin.eu): the home of NjDesktop 2 and NE-Chunk-Uploader.
A static [Astro](https://astro.build) site, MIT licensed.

## Develop

Needs Node.js 24.

```sh
npm install
npm run dev        # http://localhost:4321
npm run build      # static site in dist/
npm run check      # type check, then links, anchors, axe and screenshots (screens/)
```

`npm run check` needs Playwright's browser once: `npx playwright install chromium`.

## Add a release

Add one Markdown file per release to `src/content/releases/<project>/<version>.md`:

```md
---
project: njdesktop          # or ne-chunk-uploader
version: 2.4.4
date: 2027-01-15
security: true              # optional: shows the Security tag
---
- What changed
```

The home page and the version badges pick the newest release up automatically. Versions like `2.4` can set
`npmVersion: 2.4.0` so the npm link points at the right version.

## Add an article

1. Write the body as `src/articles/<slug>.astro`: plain HTML, one `<section>` per part, each starting with
   `<h2 id="…" class="reveal">`. Code samples can go in `src/articles/<slug>/` and be shown with
   `<CodeWindow code={…} lang="bat" title="file name" />` after a `?raw` import.
2. Add an entry to `src/data/articles.ts`: title, date, description, the facts shown as chips, the big number on its
   card, and the `h2` anchors for the sidebar.

The page is built as `/<slug>.html`. The Articles page lists every article, newest first, and the home page shows
the two newest.

## Layout

| Path | What |
| --- | --- |
| `src/layouts/Base.astro` | page shell: head, meta, sidebar, footer, theme script |
| `src/components/` | sidebar, project header and card, release list |
| `src/pages/` | `index`, `njdesktop`, `ne-chunk-uploader`, `articles`, `[article]` (one page per article), `404` |
| `src/articles/` | article bodies; their list and details are in `src/data/articles.ts` |
| `src/data/projects.ts` | project names, taglines and links |
| `src/styles/global.css` | all styles; colours are the custom properties at the top |
| `scripts/` | `check.mjs`, `deploy.mjs`, `make-images.mjs` (favicons and social card) |

Pages are built as `/njdesktop.html` (`build.format: 'file'`), so the old URLs and anchors keep working.

## Deploy (SFTP)

1. `cp .env.example .env` and fill it in. `.env` is git-ignored.
2. `npm run deploy -- --dry-run`. On the first run it stops and prints the server's host key fingerprint. Check it
   against what your host publishes, then put it in `SFTP_HOST_FINGERPRINT`.
3. `npm run deploy -- --dry-run` again to see the file list, then `npm run deploy`.

Assets upload before the HTML, so a page never goes live before its CSS. Remote files that are not in the build are
listed and left in place; `--delete` removes them, but never `.well-known`, `cgi-bin` or names in `DEPLOY_KEEP`.
An `.htaccess` that already exists on the server is not replaced unless you pass `--overwrite-htaccess`.
