import { spawn } from 'node:child_process'
import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const publicRoot = fileURLToPath(new URL('../dist/public/', import.meta.url))
const phpRoutes = new Map([
  ['/api.php', 'api.php'],
  ['/calendar.php', 'calendar.php'],
  ['/feed.php', 'feed.php'],
  ['/respond.php', 'respond.php'],
  ['/hellnet/', 'hellnet/index.php'],
  ['/hellnet/index.php', 'hellnet/index.php'],
])
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.avif': 'image/avif',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.m4a': 'audio/mp4',
  '.aac': 'audio/aac',
  '.opus': 'audio/ogg',
  '.ogg': 'audio/ogg',
}

function reply(res, status, message) {
  res.writeHead(status, { 'content-type': 'text/plain; charset=utf-8' }).end(message)
}

async function serveFile(req, res, name) {
  if (!['GET', 'HEAD'].includes(req.method)) return reply(res, 405, 'Method not allowed.')
  const type = mime[extname(name).toLowerCase()]
  if (!type) return reply(res, 404, 'Not found.')
  const file = join(publicRoot, name)
  const info = await stat(file).catch(() => null)
  if (!info?.isFile()) return reply(res, 404, 'Not found.')
  const size = info.size
  const range = req.headers.range?.match(/^bytes=(\d*)-(\d*)$/)
  let start = 0
  let end = size - 1
  const headers = { 'content-type': type, 'accept-ranges': 'bytes', 'x-content-type-options': 'nosniff' }
  if (range && (range[1] || range[2])) {
    start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]))
    if (range[1] && range[2]) end = Math.min(end, Number(range[2]))
    if (start > end) {
      res.writeHead(416, { ...headers, 'content-range': 'bytes */' + size }).end()
      return
    }
    headers['content-range'] = `bytes ${start}-${end}/${size}`
  }
  res.writeHead(headers['content-range'] ? 206 : 200, { ...headers, 'content-length': end - start + 1 })
  if (req.method === 'HEAD' || size === 0) return res.end()
  const stream = createReadStream(file, { start, end })
  stream.on('error', () => res.destroy())
  res.on('close', () => stream.destroy())
  stream.pipe(res)
}

async function servePhp(req, res, url, script) {
  const parts = []
  let size = 0
  for await (const part of req) {
    size += part.length
    if (size > 2000000) return reply(res, 413, 'Request exceeds 2 MB.')
    parts.push(part)
  }
  if (res.destroyed) return
  const child = spawn(
    process.env.PHP_CGI_BINARY || 'php-cgi',
    ['-d', 'cgi.fix_pathinfo=0', '-d', 'display_errors=0'],
    {
      windowsHide: true,
      env: {
        ...process.env,
        GATEWAY_INTERFACE: 'CGI/1.1',
        REDIRECT_STATUS: '200',
        SERVER_PROTOCOL: 'HTTP/' + req.httpVersion,
        REQUEST_METHOD: req.method,
        DOCUMENT_ROOT: publicRoot,
        SCRIPT_FILENAME: join(publicRoot, script),
        SCRIPT_NAME: '/' + script,
        QUERY_STRING: url.search.slice(1),
        REQUEST_URI: req.url,
        REMOTE_ADDR: req.socket.remoteAddress || '',
        CONTENT_LENGTH: String(size),
        CONTENT_TYPE: req.headers['content-type'] || '',
        HTTP_COOKIE: req.headers.cookie || '',
        HTTP_X_HELLNET_KEY: req.headers['x-hellnet-key'] || '',
        HTTP_SEC_FETCH_SITE: req.headers['sec-fetch-site'] || '',
      },
    }
  )
  let head = Buffer.alloc(0)
  let started = false
  child.stdout.on('data', (chunk) => {
    if (started || res.destroyed) return
    head = Buffer.concat([head, chunk])
    const boundary = head.indexOf('\r\n\r\n')
    if (boundary < 0) {
      if (head.length > 32768) child.kill()
      return
    }
    let status = 200
    const headers = []
    for (const line of head.subarray(0, boundary).toString('utf8').split('\r\n')) {
      const colon = line.indexOf(':')
      if (colon < 1) continue
      const name = line.slice(0, colon)
      const value = line.slice(colon + 1).trim()
      if (name.toLowerCase() === 'status') status = Number(value.slice(0, 3))
      else headers.push(name, value)
    }
    res.writeHead(status, headers)
    started = true
    res.write(head.subarray(boundary + 4))
    child.stdout.pipe(res, { end: false })
  })
  child.stderr.resume()
  child.stdin.on('error', () => {})
  child.stdin.end(Buffer.concat(parts, size))
  child.on('error', (error) => console.error('Unable to launch PHP CGI:', error.code))
  child.on('close', () => {
    if (res.destroyed) return
    if (!started) return reply(res, 503, 'The Hellnet PHP service is unavailable.')
    res.end()
  })
  res.on('close', () => {
    if (child.exitCode === null) child.kill()
  })
}

export function listen(port, host = '0.0.0.0') {
  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://localhost')
      if (url.pathname === '/hellnet') return res.writeHead(308, { location: '/hellnet/' }).end()
      const script = phpRoutes.get(url.pathname)
      if (script) return await servePhp(req, res, url, script)
      if (url.pathname === '/') return await serveFile(req, res, 'index.html')
      if (
        /^\/(?:index\.html|site\.json|(?:brand|media|licenses)\/(?:[a-z0-9_-]+\/)*[a-z0-9_.-]+)$/i.test(
          url.pathname
        )
      )
        return await serveFile(req, res, url.pathname.slice(1))
      reply(res, 404, 'Not found.')
    } catch {
      if (!res.headersSent) reply(res, 500, 'Could not serve this request.')
      else res.destroy()
    }
  })
  return server.listen(port, host)
}
