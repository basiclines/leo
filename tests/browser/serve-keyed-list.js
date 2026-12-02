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
	console.log('Keyed-list browser fixture listening on 127.0.0.1:4173')
})
