# Path 1 documentation site

This site documents the custom engine in this checkout, not the other paths or
an npm release. With Node 22+ and the repository's locked dependencies:

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run docs:build
npm run docs:preview
```

Open <http://127.0.0.1:4174/>; stop the preview with Ctrl-C. The build writes
only to the ignored `dist/docs/` directory and checks local links and anchors.
`npm run test:docs` runs the navigation checks in a locally installed Playwright
Chromium browser after building the site. No deployment is involved.

The current version is a development snapshot named after the package version;
it is not evidence that these changes have been released. Guide sources are
HTML fragments in `v0.6.3/`. To preserve a future snapshot, add a separate
version directory and entry in `build.js` rather than rewriting the old one.
Update its guide links, rebuild, and run the link and browser checks.
