import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {extname} from 'node:path'
import {once} from 'node:events'
import {pathToFileURL} from 'node:url'

const mime = {
  '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8', '.svg':'image/svg+xml', '.woff2':'font/woff2',
  '.wasm':'application/wasm', '.gz':'application/gzip', '.txt':'text/plain; charset=utf-8'
}

export async function serve(port = 0) {
  const server = createServer(async (request, response) => {
    const path = new URL(request.url, 'http://localhost').pathname
    if (path === '/') return response.writeHead(302, {Location:'/inklift/'}).end()
    const match = /^\/inklift\/([a-zA-Z0-9_.-]*)$/.exec(path)
    if (!match) return response.writeHead(404).end()
    const file = match[1] || 'index.html'
    try {
      const data = await readFile(new URL('../dist/' + file, import.meta.url))
      response.writeHead(200, {'Content-Type': mime[extname(file)] || 'application/octet-stream'}).end(data)
    } catch {
      response.writeHead(404).end()
    }
  })
  server.listen(port, '127.0.0.1')
  await once(server, 'listening')
  return {url: 'http://127.0.0.1:' + server.address().port + '/inklift/', server}
}

if (pathToFileURL(process.argv[1]).href === import.meta.url) {
  console.log((await serve(4194)).url)
}
