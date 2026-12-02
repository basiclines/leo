const fs = require('fs')
const path = require('path')

const root = path.join(__dirname, '..', '..')
const output = path.join(root, 'dist', 'docs')
const versions = [{ id: 'v0.6.3', label: '0.6.3 development snapshot' }]
const pages = [
  ['index', 'Overview'],
  ['getting-started', 'Getting started'],
  ['api', 'API'],
  ['ownership', 'Ownership'],
  ['async', 'Async'],
  ['debugging', 'Debugging'],
  ['migration', 'Migration'],
  ['limitations', 'Limitations']
]

function layout(title, body, navigation, versionsMenu, css) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} - LEO Path 1</title><link rel="stylesheet" href="${css}"></head>
<body><a class="skip" href="#content">Skip to content</a><header><a href="${navigation.home}">LEO Path 1</a>
${versionsMenu}</header><div class="layout"><nav aria-label="Guides">${navigation.links}</nav>
<main id="content"><h1>${title}</h1>${body}</main></div></body></html>\n`
}

fs.mkdirSync(output, { recursive: true })
fs.copyFileSync(path.join(__dirname, 'style.css'), path.join(output, 'style.css'))

for (const version of versions) {
  const destination = path.join(output, version.id)
  fs.mkdirSync(destination, { recursive: true })
  for (const [slug, title] of pages) {
    const body = fs.readFileSync(path.join(__dirname, version.id, `${slug}.html`), 'utf8')
    const links = pages.map(([name, label]) =>
      `<a href="${name}.html"${name === slug ? ' aria-current="page"' : ''}>${label}</a>`).join('\n')
    const versionLinks = versions.map(item =>
      `<a href="../${item.id}/${slug}.html"${item.id === version.id ? ' aria-current="true"' : ''}>${item.label}</a>`).join('\n')
    const menu = `<details><summary>Version: ${version.label}</summary><nav aria-label="Versions">${versionLinks}</nav></details>`
    fs.writeFileSync(path.join(destination, `${slug}.html`),
      layout(title, body, { home: '../index.html', links }, menu, '../style.css'))
  }
}

const rootLinks = versions.map(version => `<a href="${version.id}/index.html">${version.label}</a>`).join('\n')
fs.writeFileSync(path.join(output, 'index.html'), layout('Documentation', `
<p>Local guides for the Path 1 custom engine. Select a snapshot to start.</p>
<p>This checkout is experimental and is not a published release.</p>`,
{ home: 'index.html', links: rootLinks },
`<details><summary>Choose a version</summary><nav aria-label="Versions">${rootLinks}</nav></details>`, 'style.css'))

// Check every generated local link and fragment, including navigation.
const files = ['index.html', ...versions.flatMap(version => pages.map(([slug]) => `${version.id}/${slug}.html`))]
for (const file of files) {
  const source = fs.readFileSync(path.join(output, file), 'utf8')
  for (const match of source.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const link = match[1]
    if (/^(https?:|mailto:)/.test(link)) continue
    const [target, fragment] = link.split('#')
    const resolved = path.resolve(output, path.dirname(file), target || path.basename(file))
    if (!resolved.startsWith(`${output}${path.sep}`) || !fs.existsSync(resolved)) {
      throw new Error(`Broken link in ${file}: ${link}`)
    }
    if (fragment && !fs.readFileSync(resolved, 'utf8').includes(`id="${fragment}"`)) {
      throw new Error(`Missing anchor in ${file}: ${link}`)
    }
  }
}
console.log(`Built ${files.length} pages and checked local links in ${output}`)
