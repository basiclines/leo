const fs = require('fs')
const http = require('http')
const path = require('path')

const root = path.resolve(__dirname, '../..')
const routes = new Map([
	['/keyed-list', {
		file: path.join(root, 'examples/keyed-list/index.html'),
		type: 'text/html; charset=utf-8'
	}],
	['/dist/keyed-list.js', {
		file: path.join(root, 'examples/dist/keyed-list.js'),
		type: 'text/javascript; charset=utf-8'
	}],
	['/playful-app', {
		file: path.join(root, 'examples/playful-app/index.html'),
		type: 'text/html; charset=utf-8'
	}],
	['/playful-app.css', {
		file: path.join(root, 'examples/playful-app/playful-app.css'),
		type: 'text/css; charset=utf-8'
	}],
	['/dist/playful-app.js', {
		file: path.join(root, 'examples/dist/playful-app.js'),
		type: 'text/javascript; charset=utf-8'
	}],
	['/async-data-console', {
		file: path.join(root, 'examples/async-data-console/index.html'),
		type: 'text/html; charset=utf-8'
	}],
	['/async-data-console.css', {
		file: path.join(root, 'examples/async-data-console/async-data-console.css'),
		type: 'text/css; charset=utf-8'
	}],
	['/dist/async-data-console.js', {
		file: path.join(root, 'examples/dist/async-data-console.js'),
		type: 'text/javascript; charset=utf-8'
	}]
])

http.createServer((request, response) => {
	const pathname = new URL(request.url, 'http://127.0.0.1').pathname
	if (pathname === '/favicon.ico') {
		response.writeHead(204).end()
		return
	}

	const route = routes.get(pathname)
	if (!route) {
		response.writeHead(404).end('Not found')
		return
	}

	fs.readFile(route.file, (error, contents) => {
		if (error) {
			console.error(error)
			response.writeHead(500).end('Unable to read example')
			return
		}
		response.writeHead(200, {
			'cache-control': 'no-store',
			'content-type': route.type
		})
		response.end(contents)
	})
}).listen(4173, '127.0.0.1', () => {
	console.log('LEO examples listening on 127.0.0.1:4173')
})
