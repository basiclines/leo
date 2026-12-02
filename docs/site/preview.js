const http = require('http')
const fs = require('fs')
const path = require('path')

const root = path.resolve(__dirname, '..', '..', 'dist', 'docs')
if (!fs.existsSync(path.join(root, 'index.html'))) {
  throw new Error('Build the documentation first with npm run docs:build')
}

http.createServer((request, response) => {
  let pathname
  try {
    pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname)
  } catch (error) {
    response.writeHead(400).end('Bad URL')
    return
  }
  const file = path.resolve(root, `.${pathname === '/' ? '/index.html' : pathname}`)
  if (!file.startsWith(`${root}${path.sep}`)) {
    response.writeHead(403).end('Forbidden')
    return
  }
  fs.readFile(file, (error, content) => {
    if (error) {
      if (error.code === 'ENOENT' || error.code === 'EISDIR') {
        response.writeHead(404).end('Not found')
      } else {
        console.error(error)
        response.writeHead(500).end('Unable to read documentation')
      }
      return
    }
    response.writeHead(200, {
      'Content-Type': file.endsWith('.css') ? 'text/css; charset=utf-8' : 'text/html; charset=utf-8',
      'X-Content-Type-Options': 'nosniff'
    }).end(content)
  })
}).listen(4174, '127.0.0.1', () => console.log('Documentation: http://127.0.0.1:4174/'))
